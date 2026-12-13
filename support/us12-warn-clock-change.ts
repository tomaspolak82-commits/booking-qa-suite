// The start of the tests of the nights of the clock change (TC-12-57, TC-12-58, TC-12-62): the day of the change is open the whole day, so the
// time that does not exist (or exists twice) is the only obstacle; the server clock shows 12:00 two days before it.
// Everything is computed from the rule (support/clock-days.ts) and read back: a schedule that does not hold is BLOKOVÁNO.
import { daysAfter, openDayAfter, pragueInstant, type CalendarDay } from './dates';
import { requireEmptyDays } from './empty-days';
import { nextClockChange } from './clock-days';
import { isoWeekdayOf } from './us15-settings';
import { type Env, type Start, startOwnerDay } from './us12-start';

export type ClockChangeStart = {
  // The Sunday of the change (day M in spring, day O in autumn).
  change: CalendarDay;
  // The first open day after it (day D): the booking R of the tests is there.
  next: CalendarDay;
  start: Start;
};

export async function startOnClockChange(env: Env, kind: 'spring' | 'autumn'): Promise<ClockChangeStart> {
  const change = nextClockChange(kind);
  // Counted from the weekdays, while the Sunday is still closed: the day after the change is the Monday, not the day of the change itself.
  const next = openDayAfter(change);
  const start = await startOwnerDay(env, { realClock: true, day: next });
  await env.rules.openWeekdayOf(change, '00:00', '24:00');
  await requireEmptyDays(env.db, [change.iso, next.iso]);
  const row = await env.rules.weekday(isoWeekdayOf(change));
  if (row.closed || row.opensAt !== '00:00:00' || row.closesAt !== '24:00:00') {
    throw new Error(`BLOKOVÁNO: the day of the clock change ${change.iso} is not open 0:00 to 24:00 (schedule: closed=${row.closed}, ${row.opensAt} to ${row.closesAt})`);
  }
  await env.serverClock.set(pragueInstant(daysAfter(change, -2).iso, '12:00'));
  return { change, next, start };
}

// An instant given as UTC time of a day, in milliseconds: the evidence of the test cases ("00:00Z", "01:00Z", "02:00Z"), written without
// the help of the application or of the zone computation of the suite.
export const utcMs = (isoDay: string, time: string): number => Date.parse(`${isoDay}T${time}:00Z`);
