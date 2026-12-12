// Fixtures of the batch US-14 on top of support/fixtures.ts (the same `test` and `expect`, with more fixtures):
// - managedServices: reads rows of services and bookings, removes the services the owner made through the form (after the test, also
//   when it fails);
// - ownerServices: the owner signed in, on the page of the management of services (the login is a precondition: US-08);
// - clientServices: the client's view, a second browser context without a login, so it never sees the owner's session.
import { OwnerServicesPage } from '../pages/owner-services-page';
import { ClientServicesPage } from '../pages/client-services-page';
import { expect, test as base } from './fixtures';
import { ManagedServices } from './managed-services';
import { newOwnerContext } from './owner-browsers';
import { signInOwner } from './overview-session';

export { expect };

export const test = base.extend<{ managedServices: ManagedServices; ownerServices: OwnerServicesPage; clientServices: ClientServicesPage }>({
  managedServices: async ({ db }, use) => {
    const managed = new ManagedServices(db);
    await use(managed);
    await managed.removeAll();
  },

  ownerServices: async ({ page, ownerPassword, testOwner }, use) => {
    await signInOwner(page, ownerPassword, testOwner);
    await use(new OwnerServicesPage(page));
  },

  clientServices: async ({ browser, baseURL, extraHTTPHeaders }, use) => {
    const address = extraHTTPHeaders?.['x-forwarded-for'];
    if (!address) throw new Error('the test has no client address (x-forwarded-for of fixtures.ts)');
    const context = await newOwnerContext(browser, baseURL, address);
    try {
      await use(new ClientServicesPage(await context.newPage()));
    } finally {
      await context.close();
    }
  },
});
