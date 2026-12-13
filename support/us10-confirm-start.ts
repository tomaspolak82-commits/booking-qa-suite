// The start of the tests of the batch US-10 (confirming and cancelling): day D (the first open day from the day after tomorrow, empty,
// open 9:00 to 17:00 under the default rules), an own service "A" of 60 minutes, the owner logged in and the server's clock on
// today 12:00 in Prague (docs/test-cases/US-10-potvrzeni-a-zruseni.md, "Společné": "Data", "Čas").
// The login comes first and the clock after it: the login is judged by the clock of the database, the pages by the clock of the server.
import type pg from 'pg';
import type { Page } from '@playwright/test';
import { dayFromToday, firstOpenDayFromDayAfterTomorrow, pragueInstant } from './dates';
import { requireEmptyDays } from './empty-days';
import type { ServerClock } from './fixtures';
import type { TestOwner } from './owner';
import { signInOwner } from './overview-session';
import { uniqueName, type PreparedService, type TestServices } from './services';
import type { TestSettings } from './settings';

export type Us10Start = { service: PreparedService; day: string };

export type Us10StartFixtures = {
  page: Page;
  db: pg.Pool;
  ownerPassword: string;
  testOwner: TestOwner;
  serverClock: ServerClock;
  testServices: TestServices;
  testSettings: TestSettings;
};

export async function startUs10(fixtures: Us10StartFixtures): Promise<Us10Start> {
  const day = firstOpenDayFromDayAfterTomorrow().iso;
  // Foreign bookings or blocks on the day would change the offer and could overlap the test's own bookings: BLOKOVÁNO, nothing is tidied.
  await requireEmptyDays(fixtures.db, [day]);
  await fixtures.testSettings.useRules();
  await fixtures.testSettings.requireOpeningHours(day, '09:00', '17:00');
  const service = await fixtures.testServices.create({
    name: uniqueName('QA Potvrzeni sluzba'),
    description: 'Test.',
    durationMinutes: 60,
    priceCzk: 700,
    active: true,
  });
  await signInOwner(fixtures.page, fixtures.ownerPassword, fixtures.testOwner);
  await fixtures.serverClock.set(pragueInstant(dayFromToday(0).iso, '12:00'));
  return { service, day };
}
