// Data of the batch "Hromadné smazání zrušených rezervací ve dnech" written straight into the database as a precondition and read back as
// proof (docs/test-cases/US-11-hromadne-smazani.md and "Pro automatizaci" of docs/test-cases/US-11-hromadne-zruseni.md).
// Cleanup (fixture deleteData in support/us11-delete-fixtures.ts), also when the test fails: only own rows (by id and by the unique name),
// then the audit rows of their ids. Never a bulk delete.
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { pragueInstant } from './dates';
import { addDays } from './overview-days';
import { uniquePhone } from './phones';
import { type PreparedService, uniqueName } from './services';
import { sortedIds } from './us11-delete-answer';

export type BookingStatus = 'pending' | 'confirmed' | 'cancelled';

// A booking of the test: its label in the test case ("Z1", "P"), its values and the state it was written in.
export type Own = {
  label: string;
  id: string;
  name: string;
  phone: string;
  address: string | null;
  note: string | null;
  status: BookingStatus;
  cancelledBy: 'owner' | 'client' | null;
  location: 'studio' | 'client_home';
  serviceName: string;
  // Instants as ISO text (UTC).
  startsAt: string;
  endsAt: string;
  version: number;
};

// What the database holds about one own booking: the row (when it exists) and the actions of its audit records, oldest first.
export type State = { exists: boolean; status?: string; cancelledBy?: string | null; version?: number; audit: string[] };

export type AuditRow = { action: string; actor: string; before: Record<string, unknown> | null; after: Record<string, unknown> | null };

// The instant at which a Prague wall clock shows `time` on `isoDay` (not for the nights of the clock change: those tests give UTC instants).
export const instant = (isoDay: string, time: string): string => pragueInstant(isoDay, time).toISOString();

// Start and end of a booking on one Prague day; `endsNextDay` puts the end on the following day (23:30 to 00:30).
export const span = (isoDay: string, from: string, to: string, endsNextDay = false): { startsAt: string; endsAt: string } => ({
  startsAt: instant(isoDay, from),
  endsAt: instant(endsNextDay ? addDays(isoDay, 1) : isoDay, to),
});

// An instant given in UTC: `isoDay` plus a number of days and "HH:MM" UTC.
export const utc = (isoDay: string, time: string, dayOffset = 0): string => `${addDays(isoDay, dayOffset)}T${time}:00.000Z`;

// A Prague wall-clock time of a day that has the same offset to UTC the whole day (+1 hour in winter, +2 in summer), as an instant: the test
// writes the fixtures of the days around midnight as UTC instants and does not depend on the time zone code of the suite.
export function atOffset(isoDay: string, time: string, offsetHours: number): string {
  const [year, month, day] = isoDay.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  return new Date(Date.UTC(year, month - 1, day, hour - offsetHours, minute)).toISOString();
}

export const idsOf = (owns: Own[]): string[] => sortedIds(owns.map((own) => own.id));

// The text of the fingerprint the server issues for the deletion of these cancelled bookings (app_src/src/modules/bookings/api.ts:835):
// the bookings in the order of the start, then of the id, each with its version (1 unless `versions` says another one by label).
export function fingerprintOf(first: string, last: string, owns: Own[], versions: Record<string, number> = {}): string {
  const ordered = [...owns].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return JSON.stringify({ operation: 'deleteRange', first, last, bookings: ordered.map((own) => [own.id, versions[own.label] ?? own.version]) });
}

// The state of bookings nothing happened to.
export const unchanged = (owns: Own[]): Record<string, State> =>
  Object.fromEntries(owns.map((own) => [own.label, { exists: true, status: own.status, cancelledBy: own.cancelledBy, version: own.version, audit: [] } satisfies State]));

// The state of bookings deleted for good: no row, one record "booking.deleted".
export const deleted = (owns: Own[]): Record<string, State> => Object.fromEntries(owns.map((own) => [own.label, { exists: false, audit: ['booking.deleted'] } satisfies State]));

// Which own booking each shown item is (by the unique name and phone), in the order shown; an item of nobody of the test is "? <text>".
export const labelsOf = (texts: string[], owns: Own[]): string[] =>
  texts.map((text) => owns.find((own) => text.includes(own.name) && text.includes(own.phone))?.label ?? `? ${text}`);

export class DeleteData {
  private readonly ids: string[] = [];
  private readonly names: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // --- preconditions ---

  // A booking of the test written into the table. The id and the name are registered for cleanup before the insert.
  async add(input: {
    label: string;
    service: PreparedService;
    status: BookingStatus;
    startsAt: string;
    endsAt: string;
    location?: 'studio' | 'client_home';
    cancelledBy?: 'owner' | 'client';
    note?: string | null;
  }): Promise<Own> {
    const location = input.location ?? 'studio';
    const own: Own = {
      label: input.label,
      id: randomUUID(),
      name: uniqueName('QA Hromadne'),
      phone: uniquePhone(),
      address: location === 'client_home' ? uniqueName('QA Ulice 12') : null,
      note: input.note ?? null,
      status: input.status,
      cancelledBy: input.status === 'cancelled' ? (input.cancelledBy ?? 'owner') : null,
      location,
      serviceName: input.service.name,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      version: 1,
    };
    this.ids.push(own.id);
    this.names.push(own.name);
    await this.db.query(
      `insert into bookings (id, service_id, starts_at, ends_at, customer_name, customer_phone, customer_address, note, status, cancelled_by,
                             form_token, location, service_name, service_duration_minutes, service_price_czk)
       values ($1, $2, $3::timestamptz, $4::timestamptz, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14::int, $15::int)`,
      [
        own.id,
        input.service.id,
        own.startsAt,
        own.endsAt,
        own.name,
        own.phone,
        own.address,
        own.note,
        own.status,
        own.cancelledBy,
        randomUUID(),
        own.location,
        own.serviceName,
        input.service.durationMinutes,
        input.service.priceCzk,
      ],
    );
    return own;
  }

  // Someone changed the booking meanwhile (the application cannot edit a cancelled booking): the version goes up by one.
  async bumpVersion(own: Own): Promise<void> {
    const result = await this.db.query('update bookings set version = version + 1 where id = $1', [own.id]);
    if (result.rowCount !== 1) throw new Error(`booking ${own.label} not found, its version was not raised`);
  }

  // The same with a new phone and note (as if someone edited the booking); the version goes up by one.
  async editContact(own: Own, phone: string, note: string): Promise<void> {
    const result = await this.db.query('update bookings set version = version + 1, customer_phone = $2, note = $3 where id = $1', [own.id, phone, note]);
    if (result.rowCount !== 1) throw new Error(`booking ${own.label} not found, it was not edited`);
  }

  // The booking is deleted by someone else (a precondition of a test that exchanges one cancelled booking for another).
  async removeRow(own: Own): Promise<void> {
    const result = await this.db.query('delete from bookings where id = $1', [own.id]);
    if (result.rowCount !== 1) throw new Error(`booking ${own.label} not found, it was not deleted`);
  }

  // --- the days of a test must be free of everything of anybody else ---

  // Any booking, in any state, that touches the days from the day before `first` to the day after `last` (Prague days). The check of the
  // whole block comes before the first write of the test; foreign data is for the owner of the database to decide about, nothing is removed.
  async requireNoBookings(first: string, last: string): Promise<void> {
    const result = await this.db.query(
      `select id, status, customer_name, to_char(starts_at at time zone 'Europe/Prague', 'YYYY-MM-DD HH24:MI') as starts
         from bookings
        where starts_at < ($2::date + 2)::timestamp at time zone 'Europe/Prague'
          and ends_at > ($1::date - 1)::timestamp at time zone 'Europe/Prague'
        order by starts_at`,
      [first, last],
    );
    if (result.rows.length > 0) {
      const found = result.rows.map((row) => `${row.id} (${row.status}, ${row.customer_name}) ${row.starts}`);
      throw new Error(`BLOKOVÁNO: v rozsahu dnů ${first} až ${last} (a v sousedních dnech) jsou cizí rezervace: ${found.join('; ')}`);
    }
  }

  // The ids of a list the application showed, sorted, for the comparison with the own bookings. An item of nobody of the test is a failure
  // (a wrong selection of the application), except when the database proves that it is a foreign cancelled booking that starts in the chosen
  // days: then the preparation of the test was wrong (BLOKOVÁNO), not the application.
  async listed(ids: string[] | undefined, first: string, last: string): Promise<string[]> {
    if (ids === undefined) throw new Error('the answer carries no list of bookings where the test expects one');
    const own = new Set(this.ids);
    const extra = ids.filter((id) => !own.has(id));
    if (extra.length > 0) {
      const found = await this.db.query(
        `select id from bookings
          where id = any($1::uuid[]) and status = 'cancelled'
            and starts_at >= $2::date::timestamp at time zone 'Europe/Prague'
            and starts_at < ($3::date + 1)::timestamp at time zone 'Europe/Prague'`,
        [extra, first, last],
      );
      if (found.rows.length > 0) throw new Error(`BLOKOVÁNO: v seznamu je cizí zrušená rezervace, která do vybraných dnů patří: ${found.rows.map((row) => row.id).join(', ')}`);
    }
    return sortedIds(ids);
  }

  // --- proof ---

  async state(own: Own): Promise<State> {
    const row = await this.db.query('select status, cancelled_by, version from bookings where id = $1', [own.id]);
    const audit = await this.db.query('select action from audit_log where entity_id = $1 order by id', [own.id]);
    const actions = audit.rows.map((record) => record.action as string);
    if (row.rows.length === 0) return { exists: false, audit: actions };
    return { exists: true, status: row.rows[0].status, cancelledBy: row.rows[0].cancelled_by, version: row.rows[0].version, audit: actions };
  }

  // The state of every booking, by its label.
  async states(owns: Own[]): Promise<Record<string, State>> {
    const result: Record<string, State> = {};
    for (const own of owns) result[own.label] = await this.state(own);
    return result;
  }

  async phoneAndNoteOf(own: Own): Promise<{ phone: string; note: string | null }> {
    const result = await this.db.query('select customer_phone, note from bookings where id = $1', [own.id]);
    if (result.rows.length !== 1) throw new Error(`booking ${own.label} is not in the database`);
    return { phone: result.rows[0].customer_phone, note: result.rows[0].note };
  }

  async auditRows(own: Own): Promise<AuditRow[]> {
    const result = await this.db.query('select action, actor, "before", "after" from audit_log where entity_id = $1 order by id', [own.id]);
    return result.rows.map((row) => ({ action: row.action, actor: row.actor, before: row.before, after: row.after }));
  }

  // The start of the booking as the database holds it, in epoch milliseconds (two nights' hours that look the same in Prague time differ here).
  async startsAtMs(own: Own): Promise<number> {
    const result = await this.db.query('select (extract(epoch from starts_at) * 1000)::bigint::text as ms from bookings where id = $1', [own.id]);
    if (result.rows.length !== 1) throw new Error(`booking ${own.label} is not in the database`);
    return Number(result.rows[0].ms);
  }

  // The number of rows of "booking.deleted" about one entity.
  async deletedRecords(own: Own): Promise<number> {
    const result = await this.db.query("select count(*)::int as n from audit_log where action = 'booking.deleted' and entity_id = $1", [own.id]);
    return result.rows[0].n;
  }

  // --- cleanup ---

  // Own rows and their audit records; callable in the middle of a test (between the rounds) and again in the teardown.
  async removeAll(): Promise<void> {
    const ids = [...this.ids];
    const names = [...this.names];
    this.ids.length = 0;
    this.names.length = 0;
    try {
      await this.db.query('delete from bookings where id = any($1::uuid[]) or customer_name = any($2::text[])', [ids, names]);
    } finally {
      await this.db.query('delete from audit_log where entity_id = any($1::text[])', [ids]);
    }
  }
}
