// Fixtures of the batch TK-03 on top of support/phone-limit-fixtures.ts (the same `test` and `expect`, with `writeLock`, and one
// more fixture): `botRows` knows the address of the test and the solutions the test worked out, reads the times the bookings of
// the address were saved at, and removes its rows of booking_submissions and altcha_used_challenges after the test, also when
// it fails (docs/test-cases/TK-03-ochrana-proti-robotum.md, "Úklid a ověřování").
import { clientAddressOf } from './audit';
import { BotCheckRows } from './bot-check';
import { expect, test as base } from './phone-limit-fixtures';

export { expect };

type BotCheckFixtures = {
  botRows: BotCheckRows;
};

export const test = base.extend<BotCheckFixtures>({
  // Depends on the bookings, so it is torn down first: its rows go before them.
  botRows: async ({ db, testBookings, extraHTTPHeaders }, use) => {
    void testBookings;
    const rows = new BotCheckRows(db);
    rows.trackAddress(clientAddressOf(extraHTTPHeaders));
    await use(rows);
    await rows.removeAll();
  },
});
