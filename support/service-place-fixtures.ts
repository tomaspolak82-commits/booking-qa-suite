// Fixtures of the batch US-01 on top of support/fixtures.ts (the same `test` and `expect`, with one more fixture):
// - serviceSwitch: switches off all active services for TC-01-14 and switches them on again afterwards, also when the test fails.
//   It depends on testServices, so it is torn down first: the services come back before the test's own services are removed.
import { expect, test as base } from './fixtures';
import { ServiceSwitch } from './service-switch';

export { expect };

export const test = base.extend<{ serviceSwitch: ServiceSwitch }>({
  serviceSwitch: async ({ db, testServices }, use) => {
    void testServices;
    const serviceSwitch = new ServiceSwitch(db);
    await use(serviceSwitch);
    await serviceSwitch.restore();
  },
});
