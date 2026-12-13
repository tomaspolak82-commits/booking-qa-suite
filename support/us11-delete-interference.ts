// Interventions in the test database that the application has no entrance for, each with an independent proof that it works and a removal
// that the fixtures (support/us11-delete-fixtures.ts) run also when the test fails (docs/test-cases/US-11-hromadne-zruseni.md,
// "Selhání zápisu auditu", "Selhání samotné změny řádku", docs/test-cases/US-11-hromadne-smazani.md, "Mazání a audit", TC-11-45):
// - AuditDeleteFailure: a rule that makes the audit record "booking.deleted" of one booking fail to be written (qa.audit_fail_rules);
// - RowTrigger: a temporary trigger on the table bookings for one id: the delete ends with an error (a), or deletes nothing (b);
// - DeleteWriteLock: the lock of the writes of bookings (TK-04), held by a connection of the test.
// Every proof works from a connection of its own in a transaction that is always rolled back; a proof that does not show the intervention
// stops the test with BLOKOVÁNO, never with a failure of the application.
import pg from 'pg';
import { BOOKING_WRITE_LOCK_KEY, FORCED_DELETE_FAILURE_TEXT } from '../data/us11-delete';
import { FORCED_AUDIT_FAILURE_TEXT } from '../data/tk06';
import { expect } from './fixtures';
import type { Own } from './us11-delete-data';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const requireUuid = (id: string): string => {
  if (!UUID.test(id)) throw new Error(`not an id of a booking: ${id}`);
  return id;
};

export class AuditDeleteFailure {
  private readonly armed: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // The next audit record "booking.deleted" about this booking fails to be written.
  async arm(own: Own): Promise<void> {
    // Registered before the insert, so a rule that got in is removed even when the insert reports an error.
    this.armed.push(own.id);
    await this.db.query("insert into qa.audit_fail_rules (action, entity_id) values ('booking.deleted', $1)", [own.id]);
  }

  async disarm(): Promise<void> {
    if (this.armed.length === 0) return;
    const ids = [...this.armed];
    this.armed.length = 0;
    await this.db.query('delete from qa.audit_fail_rules where entity_id = any($1::text[])', [ids]);
  }

  // Independent proof: in a transaction that is always rolled back the booking is deleted first and only then its record is written, as
  // the application does (the trigger of the log finds no row of the booking any more); the write must end with the error of the rule.
  async proveFires(own: Own): Promise<void> {
    const connection = await this.db.connect();
    try {
      await connection.query('begin');
      const removed = await connection.query('delete from bookings where id = $1 returning status, starts_at, location, service_name', [own.id]);
      if (removed.rows.length !== 1) throw new Error(`BLOKOVÁNO: the booking ${own.label} is not in the database, the rule of the audit failure cannot be proved`);
      const row = removed.rows[0];
      const before = JSON.stringify({ status: row.status, startsAt: new Date(row.starts_at).toISOString(), location: row.location, serviceName: row.service_name });
      const outcome = await connection
        .query(`insert into audit_log (action, actor, entity_id, "before", "after") values ('booking.deleted', 'owner', $1, $2::jsonb, null)`, [own.id, before])
        .then(
          () => 'inserted',
          (error: { message?: string }) => error.message ?? '',
        );
      if (!outcome.includes(FORCED_AUDIT_FAILURE_TEXT)) throw new Error(`BLOKOVÁNO: pravidlo selhání auditu nezabralo (booking.deleted, ${own.label}): ${outcome}`);
    } finally {
      await connection.query('rollback');
      connection.release();
    }
  }
}

export type TriggerKind = 'error' | 'ignore';

export class RowTrigger {
  private readonly names: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // A BEFORE DELETE trigger for exactly this row. `error`: the delete ends with an error. `ignore`: the trigger returns NULL, so the delete
  // is skipped without an error (0 rows deleted). The names are made of hex digits only, the id is checked, so nothing foreign gets into the SQL.
  async arm(kind: TriggerKind, own: Own): Promise<void> {
    const id = requireUuid(own.id);
    const name = `qa_us11_${id.replaceAll('-', '_')}_${kind}`;
    // Registered before the creation, so a trigger that got in is removed even when the creation reports an error.
    this.names.push(name);
    const body = kind === 'error' ? `begin raise exception '${FORCED_DELETE_FAILURE_TEXT}'; end` : 'begin return null; end';
    await this.db.query(`create or replace function qa.${name}() returns trigger language plpgsql security definer set search_path = pg_catalog, public as $$ ${body} $$`);
    await this.db.query(`create trigger ${name} before delete on public.bookings for each row when (old.id = '${id}'::uuid) execute function qa.${name}()`);
  }

  async disarm(): Promise<void> {
    const names = [...this.names];
    this.names.length = 0;
    for (const name of names) {
      try {
        await this.db.query(`drop trigger if exists ${name} on public.bookings`);
      } finally {
        await this.db.query(`drop function if exists qa.${name}()`);
      }
    }
  }

  // Independent proof from a second connection, in a transaction that is always rolled back: the delete of the row ends with the error of the
  // trigger (a), or deletes nothing although the row exists (b).
  async proveFires(kind: TriggerKind, own: Own): Promise<void> {
    const connection = await this.db.connect();
    try {
      await connection.query('begin');
      const outcome = await connection.query('delete from bookings where id = $1', [own.id]).then(
        (result) => `deleted ${result.rowCount} rows`,
        (error: { message?: string }) => `error ${error.message ?? ''}`,
      );
      const expected = kind === 'error' ? `error ` : 'deleted 0 rows';
      const fired = kind === 'error' ? outcome.startsWith(expected) && outcome.includes(FORCED_DELETE_FAILURE_TEXT) : outcome === expected;
      if (!fired) throw new Error(`BLOKOVÁNO: dočasný spouštěč (${kind}) nezabral u ${own.label}: ${outcome}`);
    } finally {
      await connection.query('rollback');
      connection.release();
    }
  }
}

// The lock of the writes of bookings (the key of the lock every write takes first, TK-04). The connection of the test stands outside the
// pool of the application (which has two connections); the waiting requests are read from pg_locks by the process id.
export class DeleteWriteLock {
  private client: pg.Client | undefined;
  private holderPid: number | undefined;

  constructor(
    private readonly connectionString: string,
    private readonly db: pg.Pool,
  ) {}

  async hold(): Promise<void> {
    if (this.client !== undefined) throw new Error('the lock is already held');
    const client = new pg.Client({ connectionString: this.connectionString });
    this.client = client;
    await client.connect();
    await client.query('begin');
    await client.query('select pg_advisory_xact_lock($1)', [BOOKING_WRITE_LOCK_KEY]);
    const pid = await client.query('select pg_backend_pid() as pid');
    this.holderPid = pid.rows[0].pid;
  }

  async release(): Promise<void> {
    const client = this.client;
    this.client = undefined;
    if (client === undefined) return;
    try {
      await client.query('rollback');
    } finally {
      await client.end();
    }
  }

  // The process ids that wait now for the lock (not granted), other than the connection of the test that holds it.
  async waitingPids(): Promise<number[]> {
    const result = await this.db.query(
      `select distinct pid from pg_locks
        where locktype = 'advisory' and classid = 0 and objid = $1::oid and objsubid = 1 and not granted
          and database = (select oid from pg_database where datname = current_database())`,
      [BOOKING_WRITE_LOCK_KEY],
    );
    return result.rows.map((row) => row.pid as number).filter((pid) => pid !== this.holderPid);
  }

  // Waits (the check is repeated, one reading with one waiting pid is not an error) until two different connections wait for the lock and no
  // answer has come yet; the value shown on a failure carries both numbers. The lock is released afterwards and also when the wait fails.
  async releaseWhenTwoWait(answered: () => number): Promise<void> {
    try {
      await expect
        .poll(async () => {
          if (answered() > 0) throw new Error('an answer arrived before the writing lock was released');
          return { waiting: (await this.waitingPids()).length, answered: answered() };
        }, {
          message: 'méně než dvě čekající žádosti o zámek zápisů (nebo přišla odpověď dřív, než byl zámek uvolněn): počet čekajících a odpovědí je v hodnotě níže',
        })
        .toEqual({ waiting: 2, answered: 0 });
    } finally {
      await this.release();
    }
  }
}
