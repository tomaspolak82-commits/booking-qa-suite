// Fixtures of the batches US-12 on top of support/bot-check-fixtures.ts (the same `test` and `expect`, with `writeLock` and `botRows`, and two more):
// - us12: the rows the owner's forms write for the test (bookings, cards of the card file, rows of the counter) and their cleanup;
// - rules: the booking rules and the schedule as a precondition (support/us15-settings.ts); the first state is put back afterwards.
// Both are torn down before the fixtures they depend on, also when the test fails.
import { expect, test as base } from './bot-check-fixtures';
import { SettingsGuard } from './us15-settings';
import { Us12Data } from './us12-data';

export { expect };

export const test = base.extend<{ us12: Us12Data; rules: SettingsGuard }>({
  us12: async ({ db, testServices, testBookings }, use) => {
    void testServices;
    void testBookings;
    const data = new Us12Data(db);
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
