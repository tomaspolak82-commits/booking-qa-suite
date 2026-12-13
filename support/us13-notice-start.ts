// The start of every test of the batch US-13 "upozornění na dotčené rezervace" (docs/test-cases/US-13-upozorneni-na-dotcene-rezervace.md,
// "Pro automatizaci", and the "Společné" of docs/test-cases/US-13-zapis-a-ucinek-blokace.md): the default rules, days D, D2 and D3 that are open
// 09:00 to 17:00 and empty, a service of 60 minutes, the owner logged in and the clock of the server on today 12:00 in Prague.
// The login comes first and the clock after it (the login is judged by the clock of the database, the pages by the clock of the server).
import type { Page } from '@playwright/test';
import type pg from 'pg';
import { STUDIO_HOURS } from '../data/us13';
import { NoticeForm } from '../pages/us13-notice-form';
import { type CalendarDay, dayFromToday, firstOpenDayFromDayAfterTomorrow, openDayAfter, pragueInstant } from './dates';
import { requireEmptyDays } from './empty-days';
import type { ServerClock } from './fixtures';
import type { TestOwner } from './owner';
import { signInOwner } from './overview-session';
import { uniquePhone } from './phones';
import { type PreparedService, type TestServices, uniqueName } from './services';
import { isoWeekdayOf, type SettingsGuard } from './us15-settings';

export type NoticeEnv = {
  page: Page;
  db: pg.Pool;
  ownerPassword: string;
  testOwner: TestOwner;
  serverClock: ServerClock;
  rules: SettingsGuard;
  testServices: TestServices;
};

export type NoticeStart = { d: CalendarDay; d2: CalendarDay; d3: CalendarDay; service: PreparedService; form: NoticeForm };

// `days` is how many of D, D2 and D3 the test uses; only those must be empty and open (a foreign row would be BLOKOVÁNO, nothing is deleted).
export async function startNotice(env: NoticeEnv, days: 1 | 2 | 3 = 1): Promise<NoticeStart> {
  await env.rules.useRules();
  const d = firstOpenDayFromDayAfterTomorrow();
  const d2 = openDayAfter(d);
  const d3 = openDayAfter(d2);
  const used = [d, d2, d3].slice(0, days);
  for (const day of used) {
    const hours = await env.rules.weekday(isoWeekdayOf(day));
    if (hours.closed || hours.opensAt !== `${STUDIO_HOURS.opensAt}:00` || hours.closesAt !== `${STUDIO_HOURS.closesAt}:00`) {
      throw new Error(`BLOKOVÁNO: the weekday of ${day.iso} is not open ${STUDIO_HOURS.opensAt} to ${STUDIO_HOURS.closesAt} (closed ${hours.closed}, ${hours.opensAt} to ${hours.closesAt})`);
    }
  }
  await requireEmptyDays(
    env.db,
    used.map((day) => day.iso),
  );
  const service = await env.testServices.create({ name: uniqueName('QA Blok sluzba'), description: 'Test.', durationMinutes: 60, priceCzk: 800, active: true });
  await signInOwner(env.page, env.ownerPassword, env.testOwner);
  await env.serverClock.set(pragueInstant(dayFromToday(0).iso, '12:00'));
  return { d, d2, d3, service, form: new NoticeForm(env.page) };
}

// The client of a booking the test writes: a unique name from ASCII (the answer of the action read from the browser garbles diacritics,
// docs/decisions.md) and a unique phone in the stored form "NNN NNN NNN".
export function newClient(): { name: string; phone: string } {
  return { name: uniqueName('QA Blok jmeno'), phone: uniquePhone() };
}
