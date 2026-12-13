// The database side of the batch US-11 "hromadné zrušení" (docs/test-cases/US-11-hromadne-zruseni.md, "Pro automatizaci"): the bookings the test
// writes straight into the table (a precondition, not the behaviour under test), the reading of their state and audit, the check that the block of
// days is empty, the rule that makes an audit write fail, the temporary triggers that make the change of one row fail, and the cleanup of all of it.
// Every id, name and rule is registered before it is written, so a failing test still cleans up.
// Errors of the database are never swallowed: a refusal that a proof expects is read from the rejected promise with `.then(ok, refused)`.
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { cancelledEntry, NAME_LABEL } from '../data/us11-cancel';
import { uniquePhone } from './phones';
import { type PreparedService, uniqueName } from './services';
import { underRuntimeRole } from './tk04-db';
import type { Term } from './us11-cancel-days';

export type Made = { id: string; name: string; phone: string; address: string | null; note: string | null };

export type BookingState = {
  status: string;
  cancelledBy: string | null;
  version: number;
  startsAtMs: number;
  endsAtMs: number;
  name: string;
  phone: string;
  address: string | null;
  note: string | null;
};

export type AuditEntry = { action: string; actor: string; before: unknown; after: unknown };

export type NewBooking = {
  service: PreparedService;
  term: Term;
  status: 'pending' | 'confirmed' | 'cancelled';
  // "client_home" gets a unique address of its own, "studio" none (the default).
  location?: 'studio' | 'client_home';
  // A unique note of the client (none when left out).
  withNote?: boolean;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const AUDIT_FAILURE_MESSAGE = 'qa: forced audit_log failure';
const UPDATE_FAILURE_MESSAGE = 'qa: forced bookings update failure';

// What the refusal of the database to one proof looks like: its message, or an error that is not an error of the database is thrown.
function refusalMessage(error: unknown): string {
  if (!(error instanceof pg.DatabaseError)) throw error;
  return error.message;
}

export class CancelData {
  private readonly ids: string[] = [];
  private readonly names: string[] = [];
  private readonly cardNames: string[] = [];
  private readonly cardPhones: string[] = [];
  private readonly auditRules: string[] = [];
  private readonly triggers: string[] = [];

  constructor(
    private readonly db: pg.Pool,
    private readonly connectionString: string,
  ) {}

  // --- writing bookings of the test ---

  // One booking of a client of its own (unique name and phone), written as it would be after the application had saved it: version 1, a cancelled
  // one cancelled by the owner. The id and the name are registered first. Unlike the other batches the end is a given instant, not the length of the
  // service, so a booking may end after midnight.
  async add(input: NewBooking): Promise<Made> {
    const made: Made = {
      id: randomUUID(),
      name: uniqueName(NAME_LABEL),
      phone: uniquePhone(),
      address: input.location === 'client_home' ? uniqueName('QA Adresa') : null,
      note: input.withNote ? uniqueName('QA Poznamka') : null,
    };
    this.ids.push(made.id);
    this.names.push(made.name);
    await this.db.query(
      `insert into bookings (id, service_id, starts_at, ends_at, customer_name, customer_phone, customer_address, note, status, cancelled_by,
                             form_token, location, service_name, service_duration_minutes, service_price_czk)
       values ($1, $2, $3::timestamptz, $4::timestamptz, $5, $6, $7, $8, $9::text, case when $9::text = 'cancelled' then 'owner' else null end,
               $10, $11, $12, $13::int, $14::int)`,
      [
        made.id,
        input.service.id,
        input.term.startsAt.toISOString(),
        input.term.endsAt.toISOString(),
        made.name,
        made.phone,
        made.address,
        made.note,
        input.status,
        randomUUID(),
        input.location ?? 'studio',
        input.service.name,
        input.service.durationMinutes,
        input.service.priceCzk,
      ],
    );
    return made;
  }

  // Deletes the row of a booking of the test (TC-11-17: the booking is replaced by another one in the same term).
  async removeRow(bookingId: string): Promise<void> {
    if (!this.ids.includes(bookingId)) throw new Error(`booking ${bookingId} is not one of the test, it is not deleted`);
    const result = await this.db.query('delete from bookings where id = $1', [bookingId]);
    if (result.rowCount !== 1) throw new Error(`booking ${bookingId} not found, nothing was deleted`);
  }

  // The card of the card file that confirming this booking creates (TC-11-12, round 1): removed with the rest.
  trackCard(made: Made): void {
    this.cardNames.push(made.name);
    this.cardPhones.push(made.phone);
  }

  // --- reading ---

  async state(bookingId: string): Promise<BookingState> {
    const result = await this.db.query(
      `select status, cancelled_by, version, customer_name, customer_phone, customer_address, note,
              (extract(epoch from starts_at) * 1000)::bigint::text as starts_ms, (extract(epoch from ends_at) * 1000)::bigint::text as ends_ms
         from bookings where id = $1`,
      [bookingId],
    );
    if (result.rows.length !== 1) throw new Error(`booking ${bookingId} not found`);
    const row = result.rows[0];
    return {
      status: row.status,
      cancelledBy: row.cancelled_by,
      version: Number(row.version),
      startsAtMs: Number(row.starts_ms),
      endsAtMs: Number(row.ends_ms),
      name: row.customer_name,
      phone: row.customer_phone,
      address: row.customer_address,
      note: row.note,
    };
  }

  // The states of several bookings, in the order given.
  async states(bookingIds: string[]): Promise<BookingState[]> {
    const states: BookingState[] = [];
    for (const bookingId of bookingIds) states.push(await this.state(bookingId));
    return states;
  }

  // The audit entries about one booking, oldest first.
  async audit(bookingId: string): Promise<AuditEntry[]> {
    const result = await this.db.query('select action, actor, "before", "after" from audit_log where entity_id = $1 order by id', [bookingId]);
    return result.rows.map((row) => ({ action: row.action, actor: row.actor, before: row.before, after: row.after }));
  }

  // The entries "booking.cancelled" about one booking.
  async cancelledAudit(bookingId: string): Promise<AuditEntry[]> {
    return (await this.audit(bookingId)).filter((entry) => entry.action === 'booking.cancelled');
  }

  // Every audit entry about any of the bookings (no entry at all is the proof that nothing was cancelled).
  async auditOfAll(bookingIds: string[]): Promise<AuditEntry[]> {
    const entries: AuditEntry[] = [];
    for (const bookingId of bookingIds) entries.push(...(await this.audit(bookingId)));
    return entries;
  }

  // How many entries "booking.cancelled" the audit has about these bookings.
  async cancelledAuditCount(bookingIds: string[]): Promise<number> {
    const result = await this.db.query("select count(*)::int as n from audit_log where action = 'booking.cancelled' and entity_id = any($1::text[])", [bookingIds]);
    return result.rows[0].n;
  }

  // --- the block of days must be empty ---

  // BLOKOVÁNO when a booking of any state of anybody stands in the Prague days from the day before `firstIso` to the day after `lastIso` (the union
  // of everything the test sends and writes, plus the neighbours: docs, "Blok dnů a cizí data"). Call it before the first write of the test.
  async requireNoBookingsInRange(firstIso: string, lastIso: string): Promise<void> {
    const result = await this.db.query(
      `select id, status, customer_name,
              to_char(starts_at at time zone 'Europe/Prague', 'YYYY-MM-DD HH24:MI') as starts,
              to_char(ends_at at time zone 'Europe/Prague', 'YYYY-MM-DD HH24:MI') as ends
         from bookings
        where starts_at < ($2::date + 2)::timestamp at time zone 'Europe/Prague'
          and ends_at > ($1::date - 1)::timestamp at time zone 'Europe/Prague'
        order by starts_at`,
      [firstIso, lastIso],
    );
    if (result.rows.length > 0) {
      const found = result.rows.map((row) => `${row.id} (${row.status}, ${row.customer_name}) ${row.starts} to ${row.ends}`);
      throw new Error(`BLOKOVÁNO: v rozsahu dnů jsou cizí rezervace: ${firstIso} až ${lastIso} (a sousední dny): ${found.join('; ')}`);
    }
  }

  // The safeguard against a wrong choice (docs, "Pojistka proti chybnému výběru"): a booking in the list that is not the test's own is a failure of
  // the application, except when the database shows that it really exists, is not cancelled and touches the days: then somebody else wrote it
  // after the check of the block and the test is BLOKOVÁNO. Anything else (a missing own one, a duplicate) is left to the test's comparison.
  async requireOnlyOwn(listedIds: string[] | undefined, firstIso: string, lastIso: string): Promise<void> {
    const foreign = (listedIds ?? []).filter((listedId) => !this.ids.includes(listedId));
    if (foreign.length === 0) return;
    const result = await this.db.query(
      `select id from bookings
        where id = any($1::text[]::uuid[]) and status <> 'cancelled'
          and starts_at < ($3::date + 1)::timestamp at time zone 'Europe/Prague' and ends_at > $2::date::timestamp at time zone 'Europe/Prague'`,
      [foreign, firstIso, lastIso],
    );
    if (result.rows.length > 0) throw new Error(`BLOKOVÁNO: v seznamu je cizí rezervace: ${result.rows.map((row) => row.id).join(', ')}`);
  }

  // --- a failing audit write ---

  // The next audit entry `action` about this booking cannot be written (a rule in qa.audit_fail_rules by entity_id). The proof does not use the
  // application: an insert of such an entry in a transaction that is always cancelled must end with the error of the trigger, as the application's role
  // sees it; otherwise BLOKOVÁNO.
  async armAuditFailure(action: string, bookingId: string): Promise<void> {
    this.auditRules.push(bookingId);
    await this.db.query('insert into qa.audit_fail_rules (action, entity_id) values ($1, $2)', [action, bookingId]);
    const message = await underRuntimeRole(
      this.connectionString,
      (client) =>
        client.query("insert into audit_log (action, actor, entity_id) values ($1, 'owner', $2)", [action, bookingId]).then(() => 'the entry was written', refusalMessage),
      'rollback',
    );
    if (!message.includes(AUDIT_FAILURE_MESSAGE)) throw new Error(`BLOKOVÁNO: pravidlo selhání auditu nezabralo (odpověď databáze: ${message})`);
  }

  async disarmAuditFailure(): Promise<void> {
    if (this.auditRules.length === 0) return;
    await this.db.query('delete from qa.audit_fail_rules where entity_id = any($1::text[])', [this.auditRules]);
    this.auditRules.length = 0;
  }

  // --- a failing change of one row ---

  // (a) the change (UPDATE) of this one row ends with an error. A trigger only for this id, removed by disarmRowTriggers().
  async armRowUpdateError(bookingId: string): Promise<void> {
    await this.armRowTrigger(bookingId, 'error');
    const message = await this.tryUpdateAsApplication(bookingId);
    if (!message.includes(UPDATE_FAILURE_MESSAGE)) throw new Error(`BLOKOVÁNO: spouštěč změny řádku nezabral (odpověď databáze: ${message})`);
  }

  // (b) the change of this one row quietly changes nothing (zero rows, no error): a BEFORE trigger returns NULL.
  async armRowUpdateSilent(bookingId: string): Promise<void> {
    await this.armRowTrigger(bookingId, 'silent');
    const message = await this.tryUpdateAsApplication(bookingId);
    if (message !== 'changed 0 rows') throw new Error(`BLOKOVÁNO: spouštěč, který tiše nic nezmění, nezabral (odpověď databáze: ${message})`);
  }

  async disarmRowTriggers(): Promise<void> {
    for (const name of this.triggers) await this.db.query(`drop trigger if exists "${name}" on public.bookings`);
    this.triggers.length = 0;
  }

  // The proof from a connection of its own (not the one that created the trigger), under the role of the application, in a transaction that is
  // always cancelled: what the change of this row comes to.
  private tryUpdateAsApplication(bookingId: string): Promise<string> {
    return underRuntimeRole(
      this.connectionString,
      (client) =>
        client.query('update bookings set status = status where id = $1', [bookingId]).then((result) => `changed ${result.rowCount} rows`, refusalMessage),
      'rollback',
    );
  }

  private async armRowTrigger(bookingId: string, kind: 'error' | 'silent'): Promise<void> {
    // The id goes into the text of a statement (a trigger has no parameters), so it must be exactly a UUID.
    if (!UUID.test(bookingId)) throw new Error(`not a booking id: ${bookingId}`);
    const name = `us11_cancel_${kind}_${bookingId.replaceAll('-', '')}`;
    // Registered before it is created, so a trigger that got in is removed.
    this.triggers.push(name);
    await this.db.query(`create or replace function qa.us11_cancel_row_error() returns trigger language plpgsql security definer set search_path = pg_catalog as $$
      begin raise exception '${UPDATE_FAILURE_MESSAGE}'; end $$`);
    await this.db.query(`create or replace function qa.us11_cancel_row_silent() returns trigger language plpgsql security definer set search_path = pg_catalog as $$
      begin return null; end $$`);
    await this.db.query(
      `create trigger "${name}" before update on public.bookings for each row when (old.id = '${bookingId}'::uuid) execute function qa.us11_cancel_row_${kind}()`,
    );
  }

  // --- cleanup ---

  // The triggers and the rules first, then the bookings (a card cannot be deleted while a booking points to it), the cards the confirming made,
  // and the audit entries of the bookings and of the cards.
  async removeAll(): Promise<void> {
    await this.disarmRowTriggers();
    await this.disarmAuditFailure();
    const cardIds = await this.db.query('select id from clients where name = any($1::text[]) or phone = any($2::text[])', [this.cardNames, this.cardPhones]);
    if (this.ids.length > 0 || this.names.length > 0) {
      await this.db.query('delete from bookings where id = any($1::uuid[]) or customer_name = any($2::text[])', [this.ids, this.names]);
    }
    if (cardIds.rows.length > 0) await this.db.query('delete from clients where id = any($1::uuid[])', [cardIds.rows.map((row) => row.id)]);
    const entities = [...this.ids, ...cardIds.rows.map((row) => String(row.id))];
    if (entities.length > 0) await this.db.query('delete from audit_log where entity_id = any($1::text[])', [entities]);
    this.ids.length = 0;
    this.names.length = 0;
    this.cardNames.length = 0;
    this.cardPhones.length = 0;
  }
}

// The expected audit entries of cancelled bookings, from the states they were in before (TC-11-08, 13, 14, 15).
export const expectedCancelAudit = (before: 'pending' | 'confirmed'): AuditEntry[] => [cancelledEntry(before)];

// The address of a booking at the client's home; a booking without one is a mistake of the test, not a value to replace.
export function requireAddress(made: Made): string {
  if (made.address === null) throw new Error(`the booking ${made.name} has no address: it was written at the studio`);
  return made.address;
}

// How a line of the list ends: ", <name>, <phone>" (affected-bookings.tsx); the name and the phone of a test are unique, so this finds one client.
export const lineOf = (made: Made): RegExp => new RegExp(`, ${made.name}, ${made.phone}$`);
