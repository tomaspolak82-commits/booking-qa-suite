// Fixtures of the batch US-10 (confirming and cancelling) on top of support/fixtures.ts (the same `test` and `expect`, with three more):
// - confirmData: bookings written for the test and read back as proof, and the cleanup of everything the application wrote for them
//   (support/us10-confirm-data.ts);
// - writeLock: the advisory lock of bookings the test holds so that two or more actions of the owner meet at the server (TK-04, key
//   4210001; the class is the one of support/us16-fixtures.ts, used here unchanged);
// - bookingAuditFailure: a rule that makes the audit write of one action about one booking fail (support/tk06-audit.ts).
// Each is torn down before the ones it depends on, also when the test fails: the lock and the rule first, the data after them.
import { expect, test as base } from './fixtures';
import { EntityAuditFailure } from './tk06-audit';
import { Us10ConfirmData } from './us10-confirm-data';
import { BookingWriteLock } from './us16-fixtures';

export { expect };

export const test = base.extend<{ confirmData: Us10ConfirmData; writeLock: BookingWriteLock; bookingAuditFailure: EntityAuditFailure }>({
  // Depends on testServices and testBookings, so it is torn down first: the bookings go before the services they belong to.
  confirmData: async ({ db, testServices, testBookings }, use) => {
    void testServices;
    void testBookings;
    const data = new Us10ConfirmData(db);
    await use(data);
    await data.removeAll();
  },

  writeLock: async ({ db, testDatabaseUrl, confirmData }, use) => {
    void confirmData;
    const lock = new BookingWriteLock(testDatabaseUrl, db);
    await use(lock);
    await lock.release();
  },

  bookingAuditFailure: async ({ db, confirmData }, use) => {
    void confirmData;
    const failure = new EntityAuditFailure(db);
    await use(failure);
    await failure.disarm();
  },
});
