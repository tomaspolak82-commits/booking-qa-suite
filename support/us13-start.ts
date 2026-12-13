// The start of the tests of the batch US-13-zapis-a-ucinek-blokace (docs/test-cases/US-13-zapis-a-ucinek-blokace.md, "Společné"): days
// that hold nothing of anybody else, the rules and the hours the test case expects, service A (60 minutes), the owner logged in and the clock
// of the server on today 12:00 Prague time (or another minute when the test case says so). The login comes first and the clock after it, as in
// the other batches of the owner. A precondition that does not hold is BLOKOVÁNO, never a silent edit or a cleanup of foreign data.
import type { Page } from '@playwright/test';
import type pg from 'pg';
import { ROUND_THE_CLOCK, TEST_SERVICE } from '../data/booking-data';
import { STUDIO_HOURS } from '../data/us13';
import { clockChangeWeek, type ClockChangeWeek } from './clock-days';
import type { TestContact } from './contact';
import { type CalendarDay, dayFromToday, daysAfter, firstOpenDayFromDayAfterTomorrow, openDayAfter, pragueInstant } from './dates';
import { requireEmptyDays } from './empty-days';
import type { ServerClock } from './fixtures';
import { setOwnerPhone } from './gaps';
import type { TestOwner } from './owner';
import { signInOwner } from './overview-session';
import { type PreparedService, type TestServices, uniqueName } from './services';
import type { TestSettings } from './settings';

export type Env = {
  page: Page;
  db: pg.Pool;
  ownerPassword: string;
  testOwner: TestOwner;
  serverClock: ServerClock;
  testSettings: TestSettings;
  testServices: TestServices;
  testContact: TestContact;
};

// What the start of an owner's test needs, without the settings and the service (tests that only write blocks on days of their own).
export type OwnerEnv = Pick<Env, 'page' | 'db' | 'ownerPassword' | 'testOwner' | 'serverClock' | 'testContact'>;

// The login of the owner, then the clock of the server on today 12:00 Prague time (today = the Prague day when the test starts).
async function signInAndSetClock(env: OwnerEnv, clockAt: Date = pragueInstant(dayFromToday(0).iso, '12:00')): Promise<void> {
  await signInOwner(env.page, env.ownerPassword, env.testOwner);
  await env.serverClock.set(clockAt);
}

export type OwnerStart = { ownerPhone: string };

// Only the owner, for a test that writes blocks on days it chooses itself: the owner's phone (the client's errors end with it) and the clock.
export async function startOwner(env: OwnerEnv, clockAt?: Date): Promise<OwnerStart> {
  const ownerPhone = await setOwnerPhone(env.testContact);
  await signInAndSetClock(env, clockAt);
  return { ownerPhone };
}

export type DayStart = { day: CalendarDay; day2: CalendarDay; service: PreparedService; ownerPhone: string };

// Day D (the first open day from the day after tomorrow), D2 (the next open day), open 09:00-17:00, nothing on them, default rules,
// service A of 60 minutes, the owner and the clock.
export async function startDay(env: Env, rules: { travelPauseMinutes?: number } = {}): Promise<DayStart> {
  const day = firstOpenDayFromDayAfterTomorrow();
  const day2 = openDayAfter(day);
  await env.testSettings.useRules(rules);
  for (const open of [day, day2]) await env.testSettings.requireOpeningHours(open.iso, STUDIO_HOURS.opensAt, STUDIO_HOURS.closesAt);
  await requireEmptyDays(env.db, [day.iso, day2.iso]);
  const service = await env.testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
  const { ownerPhone } = await startOwner(env);
  return { day, day2, service, ownerPhone };
}

// Days with nothing of anybody else, for a test that writes blocks into the past and the present too (TC-13-17).
export async function startDays(env: OwnerEnv, days: CalendarDay[]): Promise<OwnerStart> {
  await requireEmptyDays(env.db, days.map((day) => day.iso));
  return startOwner(env);
}

export type ClockChangeStart = { week: ClockChangeWeek; next: CalendarDay; service: PreparedService; ownerPhone: string };

// The nearest day of the clock change Y (spring or autumn) and the day after it, both open round the clock, nothing on them; the server clock
// is on Y minus ten days at 12:00 so both days are offered (TC-13-07, TC-13-08).
export async function startClockChange(env: Env, kind: 'spring' | 'autumn'): Promise<ClockChangeStart> {
  const week = clockChangeWeek(kind);
  const next = daysAfter(week.change, 1);
  await requireEmptyDays(env.db, [week.change.iso, next.iso]);
  await env.testSettings.useRules();
  for (const open of [week.change, next]) await env.testSettings.setWeekday(open.iso, { closed: false, ...ROUND_THE_CLOCK });
  const service = await env.testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
  const ownerPhone = await setOwnerPhone(env.testContact);
  await signInAndSetClock(env, week.clockAt);
  return { week, next, service, ownerPhone };
}

// The nearest day of the clock change Y with nothing of anybody else on it, for the tests that only write blocks there (TC-13-19, TC-13-20):
// the server clock stays on today 12:00 (the application does not check the date of a block, AK14).
export async function startClockChangeDay(env: OwnerEnv, kind: 'spring' | 'autumn'): Promise<{ week: ClockChangeWeek } & OwnerStart> {
  const week = clockChangeWeek(kind);
  await requireEmptyDays(env.db, [week.change.iso]);
  const { ownerPhone } = await startOwner(env);
  return { week, ownerPhone };
}
