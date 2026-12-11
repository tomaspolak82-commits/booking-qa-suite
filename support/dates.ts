// Calendar days relative to today in Europe/Prague (the app counts days there, spec R-16).
const pragueDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit' });

export type CalendarDay = { iso: string; day: number; month: number; year: number };

const toCalendarDay = (date: Date): CalendarDay => ({
  iso: date.toISOString().slice(0, 10),
  day: date.getUTCDate(),
  month: date.getUTCMonth() + 1,
  year: date.getUTCFullYear(),
});

// The first open day from the day after tomorrow on. The default schedule is Monday to Friday
// (app_src/migrations/0004_settings.sql), the lead time is 18 hours and 90 days are offered, so this day is always bookable.
export function firstOpenDayFromDayAfterTomorrow(now: Date = new Date()): CalendarDay {
  const today = new Date(`${pragueDay.format(now)}T12:00:00Z`);
  const candidate = new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000);
  while (candidate.getUTCDay() === 0 || candidate.getUTCDay() === 6) candidate.setUTCDate(candidate.getUTCDate() + 1);
  return toCalendarDay(candidate);
}

// The next open day (Monday to Friday) after `day`: "day D2" of the batch US-02-nabidka-a-obsazenost.
export function openDayAfter(day: CalendarDay): CalendarDay {
  const candidate = new Date(`${day.iso}T12:00:00Z`);
  do {
    candidate.setUTCDate(candidate.getUTCDate() + 1);
  } while (candidate.getUTCDay() === 0 || candidate.getUTCDay() === 6);
  return toCalendarDay(candidate);
}

// How the confirmation writes a day in the Term pair: "11. 12. 2026" (day and month without a leading zero,
// separated by ordinary or non-breaking spaces). Built from the day the test chose, not read from the app.
export function czechDatePattern(day: CalendarDay): RegExp {
  return new RegExp(`\\b${day.day}\\.\\s${day.month}\\.\\s${day.year}\\b`);
}
