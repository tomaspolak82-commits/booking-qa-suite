// Calendar days relative to today in Europe/Prague (the app counts days there, spec R-16).
const PRAGUE = 'Europe/Prague';

// An environment without the time zone data of Europe/Prague cannot compute the days of the suite: that is BLOKOVÁNO (the rule
// could not be computed, not an error of the app), not the RangeError that Intl throws for an unknown zone. Checked on first use.
let pragueZoneChecked = false;
function requirePragueZone(): void {
  if (pragueZoneChecked) return;
  if (!Intl.supportedValuesOf('timeZone').includes(PRAGUE)) {
    throw new Error(`BLOKOVÁNO: this Node.js has no time zone data for ${PRAGUE} (Intl.supportedValuesOf('timeZone') does not list it)`);
  }
  pragueZoneChecked = true;
}

// A formatter in the zone of Prague; the zone is required first.
function pragueFormat(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  requirePragueZone();
  return new Intl.DateTimeFormat('en-CA', { timeZone: PRAGUE, ...options });
}

const pragueDayText = (now: Date): string => pragueFormat({ year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);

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
  const today = new Date(`${pragueDayText(now)}T12:00:00Z`);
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

// The Prague calendar day `count` days from today (any weekday, open or closed). `now` is only for tests of this file.
export function dayFromToday(count: number, now: Date = new Date()): CalendarDay {
  const today = new Date(`${pragueDayText(now)}T12:00:00Z`);
  return toCalendarDay(new Date(today.getTime() + count * 24 * 60 * 60 * 1000));
}

// The day after tomorrow: tomorrow closes after the cutoff hour, so the batch US-02-pracovni-doba-a-soukromi works on this
// day ("day D"), whatever weekday it is; the test writes the working hours of that weekday itself.
export const dayAfterTomorrow = (now: Date = new Date()): CalendarDay => dayFromToday(2, now);

// The day `count` days after `day` (the same weekday for 7).
export function daysAfter(day: CalendarDay, count: number): CalendarDay {
  return toCalendarDay(new Date(new Date(`${day.iso}T12:00:00Z`).getTime() + count * 24 * 60 * 60 * 1000));
}

// The difference between Prague wall-clock time and UTC at this instant, in milliseconds (+1 h in winter, +2 h in summer).
function pragueOffsetMs(instantMs: number): number {
  const parts = Object.fromEntries(
    pragueFormat({
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
      .formatToParts(new Date(instantMs))
      .map((part) => [part.type, part.value]),
  );
  const wallClockAsUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second));
  return wallClockAsUtc - Math.floor(instantMs / 1000) * 1000;
}

// The instant at which a Prague wall clock shows `time` ("HH:MM") on `isoDay` ("YYYY-MM-DD"). For times that exist once
// (the batches do not use the nights of the clock change).
export function pragueInstant(isoDay: string, time: string): Date {
  const [year, month, day] = isoDay.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const wallClockAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  const firstGuess = wallClockAsUtc - pragueOffsetMs(wallClockAsUtc);
  return new Date(wallClockAsUtc - pragueOffsetMs(firstGuess));
}

// How the confirmation writes a day in the Term pair: "11. 12. 2026" (day and month without a leading zero,
// separated by ordinary or non-breaking spaces). Built from the day the test chose, not read from the app.
export function czechDatePattern(day: CalendarDay): RegExp {
  return new RegExp(`\\b${day.day}\\.\\s${day.month}\\.\\s${day.year}\\b`);
}
