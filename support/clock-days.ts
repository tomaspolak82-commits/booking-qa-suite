// Days and minutes of the batch US-03-lhuty-pro-rezervaci: the days of the clock change in Prague, weekdays counted from the
// day after tomorrow, and the guard that a minute set on the server clock was held while the test ran.
// Everything is computed from the rule (last Sunday of March and of October) and verified. Missing time zone data of
// Europe/Prague is BLOKOVÁNO (support/dates.ts); data present but a day or an offset that does not check out is a fault of this
// helper and the test fails with a plain error (test case batch US-04-mrizka-zacatku, "Den přechodu a kontrolní den"). Never a
// silent replacement.
import type pg from 'pg';
import { dayFromToday, daysAfter, pragueInstant, type CalendarDay } from './dates';
import { requireEmptyDays } from './empty-days';
import type { TestSettings } from './settings';

const DAY_MS = 24 * 60 * 60 * 1000;
// A minute set on the server clock is held while less than this passes in real time (test case batch, "Řízení času").
const MINUTE_LIMIT_MS = 50_000;

// 0 = Sunday ... 6 = Saturday.
export const weekdayOf = (day: CalendarDay): number => new Date(`${day.iso}T12:00:00Z`).getUTCDay();

// Prague offset from UTC at noon of a day, in hours (1 in winter, 2 in summer). Read from pragueInstant, so the suite has one
// place that knows the zone.
const offsetHoursAtNoon = (isoDay: string): number => 12 - pragueInstant(isoDay, '12:00').getUTCHours();

// The Sunday before is on another offset than the Monday after: the clock changed on that Sunday.
export function isClockChangeDay(day: CalendarDay): boolean {
  return weekdayOf(day) === 0 && offsetHoursAtNoon(daysAfter(day, -1).iso) !== offsetHoursAtNoon(daysAfter(day, 1).iso);
}

// The nearest future (after today) last Sunday of March ('spring', summer time starts) or October ('autumn', winter time
// starts), checked: it is a Sunday and the offset differs between the Saturday before and the Monday after, by one hour in the
// right direction. Otherwise a plain error (the helper computed it wrong), not BLOKOVÁNO.
export function nextClockChange(kind: 'spring' | 'autumn'): CalendarDay {
  const now = new Date();
  const today = dayFromToday(0, now);
  const month = kind === 'spring' ? 3 : 10;
  for (const year of [today.year, today.year + 1]) {
    // Last day of the month at noon UTC, then back to the Sunday.
    const last = new Date(Date.UTC(year, month, 0, 12));
    while (last.getUTCDay() !== 0) last.setUTCDate(last.getUTCDate() - 1);
    const delta = Math.round((last.getTime() - Date.parse(`${today.iso}T12:00:00Z`)) / DAY_MS);
    if (delta <= 0) continue;
    const day = dayFromToday(delta, now);
    const before = offsetHoursAtNoon(daysAfter(day, -1).iso);
    const after = offsetHoursAtNoon(daysAfter(day, 1).iso);
    const expectedAfter = kind === 'spring' ? before + 1 : before - 1;
    if (weekdayOf(day) !== 0 || after !== expectedAfter) {
      throw new Error(`The day of the clock change (${kind}) was computed wrong: ${day.iso} is weekday ${weekdayOf(day)}, offset ${before} h before and ${after} h after`);
    }
    return day;
  }
  throw new Error(`No day of the clock change (${kind}) found after ${today.iso}`);
}

// The week of the batch US-04-mrizka-zacatku (docs/test-cases/US-04-mrizka-zacatku.md, "Den přechodu a kontrolní den"): Y is the
// nearest future day of the clock change (nextClockChange), K the Sunday seven days before it (the same weekday, the same
// schedule row, no clock change), and the server clock is to be set to 12:00 Prague time ten days before Y, so Y and K are both
// in the offered days. Everything is verified: Y that does not check out is a plain error (fault of the helper); a control day K
// with a clock change of its own is BLOKOVÁNO (the test case says so); never a silent replacement.
export type ClockChangeWeek = { change: CalendarDay; control: CalendarDay; clockAt: Date };

export function clockChangeWeek(kind: 'spring' | 'autumn'): ClockChangeWeek {
  const change = nextClockChange(kind);
  if (!isClockChangeDay(change)) throw new Error(`${change.iso} is not a day of the clock change by the offsets of Prague`);
  const control = daysAfter(change, -7);
  if (weekdayOf(control) !== 0 || isClockChangeDay(control)) throw new Error(`BLOKOVÁNO: the control day ${control.iso} is not a Sunday without a clock change`);
  return { change, control, clockAt: pragueInstant(daysAfter(change, -10).iso, '12:00') };
}

// The first day from the day after tomorrow on with this weekday (0 = Sunday ... 6 = Saturday) that `isUsable` accepts.
export function firstWeekdayFromDayAfterTomorrow(weekday: number, isUsable: (day: CalendarDay) => boolean = () => true): CalendarDay {
  const now = new Date();
  for (let count = 2; count < 2 + 7 * 60; count += 1) {
    const day = dayFromToday(count, now);
    if (weekdayOf(day) === weekday && isUsable(day)) return day;
  }
  throw new Error(`BLOKOVÁNO: no usable day with the weekday ${weekday} found in the next 60 weeks`);
}

// The common preparation of the batch: the days the test books on hold nothing of anybody else, the rules are the defaults
// (cutoff 18:00, 90 days, grid 30 minutes) and the weekday of every given day is open 9:00-17:00, or closed with those hours
// kept. The original values are put back by the fixture testSettings, also when the test fails.
export async function prepareDays(db: pg.Pool, settings: TestSettings, days: { day: CalendarDay; closed?: boolean }[]): Promise<void> {
  await requireEmptyDays(db, days.map((entry) => entry.day.iso));
  await settings.useRules();
  for (const { day, closed } of days) await settings.setWeekday(day.iso, { closed: closed === true, opensAt: '09:00', closesAt: '17:00' });
}

// Notes the real time just before the test sets the server clock to the minute it is about to test. After the result is
// known, requireHeld() says whether that minute lasted: 50 s or more is BLOKOVÁNO (the minute could not be kept), not a failure.
export function startMinute(): { requireHeld: () => void } {
  const startedAt = Date.now();
  return {
    requireHeld: () => {
      const elapsed = Date.now() - startedAt;
      if (elapsed >= MINUTE_LIMIT_MS) throw new Error(`BLOKOVÁNO: the minute set on the server clock could not be kept (${elapsed} ms passed, limit ${MINUTE_LIMIT_MS} ms)`);
    },
  };
}
