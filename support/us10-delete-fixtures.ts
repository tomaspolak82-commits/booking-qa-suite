// Fixtures of the batch US-10 "Smazání rezervace" on top of support/bot-check-fixtures.ts (the same `test` and `expect`, with more fixtures):
// - deleteData: the database side of the batch and the cleanup of the audit records and cards of the test (support/us10-delete-data.ts);
// - entityFailure: a rule that makes the audit write of one action about one booking fail (TC-10-25);
// - clientPage: a page of the client in a browser of its own, with an address of its own ("Klient je v druhém okně prohlížeče");
// - otherOwnerPage: a page in a second browser that has the address of the test, for the batch where the owner works in another
//   window than the client (TC-10-30, TC-10-31, TC-10-34); the test signs in itself.
// Every fixture is torn down before the ones it depends on, also when the test fails.
import type { Page } from '@playwright/test';
import { expect, test as base } from './bot-check-fixtures';
import { newOwnerContext } from './owner-browsers';
import { newClientContext, secondClientAddress } from './second-client';
import { EntityAuditFailure } from './tk06-audit';
import { DeleteData } from './us10-delete-data';

export { expect };

type Us10DeleteFixtures = {
  deleteData: DeleteData;
  entityFailure: EntityAuditFailure;
  clientPage: Page;
  otherOwnerPage: Page;
};

export const test = base.extend<Us10DeleteFixtures>({
  // Depends on the bookings, so it is torn down before them: the cards and the audit records go first.
  deleteData: async ({ db, testBookings }, use) => {
    void testBookings;
    const data = new DeleteData(db);
    await use(data);
    await data.removeAll();
  },

  entityFailure: async ({ db }, use) => {
    const failure = new EntityAuditFailure(db);
    await use(failure);
    await failure.disarm();
  },

  clientPage: async ({ browser }, use) => {
    const context = await newClientContext(browser, secondClientAddress());
    await use(await context.newPage());
    await context.close();
  },

  otherOwnerPage: async ({ browser, baseURL, testOwner }, use) => {
    const context = await newOwnerContext(browser, baseURL, testOwner.address);
    await use(await context.newPage());
    await context.close();
  },
});
