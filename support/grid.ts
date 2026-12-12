// Preparation of the batch US-04-mrizka-zacatku (docs/test-cases/US-04-mrizka-zacatku.md, "Společné zásady dávky"): the days D and
// D2 of the first three criteria, and the week of the clock change of the last two. A precondition that does not hold is
// BLOKOVÁNO, never a silent edit.
import type pg from 'pg';
import { clockChangeWeek, type ClockChangeWeek } from './clock-days';
import { dayFromToday, firstOpenDayFromDayAfterTomorrow, openDayAfter, pragueInstant, type CalendarDay } from './dates';
import { requireEmptyDays } from './empty-days';
import type { TestSettings } from './settings';

// "Today" is the Prague day at the start of the test; the server clock is then set to 12:00 of that day (the test does it
// with the fixture serverClock), so the result does not depend on midnight. D is the first open day from the day after tomorrow,
// D2 the next open day.
export function gridDays(): { today: CalendarDay; noon: Date; dayD: CalendarDay; dayD2: CalendarDay } {
  const today = dayFromToday(0);
  const noon = pragueInstant(today.iso, '12:00');
  const dayD = firstOpenDayFromDayAfterTomorrow(noon);
  return { today, noon, dayD, dayD2: openDayAfter(dayD) };
}

// The week of a clock change: the days Y and K hold nothing of anybody else, the rules are interval 30, cutoff 18, 90 days,
// pauses as the defaults, and the Sunday (the weekday of both days) is open from `opensAt` to `closesAt`. The fixture
// testSettings puts the original rules and the Sunday back, also when the test fails.
export async function prepareClockChangeWeek(
  db: pg.Pool,
  settings: TestSettings,
  kind: 'spring' | 'autumn',
  hours: { opensAt: string; closesAt: string },
): Promise<ClockChangeWeek> {
  const week = clockChangeWeek(kind);
  await requireEmptyDays(db, [week.change.iso, week.control.iso]);
  await settings.useRules({ slotIntervalMinutes: 30, cutoffHour: 18, maxDaysAhead: 90, travelPauseMinutes: 30, homePauseMinutes: 0 });
  await settings.setWeekday(week.change.iso, { closed: false, opensAt: hours.opensAt, closesAt: hours.closesAt });
  return week;
}
