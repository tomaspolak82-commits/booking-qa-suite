// Days and instants of the batch US-11 "hromadné zrušení": the block of days of a test case, shifts of an ISO day, a Prague wall-clock term
// and an instant given in UTC (the nights of the clock change, docs/test-cases/US-11-hromadne-zruseni.md, "Blok dnů" and TC-11-06).
import { BLOCK_LENGTH_DAYS, BLOCK_START_DAYS, FIRST_DAY_INDEX, ROUND_STEP_DAYS } from '../data/us11-cancel';
import { dayFromToday, pragueInstant } from './dates';

// "YYYY-MM-DD" moved by `count` days (calendar arithmetic in UTC, so no clock change moves it).
export function shiftDay(isoDay: string, count: number): string {
  return new Date(new Date(`${isoDay}T12:00:00Z`).getTime() + count * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

// The day X of test case `nn` (its block starts 100 + 14 * nn days from today, X is the fourth day) moved by `offset` days. A later
// round of the test case passes `round` (1 for the first): it starts 4 days after the previous one.
export function blockDay(nn: number, offset: number, round = 1): string {
  return dayFromToday(BLOCK_START_DAYS + BLOCK_LENGTH_DAYS * nn + FIRST_DAY_INDEX + ROUND_STEP_DAYS * (round - 1) + offset).iso;
}

export type Term = { startsAt: Date; endsAt: Date };

// A term on Prague wall-clock times: `from` and `to` are "HH:MM" of `isoDay`; "24:00" is midnight at the end of the day.
export function pragueTerm(isoDay: string, from: string, to: string): Term {
  const end = to === '24:00' ? pragueInstant(shiftDay(isoDay, 1), '00:00') : pragueInstant(isoDay, to);
  return { startsAt: pragueInstant(isoDay, from), endsAt: end };
}

// A term that ends on another day than it starts (23:30 to 00:30 and so on).
export function pragueTermAcross(startDay: string, from: string, endDay: string, to: string): Term {
  return { startsAt: pragueInstant(startDay, from), endsAt: pragueInstant(endDay, to) };
}

// A term of one hour that starts at `time` (UTC, "HH:MM") of `isoDay` (UTC day): used where the Prague wall clock cannot say which one.
export function utcHour(isoDay: string, time: string): Term {
  const startsAt = new Date(`${isoDay}T${time}:00Z`);
  return { startsAt, endsAt: new Date(startsAt.getTime() + 60 * 60 * 1000) };
}

// The last Sunday of a month (monthIndex 2 = March, 9 = October) of a year, "YYYY-MM-DD".
function lastSunday(year: number, monthIndex: number): string {
  const last = new Date(Date.UTC(year, monthIndex + 1, 0));
  last.setUTCDate(last.getUTCDate() - last.getUTCDay());
  return last.toISOString().slice(0, 10);
}

// The first last Sunday of March (2) or October (9), the day the clock changes in Prague, that lies at least 100 days after today.
export function clockChangeDay(monthIndex: 2 | 9): string {
  const notBefore = dayFromToday(BLOCK_START_DAYS).iso;
  const firstYear = Number(notBefore.slice(0, 4));
  for (let year = firstYear; year <= firstYear + 2; year += 1) {
    const day = lastSunday(year, monthIndex);
    if (day >= notBefore) return day;
  }
  throw new Error(`no change of the clock found for month ${monthIndex + 1} in the years ${firstYear} to ${firstYear + 2}`);
}
