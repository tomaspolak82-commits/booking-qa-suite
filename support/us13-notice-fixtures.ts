// Fixtures of the batch US-13 "upozornění na dotčené rezervace" on top of support/fixtures.ts (the same `test` and `expect`, with two more):
// - notice: the bookings the test writes and the blocks the owner's form wrote, removed by id after the test, also when it fails;
// - rules: the booking rules and the schedule as a precondition (support/us15-settings.ts); the first state is put back afterwards.
// Both depend on the services of the test, so they are torn down first: the bookings go before the services they belong to.
import { expect, test as base } from './fixtures';
import { NoticeData } from './us13-notice-data';
import { SettingsGuard } from './us15-settings';

export { expect };

export const test = base.extend<{ notice: NoticeData; rules: SettingsGuard }>({
  notice: async ({ db, testServices }, use) => {
    void testServices;
    const data = new NoticeData(db);
    await data.rememberStart();
    await use(data);
    await data.removeAll();
  },

  // The first state of the rules and the schedule is read before the test writes anything, and put back after the test.
  rules: async ({ db }, use) => {
    const guard = await SettingsGuard.remember(db);
    await use(guard);
    await guard.restore();
  },
});
