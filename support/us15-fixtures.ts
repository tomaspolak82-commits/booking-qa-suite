// Fixtures of the batch US-15 on top of support/fixtures.ts (the same `test` and `expect`, with two more fixtures):
// - settingsGuard: the schedule, the rules and the contact phone as they were when the test started, put back afterwards,
//   also when the test fails (support/us15-settings.ts); the test writes its preconditions through it;
// - clientPage: the client's browser, a second context without the owner's login and with an address of its own, closed afterwards.
// The owner logs in on the page of the test (support/overview-session.ts, signInOwner).
import type { Page } from '@playwright/test';
import { OwnerSettingsPage } from '../pages/owner-settings-page';
import { expect, test as base } from './fixtures';
import { newOwnerContext } from './owner-browsers';
import { signInOwner } from './overview-session';
import { secondClientAddress } from './second-client';
import { SettingsGuard } from './us15-settings';
import type { TestOwner } from './owner';

export { expect };

type Us15Fixtures = {
  settingsGuard: SettingsGuard;
  clientPage: Page;
};

export const test = base.extend<Us15Fixtures>({
  settingsGuard: async ({ db }, use) => {
    const guard = await SettingsGuard.remember(db);
    await use(guard);
    await guard.restore();
  },

  clientPage: async ({ browser, baseURL }, use) => {
    const context = await newOwnerContext(browser, baseURL, secondClientAddress());
    const page = await context.newPage();
    await use(page);
    await context.close();
  },
});

// The owner logs in on the page of the test and opens the settings. Preparation, not the subject of the batch (US-08).
export async function openSettingsAsOwner(page: Page, ownerPassword: string, testOwner: TestOwner): Promise<OwnerSettingsPage> {
  await signInOwner(page, ownerPassword, testOwner);
  const settings = new OwnerSettingsPage(page);
  await settings.open();
  return settings;
}
