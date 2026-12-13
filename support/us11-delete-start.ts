// The start of every test of the batch "Hromadné smazání zrušených rezervací ve dnech": the days of the test case are free of everything of
// anybody else, a service of 60 minutes, the owner logged in, the clock of the server on today 12:00 Prague time and the page opened
// (docs/test-cases/US-11-hromadne-zruseni.md, "Blok dnů a cizí data", "Čas", "Data"). The login comes first and the clock after it: the login is judged
// by the clock of the database, and the deletion does not use the clock at all (no `now` in app_src/src/modules/bookings/api.ts:813-851).
import type { Page, Request } from '@playwright/test';
import type pg from 'pg';
import { BLOCK_LENGTH_DAYS, BLOCK_START_DAYS, FIRST_DAY_OFFSET_IN_BLOCK } from '../data/us11-delete';
import { DeleteRangePage } from '../pages/us11-delete-page';
import { clientAddressOf } from './audit';
import { dayFromToday, pragueInstant } from './dates';
import type { ServerClock } from './fixtures';
import type { TestOwner } from './owner';
import { addDays, weekdayIndexOf } from './overview-days';
import { signInOwner } from './overview-session';
import { type PreparedService, type TestServices, uniqueName } from './services';
import { DeleteCopy } from './us11-delete-copies';
import type { DeleteData } from './us11-delete-data';

export type Env = {
  page: Page;
  db: pg.Pool;
  ownerPassword: string;
  testOwner: TestOwner;
  serverClock: ServerClock;
  testServices: TestServices;
  deleteData: DeleteData;
  extraHTTPHeaders: Record<string, string> | undefined;
};

export type Start = { deletePage: DeleteRangePage; service: PreparedService };

// X, the first day of the test case TC-11-nn: the block of 14 days starts at day 100 + 14·nn from today and X lies 3 days into it.
export const firstDayOf = (testCaseNumber: number): string => dayFromToday(BLOCK_START_DAYS + BLOCK_LENGTH_DAYS * testCaseNumber + FIRST_DAY_OFFSET_IN_BLOCK).iso;

// The first day from `fromAhead` days after today on that the rule accepts (an error when there is none in the next 800 days).
function firstDayWhere(fromAhead: number, accepts: (isoDay: string) => boolean): string {
  for (let ahead = fromAhead; ahead < fromAhead + 800; ahead += 1) {
    const isoDay = dayFromToday(ahead).iso;
    if (accepts(isoDay)) return isoDay;
  }
  throw new Error(`BLOKOVÁNO: v následujících 800 dnech od dne ${fromAhead} není den, který hledá test`);
}

const monthDayOf = (isoDay: string): { month: number; day: number } => {
  const [, month, day] = isoDay.split('-').map(Number);
  return { month, day };
};

// The last Sunday of March (the day of 23 hours) or of October (25 hours), the first one at least 100 days after today.
export const clockChangeDay = (month: 3 | 10): string =>
  firstDayWhere(100, (isoDay) => monthDayOf(isoDay).month === month && weekdayIndexOf(isoDay) === 0 && monthDayOf(isoDay).day + 7 > 31);

// 10 January (winter time) or 10 July (summer time), the first one at least 100 days after today.
export const plainDay = (month: 1 | 7): string => firstDayWhere(100, (isoDay) => monthDayOf(isoDay).month === month && monthDayOf(isoDay).day === 10);

// A day in the past: the test case says 10 to 20 days before today, so `daysBefore` is in that range.
export const dayInPast = (daysBefore: number): string => dayFromToday(-daysBefore).iso;

// The days a test works with must be empty of everything of anybody else: from `first` to `last` and one day on each side. Without `checks`
// it is the whole block of the test case (X-3 to X+10).
export async function requireFreeDays(env: Pick<Env, 'deleteData'>, first: string, last: string): Promise<void> {
  await env.deleteData.requireNoBookings(first, last);
}

export async function startDelete(env: Env, options: { x: string; checks?: { first: string; last: string }[] }): Promise<Start> {
  // All the ranges of the test (every round, every day it sends) are checked before the first write of the test.
  const checks = options.checks ?? [{ first: addDays(options.x, -2), last: addDays(options.x, 9) }];
  for (const check of checks) await requireFreeDays(env, check.first, check.last);
  const service = await env.testServices.create({ name: uniqueName('QA Hromadne sluzba'), description: 'Test.', durationMinutes: 60, priceCzk: 700, active: true });
  await signInOwner(env.page, env.ownerPassword, env.testOwner);
  await env.serverClock.set(pragueInstant(dayFromToday(0).iso, '12:00'));
  const deletePage = new DeleteRangePage(env.page);
  await deletePage.open();
  return { deletePage, service };
}

// The captured request of a sending of the form as a copy that the test can change and send from outside the browser.
export function copyOf(env: Pick<Env, 'extraHTTPHeaders'>, request: Request): Promise<DeleteCopy> {
  return DeleteCopy.of(request, clientAddressOf(env.extraHTTPHeaders));
}

export { addDays };
