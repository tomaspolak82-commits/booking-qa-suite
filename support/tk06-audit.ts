// Reading of the audit log for the batches TK-06 (docs/test-cases/TK-06-zapis-a-obsah-auditu.md, "Pro automatizaci"):
// - AuditTrail: the newest id as a mark, the rows after it (whole row also as text), the clean-up of the rows the test made
//   (the owner of the database may delete them; the application's account cannot);
// - EntityAuditFailure: a rule that makes the audit write of one entity fail (the trigger of scripts/lib/test-db.mjs), with an
//   independent proof that the rule works;
// - personalValuesIn: which personal values are somewhere in a record.
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { FORCED_AUDIT_FAILURE_TEXT } from '../data/tk06';
import type { PreparedService } from './services';

export type AuditEntry = {
  id: string;
  occurredAt: string;
  action: string;
  actor: string;
  entityId: string;
  before: Record<string, string> | null;
  after: Record<string, string> | null;
  // The whole row as JSON text, so a value is found also as text inside another value.
  text: string;
};

const ROW_COLUMNS = `id::text as id, occurred_at::text as occurred_at, action, actor, entity_id,
  "before"::jsonb as before_values, "after"::jsonb as after_values, to_jsonb(audit_log)::text as whole`;

export function toEntry(row: Record<string, unknown>): AuditEntry {
  return {
    id: row.id as string,
    occurredAt: row.occurred_at as string,
    action: row.action as string,
    actor: row.actor as string,
    entityId: row.entity_id as string,
    before: row.before_values as Record<string, string> | null,
    after: row.after_values as Record<string, string> | null,
    text: row.whole as string,
  };
}

export class AuditTrail {
  private constructor(
    private readonly db: pg.Pool,
    private readonly first: string,
  ) {}

  static async start(db: pg.Pool): Promise<AuditTrail> {
    return new AuditTrail(db, await AuditTrail.newest(db));
  }

  private static async newest(db: pg.Pool): Promise<string> {
    const result = await db.query('select coalesce(max(id), 0)::text as id from audit_log');
    return result.rows[0].id;
  }

  // The newest id now: the rows of the test are the ones above it.
  mark(): Promise<string> {
    return AuditTrail.newest(this.db);
  }

  // Every row written after the mark (of any action and entity), oldest first.
  async after(mark: string): Promise<AuditEntry[]> {
    const result = await this.db.query(`select ${ROW_COLUMNS} from audit_log where id > $1::bigint order by id`, [mark]);
    return result.rows.map(toEntry);
  }

  // The rows about one entity written after the mark, oldest first.
  async afterFor(mark: string, entityId: string): Promise<AuditEntry[]> {
    const result = await this.db.query(`select ${ROW_COLUMNS} from audit_log where id > $1::bigint and entity_id = $2 order by id`, [mark, entityId]);
    return result.rows.map(toEntry);
  }

  // The time of the clock of the database (full precision, as text, to be handed back to the database for a comparison).
  async databaseNow(): Promise<string> {
    const result = await this.db.query('select now()::text as now');
    return result.rows[0].now;
  }

  // The time of the audit record against the clock of the database and against the saving of the booking it belongs to.
  async timesOfCreation(auditId: string, from: string, to: string): Promise<{ notBeforeStart: boolean; notAfterEnd: boolean; sameAsBooking: boolean }> {
    const result = await this.db.query(
      `select a.occurred_at >= $2::timestamptz as not_before_start,
              a.occurred_at <= $3::timestamptz as not_after_end,
              a.occurred_at = b.created_at as same_as_booking
         from audit_log a join bookings b on b.id::text = a.entity_id
        where a.id = $1::bigint`,
      [auditId, from, to],
    );
    if (result.rows.length !== 1) throw new Error(`the audit record ${auditId} has no booking with its entity_id`);
    const row = result.rows[0];
    return { notBeforeStart: row.not_before_start, notAfterEnd: row.not_after_end, sameAsBooking: row.same_as_booking };
  }

  // A record written by the owner of the database as a precondition (TC-06-81). Removed with the rest after the test.
  async insertOwned(entityId: string): Promise<void> {
    await this.db.query(
      `insert into audit_log (action, actor, entity_id, "before", "after")
       values ('contact.updated', 'client', $1, '{"phone":"a"}'::jsonb, '{"phone":"b"}'::jsonb)`,
      [entityId],
    );
  }

  // The rows of the test are removed (also when it fails): only the rows above the first mark, never the whole log.
  async removeSinceStart(): Promise<void> {
    await this.db.query('delete from audit_log where id > $1::bigint', [this.first]);
  }
}

// The personal values from `values` that are somewhere in `text`, in any letter case. The values of a test are unique ASCII
// texts with different prefixes, so none is part of another or of a name of a service or an action.
export function personalValuesIn(text: string, values: string[]): string[] {
  const lower = text.toLowerCase();
  return values.filter((value) => lower.includes(value.toLowerCase()));
}

// A phone in the stored form "777 123 456" and as digits only.
export const phoneForms = (phone: string): string[] => [phone, phone.replaceAll(' ', '')];

// A rule that makes the audit write of one entity fail (qa.audit_fail_rules, trigger qa_fail_audit; docs/decisions.md, "Vyvolání
// chyby zápisu auditu"). Every armed rule is removed by disarm() and by the fixture, also when the test fails.
export class EntityAuditFailure {
  private readonly armed: { action: string; entityId: string }[] = [];

  constructor(private readonly db: pg.Pool) {}

  async arm(action: string, entityId: string): Promise<void> {
    // Registered before the insert, so a rule that got in is removed even when the insert reports an error.
    this.armed.push({ action, entityId });
    await this.db.query('insert into qa.audit_fail_rules (action, entity_id) values ($1, $2)', [action, entityId]);
  }

  async disarm(): Promise<void> {
    if (this.armed.length === 0) return;
    await this.db.query(
      `delete from qa.audit_fail_rules r using unnest($1::text[], $2::text[]) as armed(action, entity_id)
        where r.action = armed.action and r.entity_id = armed.entity_id`,
      [this.armed.map((rule) => rule.action), this.armed.map((rule) => rule.entityId)],
    );
    this.armed.length = 0;
  }

  // Independent proof that the rule works: in a transaction that is always rolled back the test inserts an audit record with this
  // action and entity and expects the error of the trigger. Without the error the result is BLOKOVÁNO, not a failure of the app.
  async proveFires(action: string, entityId: string): Promise<void> {
    const connection = await this.db.connect();
    try {
      await connection.query('begin');
      const outcome = await connection
        .query(`insert into audit_log (action, actor, entity_id, "before", "after") values ($1, 'owner', $2, '{"probe":"a"}'::jsonb, '{"probe":"b"}'::jsonb)`, [action, entityId])
        .then(
          () => 'inserted',
          (error: { message?: string }) => error.message ?? '',
        );
      if (!outcome.includes(FORCED_AUDIT_FAILURE_TEXT)) {
        throw new Error(`BLOKOVÁNO: pravidlo selhání auditu nezabralo (${action}, ${entityId}): ${outcome}`);
      }
    } finally {
      await connection.query('rollback');
      connection.release();
    }
  }

  // The same for the rule by the beginning of the client's name (the one of the fixture auditFailure): in the rolled-back transaction
  // a booking with this name is written and then its record "booking.created".
  async proveBookingRuleFires(service: PreparedService, customerName: string): Promise<void> {
    const connection = await this.db.connect();
    try {
      await connection.query('begin');
      const booking = await connection.query(
        `insert into bookings (service_id, starts_at, ends_at, customer_name, customer_phone, customer_address, note, status, form_token, location,
                               service_name, service_duration_minutes, service_price_czk)
         values ($1, (current_date + 500 + time '10:00') at time zone 'Europe/Prague', (current_date + 500 + time '11:00') at time zone 'Europe/Prague',
                 $2, '777 000 000', null, null, 'pending', $3, 'studio', $4, $5::int, $6::int)
         returning id`,
        [service.id, customerName, randomUUID(), service.name, service.durationMinutes, service.priceCzk],
      );
      const outcome = await connection
        .query(`insert into audit_log (action, actor, entity_id, "before", "after") values ('booking.created', 'client', $1, null, '{"status":"pending"}'::jsonb)`, [booking.rows[0].id])
        .then(
          () => 'inserted',
          (error: { message?: string }) => error.message ?? '',
        );
      if (!outcome.includes(FORCED_AUDIT_FAILURE_TEXT)) {
        throw new Error(`BLOKOVÁNO: pravidlo selhání auditu nezabralo (booking.created, začátek jména ${customerName}): ${outcome}`);
      }
    } finally {
      await connection.query('rollback');
      connection.release();
    }
  }
}
