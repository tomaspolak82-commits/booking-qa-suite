// The start and the data of the tests of the batch US-12 "Úprava existující rezervace majitelkou"
// (docs/test-cases/US-12-uprava-existujici-rezervace.md, "Pro automatizaci", "Společné"). The start of the owner's day is the one of the
// batch of the manual write (support/us12-start.ts); this file adds the booking the owner edits (written straight into the table as a
// precondition: `insertOccupying`, source "web", version 1, no audit record), the other days of a test case and the reading of what
// the edit left in the tables. Nothing here is a locator.
import type pg from 'pg';
import { DAY_HOURS } from '../data/us12';
import { type CalendarDay, dayFromToday } from './dates';
import { requireEmptyDays } from './empty-days';
import type { TestBookings } from './bookings';
import { uniquePhone } from './phones';
import { weekdayIndexOf } from './overview-days';
import { type PreparedService, uniqueName } from './services';
import type { Us12Data } from './us12-data';
import type { Env } from './us12-start';

export const MINUTE_MS = 60_000;

// What the tests of this batch take from the fixtures: everything of the start of the manual write and the bookings of the test.
export type EditEnv = Env & { testBookings: TestBookings };

// The booking the owner edits: its row and the client it was written for.
export type EditBooking = { id: string; name: string; phone: string; address: string | null; note: string | null };

export type BookingInput = {
  service: PreparedService;
  isoDay: string;
  // Prague "HH:MM"; the end is written as the test case gives it.
  from: string;
  to: string;
  status?: 'pending' | 'confirmed';
  location?: 'studio' | 'client_home';
  // A booking at the client's home needs an address of 5 to 200 characters; the default is a valid one.
  address?: string;
  note?: string | null;
  // A phone shared with other bookings (TC-12-28); a unique one is made when it is left out.
  phone?: string;
};

// The "HH:MM" that lies `minutes` after `time`.
export function timeAfter(time: string, minutes: number): string {
  const total = Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5)) + minutes;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

// A booking of the test case written straight into the table, registered for cleanup (its name, and its phone for a card of the file).
export async function addBooking(env: Pick<EditEnv, 'testBookings' | 'us12'>, input: BookingInput): Promise<EditBooking> {
  const location = input.location ?? 'studio';
  const name = uniqueName('QA Uprava');
  const phone = input.phone ?? uniquePhone();
  const address = location === 'client_home' ? (input.address ?? 'QA Ulice 7, Praha') : null;
  const note = input.note ?? null;
  // Registered before the insert, so a row that got in is removed even when the insert reports an error.
  env.us12.track(name, phone);
  const id = await env.testBookings.insertOccupying({
    service: input.service,
    isoDay: input.isoDay,
    from: input.from,
    to: input.to,
    status: input.status ?? 'pending',
    location,
    address,
    customerName: name,
    customerPhone: phone,
    note,
  });
  return { id, name, phone, address, note };
}

// The days of a test case besides day D: open from 9:00 to 17:00 (the weekday of each is written, whatever the schedule was) and empty,
// with the days next to them. Called before the test writes its own bookings, so the check does not find them.
export async function prepareDays(env: Pick<EditEnv, 'db' | 'rules'>, days: CalendarDay[]): Promise<void> {
  for (const day of days) await env.rules.openWeekdayOf(day, DAY_HOURS.opensAt, DAY_HOURS.closesAt);
  await requireEmptyDays(
    env.db,
    days.map((day) => day.iso),
  );
}

// The first Saturday from the day after tomorrow (the day S of the test cases); the test closes it itself.
export function firstSaturdayFromDayAfterTomorrow(): CalendarDay {
  for (let ahead = 2; ahead < 9; ahead += 1) {
    const day = dayFromToday(ahead);
    if (weekdayIndexOf(day.iso) === 6) return day;
  }
  throw new Error('no Saturday within seven days from the day after tomorrow');
}

// The Saturday S of the test case is closed on purpose, so the result does not depend on the schedule that was there: Saturday is written
// closed (the times stay) and the days around it must be empty.
export async function closeSaturday(env: Pick<EditEnv, 'db' | 'rules'>, day: CalendarDay): Promise<void> {
  await env.rules.writeWeekday(6, { closed: true, opensAt: DAY_HOURS.opensAt, closesAt: DAY_HOURS.closesAt });
  await requireEmptyDays(env.db, [day.iso]);
}

// The columns of a booking the other readers of the batch do not carry.
export async function cancelledByOf(db: pg.Pool, bookingId: string): Promise<string | null> {
  const result = await db.query('select cancelled_by from bookings where id = $1', [bookingId]);
  if (result.rows.length !== 1) throw new Error(`booking ${bookingId} not found`);
  return result.rows[0].cancelled_by;
}

// One row of the table of services, as the tests of TC-12-40 compare it.
export type ServiceRow = { name: string; durationMinutes: number; priceCzk: number };

export async function serviceRowOf(db: pg.Pool, serviceId: string): Promise<ServiceRow> {
  const result = await db.query('select name, duration_minutes, price_czk from services where id = $1', [serviceId]);
  if (result.rows.length !== 1) throw new Error(`service ${serviceId} not found`);
  const row = result.rows[0];
  return { name: row.name, durationMinutes: row.duration_minutes, priceCzk: row.price_czk };
}

// The audit records of a booking that are edits, oldest first.
export async function updatesOf(us12: Us12Data, bookingId: string): Promise<Awaited<ReturnType<Us12Data['auditOf']>>> {
  return (await us12.auditOf(bookingId)).filter((entry) => entry.action === 'booking.updated');
}
