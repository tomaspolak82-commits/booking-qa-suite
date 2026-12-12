// The start of almost every test of the batch US-09: a free stretch of calendar, a service of the test, the owner logged in and the
// server's clock on D0 at 12:00 Prague time (docs/test-cases/US-09-prehled-rezervaci.md, "Čas" and "Cizí data").
// The login comes first and the clock after it: the login is judged by the clock of the database, the overview by the clock of the
// server (docs, "Čas"), and a login made with a clock moved by months would only add a question that is not the subject of a test.
import type { Page } from '@playwright/test';
import { OwnerLoginPage } from '../pages/owner-login-page';
import { OwnerOverviewPage } from '../pages/owner-overview-page';
import { pragueInstant } from './dates';
import type { ServerClock } from './fixtures';
import type { TestOwner } from './owner';
import { findBaseMonday } from './overview-data';
import { addDays } from './overview-days';
import { uniqueName, type PreparedService, type TestServices } from './services';
import type pg from 'pg';

export type OverviewStart = {
  overview: OwnerOverviewPage;
  service: PreparedService;
  // VD, the Monday the free stretch is built around.
  base: string;
  // D0 of the test: VD, or a later day when the test case says so.
  d0: string;
};

export async function startOverview(
  fixtures: { page: Page; db: pg.Pool; ownerPassword: string; testOwner: TestOwner; serverClock: ServerClock; testServices: TestServices },
  options: { d0Offset?: number } = {},
): Promise<OverviewStart> {
  const base = await findBaseMonday(fixtures.db);
  const d0 = addDays(base, options.d0Offset ?? 0);
  const service = await fixtures.testServices.create({ name: uniqueName('QA Prehled sluzba'), description: 'Test.', durationMinutes: 60, priceCzk: 700, active: true });
  await signInOwner(fixtures.page, fixtures.ownerPassword, fixtures.testOwner);
  await fixtures.serverClock.set(pragueInstant(d0, '12:00'));
  return { overview: new OwnerOverviewPage(fixtures.page), service, base, d0 };
}

// The login of the owner with the right password (preparation, not the subject of the batch: US-08).
export async function signInOwner(page: Page, ownerPassword: string, testOwner: TestOwner): Promise<void> {
  const login = new OwnerLoginPage(page);
  await login.open();
  await login.signIn(ownerPassword, testOwner);
}
