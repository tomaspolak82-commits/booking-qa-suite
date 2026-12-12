// Calendar arithmetic of the batch US-09 (overview of bookings): days are "YYYY-MM-DD" texts of Prague calendar days, weeks run
// from Monday to Sunday. Everything is computed from the calendar, never read from the overview, so the expected headings and
// terms the tests compare with do not come from the application (docs/test-cases/US-09-prehled-rezervaci.md, "Lokátory").
import { dayFromToday, daysAfter, type CalendarDay } from './dates';

// Index 0 is Sunday, like Date.getUTCDay().
const WEEKDAY_NAMES = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'];

export function calendarDayOf(isoDay: string): CalendarDay {
  const [year, month, day] = isoDay.split('-').map(Number);
  return { iso: isoDay, day, month, year };
}

export const addDays = (isoDay: string, count: number): string => daysAfter(calendarDayOf(isoDay), count).iso;

// 0 = Sunday ... 6 = Saturday.
export const weekdayIndexOf = (isoDay: string): number => new Date(`${isoDay}T12:00:00Z`).getUTCDay();

export const mondayOf = (isoDay: string): string => addDays(isoDay, -((weekdayIndexOf(isoDay) + 6) % 7));

// The seven days of the week that holds `isoDay`, Monday first.
export const weekOf = (isoDay: string): string[] => Array.from({ length: 7 }, (_, index) => addDays(mondayOf(isoDay), index));

// "pondělí 7. 12. 2026": the heading of a day, with ordinary spaces (the page may use non-breaking ones; the comparison
// normalises white space).
export function czechDayLabel(isoDay: string): string {
  const day = calendarDayOf(isoDay);
  return `${WEEKDAY_NAMES[weekdayIndexOf(isoDay)]} ${day.day}. ${day.month}. ${day.year}`;
}

// The same as a pattern for an accessible name: any white space between the parts.
export function czechDayPattern(isoDay: string): RegExp {
  const escaped = czechDayLabel(isoDay).replaceAll('.', '\\.').replaceAll(' ', '\\s+');
  return new RegExp(`^${escaped}$`);
}

// The term of a pending booking in the bar: "pondělí 7. 12. 2026 10:00" (what separates the date from the time is not fixed by
// the specification, so any non-digits are allowed there).
export function czechTermPattern(isoDay: string, time: string): RegExp {
  const day = calendarDayOf(isoDay);
  return new RegExp(`${WEEKDAY_NAMES[weekdayIndexOf(isoDay)]}\\s+${day.day}\\.\\s*${day.month}\\.\\s*${day.year}[^0-9]+${time}`);
}

export const squashSpaces = (text: string): string => text.replace(/\s+/g, ' ').trim();

// The nearest day from today on (today included) with this weekday (0 = Sunday ... 6 = Saturday), in Prague.
export function nearestWeekdayFromToday(weekday: number): string {
  for (let ahead = 0; ahead < 7; ahead += 1) {
    const day = dayFromToday(ahead);
    if (weekdayIndexOf(day.iso) === weekday) return day.iso;
  }
  throw new Error(`no day with the weekday ${weekday} within seven days`);
}
