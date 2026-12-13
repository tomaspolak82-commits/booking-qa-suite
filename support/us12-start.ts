// The start of the tests of the batches US-12: an open day without anything of anybody else, the rules and the hours the test case expects,
// a service of 60 minutes (service A), the owner logged in and the clock of the server at 12:00 of today in Prague
// (docs/test-cases/US-12-rucni-zapis-nove-rezervace.md, "Data" and "Čas"). The login comes first and the clock after it, as in US-09.
import type { Page } from '@playwright/test';
import type pg from 'pg';
import { DAY_HOURS } from '../data/us12';
import { Us12ManualForm } from '../pages/us12-manual-form';
import { type CalendarDay, dayFromToday, firstOpenDayFromDayAfterTomorrow, pragueInstant } from './dates';
import { requireEmptyDays } from './empty-days';
import type { ServerClock } from './fixtures';
import type { TestOwner } from './owner';
import { signInOwner } from './overview-session';
import { uniquePhone } from './phones';
import { type PreparedService, type TestServices, uniqueName } from './services';
import type { RulesRow, SettingsGuard } from './us15-settings';
import type { Us12Data } from './us12-data';

export type Env = {
  page: Page;
  db: pg.Pool;
  ownerPassword: string;
  testOwner: TestOwner;
  serverClock: ServerClock;
  rules: SettingsGuard;
  testServices: TestServices;
  us12: Us12Data;
};

export type Start = { day: CalendarDay; service: PreparedService; form: Us12ManualForm };

// Service A of the test cases: 60 minutes, 800 CZK.
export const SERVICE_A = { description: 'Test.', durationMinutes: 60, priceCzk: 800, active: true } as const;
// Service B of the test cases: 90 minutes, 1 200 CZK.
export const SERVICE_B = { description: 'Test.', durationMinutes: 90, priceCzk: 1200, active: true } as const;

export type StartOptions = {
  rules?: Partial<RulesRow>;
  hours?: { opensAt: string; closesAt: string };
  // The server keeps the real clock (a test whose subject compares with the clock of the server, TC-12-17).
  realClock?: boolean;
  // Another day than the first open day from the day after tomorrow.
  day?: CalendarDay;
};

export async function startOwnerDay(env: Env, options: StartOptions = {}): Promise<Start> {
  await env.rules.useRules(options.rules);
  const day = options.day ?? firstOpenDayFromDayAfterTomorrow();
  const hours = options.hours ?? DAY_HOURS;
  await env.rules.openWeekdayOf(day, hours.opensAt, hours.closesAt);
  await requireEmptyDays(env.db, [day.iso]);
  const service = await env.testServices.create({ name: uniqueName('QA Zapis sluzba A'), ...SERVICE_A });
  await signInOwner(env.page, env.ownerPassword, env.testOwner);
  if (!options.realClock) await env.serverClock.set(pragueInstant(dayFromToday(0).iso, '12:00'));
  return { day, service, form: new Us12ManualForm(env.page) };
}

// Another service of the test, e.g. service B.
export async function createService(env: Pick<Env, 'testServices'>, label: string, values: typeof SERVICE_A | typeof SERVICE_B): Promise<PreparedService> {
  return env.testServices.create({ name: uniqueName(label), ...values });
}

export type Written = { name: string; phone: string };

// A client of the booking the owner writes: a unique name and a unique phone in the stored form (a second card with the same name or phone
// would make the form offer cards, which is the subject of US-16). Registered for cleanup before the form is sent.
export function newWritten(us12: Us12Data): Written {
  const written = { name: uniqueName('QA Zapis'), phone: uniquePhone() };
  us12.track(written.name, written.phone);
  return written;
}

// "+420" and nine digits without spaces: the same phone written another way.
export const withCountryCode = (storedPhone: string): string => `+420${storedPhone.replaceAll(' ', '')}`;

// The path of the detail of a saved booking, as the reply of the action carries it.
export const detailPath = (bookingId: string): string => `/sprava/rezervace/${bookingId}`;
