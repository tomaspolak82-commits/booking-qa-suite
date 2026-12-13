// Fixtures of the batch US-13-zapis-a-ucinek-blokace on top of support/fixtures.ts (the same `test` and `expect`, with two more):
// - us13: the blocks the owner's form writes for the test (support/us13-blocks.ts); every block that was not there at the start of the test
//   is removed afterwards, also when the test fails;
// - clientPage: the client, a second browser context without the owner's login and with the address of this test in x-forwarded-for
//   (docs/test-cases/US-13-zapis-a-ucinek-blokace.md, "Společné", "Majitelka"); the context is closed after the test.
import type { Page } from '@playwright/test';
import { clientAddressOf } from './audit';
import { expect, test as base } from './fixtures';
import { newOwnerContext } from './owner-browsers';
import { Us13Blocks } from './us13-blocks';

export { expect };

export const test = base.extend<{ us13: Us13Blocks; clientPage: Page }>({
  us13: async ({ db }, use) => {
    const blocks = await Us13Blocks.begin(db);
    await use(blocks);
    await blocks.removeAdded();
  },

  clientPage: async ({ browser, baseURL, extraHTTPHeaders }, use) => {
    const context = await newOwnerContext(browser, baseURL, clientAddressOf(extraHTTPHeaders));
    await use(await context.newPage());
    await context.close();
  },
});
