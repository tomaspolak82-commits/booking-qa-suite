// The start of the tests of the batch US-16: an own service, a far day for bookings written straight into the table, and for the form
// "Zapsat rezervaci" (US-12 procedure: server clock on today 12:00 in Prague, empty days, default rules and schedule, the owner logged in).
import type pg from 'pg';
import type { Page } from '@playwright/test';
import { dayFromToday, firstOpenDayFromDayAfterTomorrow, pragueInstant } from './dates';
import { requireEmptyDays } from './empty-days';
import type { ServerClock } from './fixtures';
import type { TestOwner } from './owner';
import { signInOwner } from './overview-session';
import { uniqueName, type PreparedService, type TestServices } from './services';
import type { TestSettings } from './settings';

// A day far ahead (no booking of other tests there), different for every test of the batch: a pending or confirmed booking cannot overlap
// another one in the table (exclusion constraint), and the bar of the owner shows pending bookings of every day.
export const farDay = (testNumber: number): string => dayFromToday(700 + testNumber).iso;

export async function createService(testServices: TestServices): Promise<PreparedService> {
  return testServices.create({ name: uniqueName('QA Prirazeni sluzba'), description: 'Test.', durationMinutes: 60, priceCzk: 700, active: true });
}

export type ManualStart = { service: PreparedService; day: string };

export async function startManual(fixtures: {
  page: Page;
  db: pg.Pool;
  ownerPassword: string;
  testOwner: TestOwner;
  serverClock: ServerClock;
  testServices: TestServices;
  testSettings: TestSettings;
}): Promise<ManualStart> {
  const day = firstOpenDayFromDayAfterTomorrow().iso;
  await requireEmptyDays(fixtures.db, [day]);
  await fixtures.testSettings.useRules();
  await fixtures.testSettings.requireOpeningHours(day, '09:00', '17:00');
  const service = await createService(fixtures.testServices);
  await signInOwner(fixtures.page, fixtures.ownerPassword, fixtures.testOwner);
  await fixtures.serverClock.set(pragueInstant(dayFromToday(0).iso, '12:00'));
  return { service, day };
}
