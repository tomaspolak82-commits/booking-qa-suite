// Preparation of the batch US-04-mezery-mezi-masazemi (docs/test-cases/US-04-mezery-mezi-masazemi.md, "Společné zásady dávky"):
// day D and D2, the rules of the test, the owner's phone and the days that work round the clock. A precondition that does not
// hold is BLOKOVÁNO, never a silent edit.
import type pg from 'pg';
import { OWNER_CONTACT_PHONE, VALID_ADDRESS } from '../data/booking-data';
import type { TestBookings } from './bookings';
import { foreignClient } from './clients';
import { isClockChangeDay } from './clock-days';
import type { TestContact } from './contact';
import { firstOpenDayFromDayAfterTomorrow, openDayAfter, type CalendarDay } from './dates';
import { requireEmptyDays } from './empty-days';
import type { PreparedService } from './services';
import type { RuleValues, TestSettings } from './settings';

// Day D is the first open day from the day after tomorrow, day D2 the next open day (the same schedule, as in US-02).
export function gapDays(): { dayD: CalendarDay; dayD2: CalendarDay } {
  const dayD = firstOpenDayFromDayAfterTomorrow();
  return { dayD, dayD2: openDayAfter(dayD) };
}

// The days hold nothing of anybody else, are open 09:00-17:00, and the rules are interval 30, cutoff 18, 90 days, the pause
// for the way 30 and the pause at home 0 unless the test says otherwise. The fixture testSettings puts the rules back.
export async function prepareGapDays(db: pg.Pool, settings: TestSettings, days: CalendarDay[], rules: Partial<RuleValues> = {}): Promise<void> {
  await requireEmptyDays(db, days.map((day) => day.iso));
  for (const day of days) await settings.requireOpeningHours(day.iso, '09:00', '17:00');
  await settings.useRules({ slotIntervalMinutes: 30, cutoffHour: 18, maxDaysAhead: 90, travelPauseMinutes: 30, homePauseMinutes: 0, ...rules });
}

// The phone the error message ends with is the owner's, a value of the test (the fixture testContact puts the original back).
export async function setOwnerPhone(contact: TestContact): Promise<string> {
  await contact.set(OWNER_CONTACT_PHONE);
  const phone = await contact.current();
  if (phone !== OWNER_CONTACT_PHONE) throw new Error(`BLOKOVÁNO: the owner's phone is ${phone}, not the value the test set`);
  return phone;
}

// A booking of somebody else as the neighbour of the new one (a precondition written straight into the table): its own client,
// a valid address when it is at the client's home, `pending` unless the test case says otherwise.
export async function writeNeighbour(
  bookings: TestBookings,
  service: PreparedService,
  input: { isoDay: string; from: string; to: string; location: 'studio' | 'client_home'; status?: 'pending' | 'confirmed' },
): Promise<{ id: string; customer: { name: string; phone: string } }> {
  const customer = foreignClient();
  const id = await bookings.insertOccupying({
    service,
    isoDay: input.isoDay,
    from: input.from,
    to: input.to,
    status: input.status ?? 'pending',
    location: input.location,
    address: input.location === 'client_home' ? VALID_ADDRESS : null,
    customerName: customer.name,
    customerPhone: customer.phone,
  });
  return { id, customer };
}

// The pauses as they are stored now (the cause of the offer is the stored value, TC-04-10).
export async function pausesInDatabase(db: pg.Pool): Promise<{ travelPauseMinutes: number; homePauseMinutes: number }> {
  const result = await db.query('select travel_pause_minutes, home_pause_minutes from booking_rules where id = 1');
  if (result.rows.length !== 1) throw new Error('BLOKOVÁNO: booking_rules has no row with id 1');
  return { travelPauseMinutes: result.rows[0].travel_pause_minutes, homePauseMinutes: result.rows[0].home_pause_minutes };
}

// `time` lies on the grid that starts at `opensAt` with this interval (otherwise the test case's premise does not hold).
export function requireOnGrid(opensAt: string, time: string, intervalMinutes: number): void {
  const minutesOf = (value: string): number => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
  if ((minutesOf(time) - minutesOf(opensAt)) % intervalMinutes !== 0) throw new Error(`BLOKOVÁNO: ${time} is not on the grid of ${intervalMinutes} minutes from ${opensAt}`);
}

// Two following days that work from 00:00 to 24:00 and are not a day of the clock change (TC-04-15, TC-04-16): the pause
// across midnight is the subject, not the change of the clock. The first day is the day after tomorrow, whatever its weekday.
export async function prepareRoundTheClockDays(
  db: pg.Pool,
  settings: TestSettings,
  first: CalendarDay,
  second: CalendarDay,
  rules: Partial<RuleValues> = {},
): Promise<void> {
  await requireEmptyDays(db, [first.iso, second.iso]);
  for (const day of [first, second]) {
    if (isClockChangeDay(day)) throw new Error(`BLOKOVÁNO: ${day.iso} is a day of the clock change, the test case needs days without it`);
  }
  const applied = { slotIntervalMinutes: 30, cutoffHour: 18, maxDaysAhead: 90, travelPauseMinutes: 30, homePauseMinutes: 0, ...rules };
  const opensAt = '00:00';
  await settings.useRules(applied);
  for (const day of [first, second]) await settings.setWeekday(day.iso, { closed: false, opensAt, closesAt: '24:00' });
  // 23:00 and 00:00 are starts of the grid that begins at the opening: checked against the values just applied (the
  // opening and the interval of the rules, which the caller may have overridden), not against literals
  requireOnGrid(opensAt, '23:00', applied.slotIntervalMinutes);
  requireOnGrid(opensAt, '00:00', applied.slotIntervalMinutes);
}
