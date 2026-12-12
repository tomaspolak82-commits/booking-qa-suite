// Data of the batch US-09 (overview of bookings): the free stretch of calendar a test works in, the bookings it writes straight
// into the _test database and the facts it reads back (docs/test-cases/US-09-prehled-rezervaci.md, "Společné zásady dávky").
// Nothing here changes foreign data; foreign data that is in the way is BLOKOVÁNO, never moved or removed.
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import type { TestBookings } from './bookings';
import { dayFromToday } from './dates';
import type { TestOwner } from './owner';
import { addDays, czechTermPattern, mondayOf, weekdayIndexOf } from './overview-days';
import { uniquePhone } from './phones';
import { uniqueName, type PreparedService, type TestServices } from './services';

// A service of its own with a unique name (removed by the fixture testServices), so a row can be told apart by the service it names.
export function newService(services: TestServices): Promise<PreparedService> {
  return services.create({ name: uniqueName('QA Prehled sluzba'), description: 'Test.', durationMinutes: 60, priceCzk: 700, active: true });
}

// --- foreign data in a stretch of days ---

// Bookings (any state) and blocks that touch the days from `fromDay` to `untilDay` (the last one not included), Prague time.
export async function rowsTouching(db: pg.Pool, fromDay: string, untilDay: string): Promise<string[]> {
  const found: string[] = [];
  const bookings = await db.query(
    `select id, status, customer_name from bookings
      where starts_at < $2::date::timestamp at time zone 'Europe/Prague' and ends_at > $1::date::timestamp at time zone 'Europe/Prague'`,
    [fromDay, untilDay],
  );
  for (const row of bookings.rows) found.push(`booking ${row.id} (${row.status}, ${row.customer_name})`);
  const blocks = await db.query(
    `select id from blocks
      where starts_at < $2::date::timestamp at time zone 'Europe/Prague' and ends_at > $1::date::timestamp at time zone 'Europe/Prague'`,
    [fromDay, untilDay],
  );
  for (const row of blocks.rows) found.push(`block ${row.id}`);
  return found;
}

// The test works only where nothing of anybody else is (days `fromDay` to `lastDay`, both included).
export async function requireNothingForeign(db: pg.Pool, fromDay: string, lastDay: string, message: string): Promise<void> {
  const found = await rowsTouching(db, fromDay, addDays(lastDay, 1));
  if (found.length > 0) throw new Error(`BLOKOVÁNO: ${message} (${found.join('; ')})`);
}

// The first Monday from `minAhead` days after today (Prague) on, searched week by week up to `maxAhead` days, for which the days
// from `before` days earlier to `after` days later hold no booking and no block. Nothing found is BLOKOVÁNO.
export async function findFreeMonday(db: pg.Pool, range: { minAhead: number; maxAhead: number; before: number; after: number }, message: string): Promise<string> {
  const today = dayFromToday(0).iso;
  let candidate = addDays(today, range.minAhead);
  candidate = addDays(candidate, (8 - weekdayIndexOf(candidate)) % 7);
  const limit = addDays(today, range.maxAhead);
  while (candidate <= limit) {
    const found = await rowsTouching(db, addDays(candidate, -range.before), addDays(candidate, range.after + 1));
    if (found.length === 0) return candidate;
    candidate = addDays(candidate, 7);
  }
  throw new Error(`BLOKOVÁNO: ${message}`);
}

// VD of the batch: the Monday that is D0 of the test (docs, "Základní den D0 a volný interval"): from 150 days after today on, days
// VD-35 to VD+42 without anything foreign.
export const findBaseMonday = (db: pg.Pool): Promise<string> =>
  findFreeMonday(db, { minAhead: 150, maxAhead: 700, before: 35, after: 42 }, 'žádný volný týden pro test');

// --- pending bookings in the whole database ---

export async function pendingIds(db: pg.Pool): Promise<string[]> {
  const result = await db.query("select id from bookings where status = 'pending' order by id");
  return result.rows.map((row) => row.id);
}

// --- own bookings ---

export type OwnBooking = { id: string; name: string; phone: string };

export type BookingSpec = {
  isoDay: string;
  from: string;
  to: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  location?: 'studio' | 'client_home';
};

// A booking of its own with a unique name and phone, written straight into the table (a precondition, not the behaviour under
// test). The name is registered for cleanup by the insert, before the row is written.
export async function addBooking(bookings: TestBookings, service: PreparedService, spec: BookingSpec): Promise<OwnBooking> {
  const name = uniqueName('QA Prehled');
  const phone = uniquePhone();
  const location = spec.location ?? 'studio';
  const id = await bookings.insertOccupying({
    service,
    isoDay: spec.isoDay,
    from: spec.from,
    to: spec.to,
    status: spec.status,
    location,
    address: location === 'client_home' ? 'Testovací ulice 1, Praha' : null,
    customerName: name,
    customerPhone: phone,
  });
  return { id, name, phone };
}

// The content of a row of the bar in the order the application writes it: term (weekday, date, start time), service, client name
// and phone (label kód: admin-section.tsx:74).
export function barRowPattern(isoDay: string, time: string, serviceName: string, booking: OwnBooking): RegExp {
  return new RegExp(`${czechTermPattern(isoDay, time).source}[\\s\\S]*${serviceName}[\\s\\S]*${booking.name}[\\s\\S]*${booking.phone}`);
}

// --- what the tests read back from the database ---

export async function statusOf(db: pg.Pool, bookingId: string): Promise<string> {
  const result = await db.query('select status from bookings where id = $1', [bookingId]);
  if (result.rows.length !== 1) throw new Error(`booking ${bookingId} not found`);
  return result.rows[0].status;
}

export type BookingFacts = { status: string; version: number; auditRows: number };

// Status, version and the number of audit rows of every action that name the booking as their entity.
export async function factsOf(db: pg.Pool, bookingId: string): Promise<BookingFacts> {
  const result = await db.query(
    'select status, version, (select count(*)::int from audit_log where entity_id = $2) as audit_rows from bookings where id = $1',
    [bookingId, bookingId],
  );
  if (result.rows.length !== 1) throw new Error(`booking ${bookingId} not found`);
  const row = result.rows[0];
  return { status: row.status, version: row.version, auditRows: row.audit_rows };
}

// A booking that is over by the clock of the database (not by the clock of the server, which the tests move): ends_at < now().
export async function requireOverInDatabase(db: pg.Pool, bookingId: string): Promise<void> {
  const result = await db.query('select ends_at < now() as over from bookings where id = $1', [bookingId]);
  if (result.rows.length !== 1) throw new Error(`booking ${bookingId} not found`);
  if (result.rows[0].over !== true) throw new Error(`the preparation is wrong: booking ${bookingId} has not ended by the clock of the database`);
}

// Start and end of a booking as UTC wall clock "YYYY-MM-DD HH24:MI".
export async function utcTimesOfBooking(db: pg.Pool, bookingId: string): Promise<{ starts: string; ends: string }> {
  const result = await db.query(
    `select to_char(starts_at at time zone 'UTC', 'YYYY-MM-DD HH24:MI') as starts, to_char(ends_at at time zone 'UTC', 'YYYY-MM-DD HH24:MI') as ends
       from bookings where id = $1`,
    [bookingId],
  );
  if (result.rows.length !== 1) throw new Error(`booking ${bookingId} not found`);
  return { starts: result.rows[0].starts, ends: result.rows[0].ends };
}

export async function utcTimesOfBlock(db: pg.Pool, blockId: string): Promise<{ starts: string; ends: string }> {
  const result = await db.query(
    `select to_char(starts_at at time zone 'UTC', 'YYYY-MM-DD HH24:MI') as starts, to_char(ends_at at time zone 'UTC', 'YYYY-MM-DD HH24:MI') as ends
       from blocks where id = $1`,
    [blockId],
  );
  if (result.rows.length !== 1) throw new Error(`block ${blockId} not found`);
  return { starts: result.rows[0].starts, ends: result.rows[0].ends };
}

// Which of two bookings has the lower id by the database's own ordering (order by id, not a comparison of texts in Node).
export async function idsInDatabaseOrder(db: pg.Pool, bookingIds: string[]): Promise<string[]> {
  const result = await db.query('select id from bookings where id = any($1::uuid[]) order by id', [bookingIds]);
  return result.rows.map((row) => row.id);
}

// --- blocks over more than one day ---

// A block that starts on one Prague day and ends on another (the application never writes one, a row written for the check of
// the drawing only). The id is registered with the owner fixture for cleanup before the row is written.
export async function insertSpanningBlock(db: pg.Pool, owner: TestOwner, input: { fromDay: string; from: string; toDay: string; to: string }): Promise<string> {
  const id = randomUUID();
  owner.trackBlock(id);
  await db.query(
    `insert into blocks (id, starts_at, ends_at)
     values ($1, ($2::date + $3::time) at time zone 'Europe/Prague', ($4::date + $5::time) at time zone 'Europe/Prague')`,
    [id, input.fromDay, input.from, input.toDay, input.to],
  );
  return id;
}

// The Monday of the week of a day (re-exported so a test needs one import for its days).
export { mondayOf };
