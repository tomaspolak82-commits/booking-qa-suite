// Preparation and checks of the batch US-06 (limit of bookings per phone): the days and the clock, the bookings that "occupy"
// a phone written straight into the table as a precondition, the rows read back, and the verdict on an answer of the server.
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { DEFAULT_PHONE_LIMIT, FIRST_SEND_LIMIT_MS, PHONE_LIMIT_CODE } from '../data/phone-limit';
import { TEST_SERVICE } from '../data/booking-data';
import type { TestBookings } from './bookings';
import type { TestContact } from './contact';
import { type CalendarDay, dayFromToday, firstOpenDayFromDayAfterTomorrow, openDayAfter, pragueInstant } from './dates';
import { requireEmptyDays } from './empty-days';
import { textNeedle, type Needle } from './exposure';
import { expect, type ServerClock } from './fixtures';
import type { ForeignData } from './foreign';
import { asReadFromBrowser, refusedMarkers, savedMarkers, type Answer } from './replay';
import { type PreparedService, type TestServices, uniqueName } from './services';
import type { TestSettings } from './settings';

// The limit of the rules must be the default the test cases assume; the setting itself is US-15, so a different value is
// BLOKOVÁNO (a precondition that is not met), not an edit.
export async function requirePhoneLimit(db: pg.Pool, limit: number): Promise<void> {
  const result = await db.query('select max_bookings_per_phone from booking_rules where id = 1');
  if (result.rows.length !== 1) throw new Error('BLOKOVÁNO: booking_rules has no row with id 1');
  const stored = result.rows[0].max_bookings_per_phone;
  if (stored !== limit) throw new Error(`BLOKOVÁNO: the limit of bookings per phone is ${stored}, the test case needs ${limit}`);
}

export type LimitDay = {
  service: PreparedService;
  dayD: CalendarDay;
  // The next open day after D. It is checked (open 9:00 to 17:00, empty) only when the test asks for it with `secondDay`.
  dayE: CalendarDay;
  ownerPhone: string;
};

// What every test of the batch needs before the first action: the limit 2, the default rules, days D (and E) open 9:00 to
// 17:00 and empty, an own service of 60 minutes, the owner's phone as it is now, and the clock of the server at today 12:00
// of Prague time (set last, so nothing before it reaches the server; the fixture puts it back).
export async function prepareLimitDay(
  env: { db: pg.Pool; serverClock: ServerClock; testServices: TestServices; testSettings: TestSettings; testContact: TestContact },
  options: { secondDay?: boolean } = {},
): Promise<LimitDay> {
  const dayD = firstOpenDayFromDayAfterTomorrow();
  const dayE = openDayAfter(dayD);
  const used = options.secondDay ? [dayD, dayE] : [dayD];
  await requirePhoneLimit(env.db, DEFAULT_PHONE_LIMIT);
  await env.testSettings.useRules();
  for (const day of used) await env.testSettings.requireOpeningHours(day.iso, '09:00', '17:00');
  await requireEmptyDays(
    env.db,
    used.map((day) => day.iso),
  );
  const service = await env.testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
  const ownerPhone = await env.testContact.current();
  await env.serverClock.set(pragueInstant(dayFromToday(0).iso, '12:00'));
  return { service, dayD, dayE, ownerPhone };
}

// A booking written straight into the table (a precondition, not the behaviour under test). Unlike insertOccupying of
// support/bookings.ts it can set `source` (a booking the owner wrote) and who cancelled. The name is registered for cleanup first.
// `from` and `to` are Prague "HH:MM" of `isoDay`; a booking at the client's home needs an address of 5 to 200 characters, one
// at the studio none (the table's check). Returns the id of the row.
export type NewBooking = {
  service: PreparedService;
  isoDay: string;
  from: string;
  to: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  customerName: string;
  customerPhone: string;
  source?: 'web' | 'owner';
  cancelledBy?: 'owner' | 'client';
  location?: 'studio' | 'client_home';
  address?: string | null;
  note?: string | null;
};

export async function insertBooking(db: pg.Pool, bookings: TestBookings, input: NewBooking): Promise<string> {
  if (input.cancelledBy !== undefined && input.status !== 'cancelled') throw new Error('cancelledBy belongs only to a cancelled booking');
  const cancelledBy = input.status === 'cancelled' ? (input.cancelledBy ?? 'owner') : null;
  bookings.track(input.customerName);
  const result = await db.query(
    `insert into bookings (service_id, starts_at, ends_at, customer_name, customer_phone, customer_address, note, status, cancelled_by,
                           source, form_token, location, service_name, service_duration_minutes, service_price_czk)
     values ($1, ($2::date + $3::time) at time zone 'Europe/Prague', ($2::date + $4::time) at time zone 'Europe/Prague',
             $5, $6, $7, $8, $9::text, $10::text, $11::text, $12, $13, $14, $15::int, $16::int)
     returning id`,
    [
      input.service.id,
      input.isoDay,
      input.from,
      input.to,
      input.customerName,
      input.customerPhone,
      input.address ?? null,
      input.note ?? null,
      input.status,
      cancelledBy,
      input.source ?? 'web',
      randomUUID(),
      input.location ?? 'studio',
      input.service.name,
      input.service.durationMinutes,
      input.service.priceCzk,
    ],
  );
  return result.rows[0].id;
}

// Bookings of somebody else on one phone: one row for each slot, each with a unique name of its own. Returns their IDs in the
// order of the slots.
export async function occupyPhone(
  db: pg.Pool,
  bookings: TestBookings,
  input: {
    service: PreparedService;
    isoDay: string;
    phone: string;
    slots: { from: string; to: string; status: 'pending' | 'confirmed' | 'cancelled'; cancelledBy?: 'owner' | 'client'; source?: 'web' | 'owner' }[];
  },
): Promise<string[]> {
  const ids: string[] = [];
  for (const slot of input.slots) {
    ids.push(await insertBooking(db, bookings, { service: input.service, isoDay: input.isoDay, customerName: uniqueName('QA Cizi'), customerPhone: input.phone, ...slot }));
  }
  return ids;
}

// A client name of the test, unique and registered for cleanup before any form is sent.
export function trackedName(bookings: TestBookings, label = 'QA Klient'): string {
  const name = uniqueName(label);
  bookings.track(name);
  return name;
}

// A row of the table as the tests of the batch compare it: also the source and the one who cancelled.
export type LimitRow = {
  id: string;
  status: string;
  source: string;
  cancelledBy: string | null;
  location: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string | null;
  note: string | null;
  // Start and end in Prague time, split so a test compares day and time without time zone arithmetic.
  startsOnDay: string;
  startsAtTime: string;
  endsAtTime: string;
};

const SELECT_ROWS = `select id, status, source, cancelled_by, location, customer_name, customer_phone, customer_address, note,
        to_char(starts_at at time zone 'Europe/Prague', 'YYYY-MM-DD') as starts_on_day,
        to_char(starts_at at time zone 'Europe/Prague', 'HH24:MI') as starts_at_time,
        to_char(ends_at at time zone 'Europe/Prague', 'HH24:MI') as ends_at_time
   from bookings`;

function toRow(row: Record<string, string | null>): LimitRow {
  return {
    id: row.id as string,
    status: row.status as string,
    source: row.source as string,
    cancelledBy: row.cancelled_by,
    location: row.location as string,
    customerName: row.customer_name as string,
    customerPhone: row.customer_phone as string,
    customerAddress: row.customer_address,
    note: row.note,
    startsOnDay: row.starts_on_day as string,
    startsAtTime: row.starts_at_time as string,
    endsAtTime: row.ends_at_time as string,
  };
}

// Every booking with this stored phone, whatever its state, in the order of the start.
export async function rowsByPhone(db: pg.Pool, storedPhone: string): Promise<LimitRow[]> {
  const result = await db.query(`${SELECT_ROWS} where customer_phone = $1 order by starts_at, id`, [storedPhone]);
  return result.rows.map(toRow);
}

// Every booking with one of these client names, under any phone.
export async function rowsByNames(db: pg.Pool, names: string[]): Promise<LimitRow[]> {
  const result = await db.query(`${SELECT_ROWS} where customer_name = any($1::text[]) order by starts_at, id`, [names]);
  return result.rows.map(toRow);
}

export async function rowById(db: pg.Pool, bookingId: string): Promise<LimitRow> {
  const result = await db.query(`${SELECT_ROWS} where id = $1`, [bookingId]);
  if (result.rows.length !== 1) throw new Error(`booking ${bookingId} not found`);
  return toRow(result.rows[0]);
}

// What a search must look for to find the data of a foreign booking that is left out of the phone: the name, the note, the name
// of the service and the address. The phone is the client's own (it is sent with the form and the answer returns it), so it is
// not searched (TC-06-15).
export function foreignNeedlesWithoutPhone(data: ForeignData): Needle[] {
  const needles = [
    textNeedle(`name ${data.name}`, data.name),
    textNeedle(`note ${data.note}`, data.note),
    textNeedle(`service ${data.serviceName}`, data.serviceName),
  ];
  if (data.address !== null) needles.push(textNeedle(`address ${data.address}`, data.address));
  return needles;
}

// The guard of the clock of TC-06-06 and TC-06-07, in the order of the test case: the shape of the first answer (a failure when
// it is not HTTP 200 with the state saved or error), then the time that passed since `startedAtMs` (BLOKOVÁNO when booking A
// may have started meanwhile). The evidence of the first send is judged only after this.
export function requireFirstSendInTime(first: { status: number; answer: string }, startedAtMs: number): void {
  expect(first.status).toBe(200);
  const shaped = first.answer.includes('"status":"saved"') || first.answer.includes('"status":"error"');
  expect(shaped, `the answer is neither saved nor refused: ${first.answer.slice(0, 200)}`).toBe(true);
  const elapsedMs = Date.now() - startedAtMs;
  if (elapsedMs >= FIRST_SEND_LIMIT_MS) {
    throw new Error(`BLOKOVÁNO: the first send took ${elapsedMs} ms, booking A may have started meanwhile and the send would not prove a future booking`);
  }
}

// The answer of the server to a submission read in the browser (support/replay.ts, answerTextOf): refused by the limit of
// bookings per phone. The state "error" and the code PHONE_LIMIT; a refusal for another reason (SLOT_TAKEN, IP_LIMIT,
// BOT_CHECK_*, UNEXPECTED ...) does not pass, and neither does a saved booking.
export function expectRefusedByLimit(answer: string, what: string): void {
  for (const marker of refusedMarkers(PHONE_LIMIT_CODE)) expect(answer, `${what}: the answer is not a refusal by the limit (${marker} missing)`).toContain(marker);
  expect(answer, `${what}: the answer carries a saved booking`).not.toContain('"status":"saved"');
}

// The answer to a submission read in the browser: a saved booking with the state and all values of the summary (the term is
// not compared with a text: the stored row is).
export function expectSavedAnswer(answer: string, expected: { service: string; name: string; phone: string }, what: string): void {
  for (const marker of savedMarkers(expected)) expect(answer, `${what}: the answer is not a saved booking (${marker} missing)`).toContain(asReadFromBrowser(marker));
  expect(answer, `${what}: the answer carries an error`).not.toContain('"status":"error"');
}

// What an answer to a copy of the request sent from Node says: "saved" (state and all values of the summary), or "refused CODE".
// An answer that is not HTTP 200, or is neither saved nor refused, is a failure of the test (the application broke the shape
// of its answer), never BLOKOVÁNO (docs/test-cases/US-06-limit-na-telefon.md, "Odpověď kopie požadavku").
export function verdictOf(answer: Answer, expected: { service: string; name: string; phone: string }): string {
  const beginning = answer.text.slice(0, 200);
  expect(answer.status, `the answer was HTTP ${answer.status}: ${beginning}`).toBe(200);
  if (savedMarkers(expected).every((marker) => answer.text.includes(marker))) return 'saved';
  const error = answer.text.includes('"status":"error"') ? /"code":"([A-Z_]+)"/.exec(answer.text) : null;
  expect(error !== null || answer.text.includes('"status":"saved"'), `the answer is neither saved nor refused: ${beginning}`).toBe(true);
  return error ? `refused ${error[1]}` : `saved, but the summary differs: ${beginning}`;
}
