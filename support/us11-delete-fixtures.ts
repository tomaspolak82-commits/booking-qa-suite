// Fixtures of the batch "Hromadné smazání zrušených rezervací ve dnech" on top of support/fixtures.ts (the same `test` and `expect`, with four more):
// - deleteData: the bookings of the test and the cleanup of everything written for it (support/us11-delete-data.ts);
// - auditFailure11: a rule that makes the audit record "booking.deleted" of one booking fail (qa.audit_fail_rules);
// - rowTrigger: a temporary trigger on the table bookings for one row (the delete fails, or deletes nothing);
// - writeLock: the lock of the writes of bookings (TK-04, key 4210001) that the test holds so that two requests meet at the server.
// Every one of the last three is torn down before deleteData and before the fixtures it depends on, also when the test fails.
import { expect, test as base } from './fixtures';
import { DeleteData } from './us11-delete-data';
import { AuditDeleteFailure, DeleteWriteLock, RowTrigger } from './us11-delete-interference';

export { expect };

export const test = base.extend<{ deleteData: DeleteData; auditFailure11: AuditDeleteFailure; rowTrigger: RowTrigger; writeLock: DeleteWriteLock }>({
  // Depends on testServices and testBookings, so it is torn down first among them: the bookings go before the services they belong to.
  deleteData: async ({ db, testServices, testBookings }, use) => {
    void testServices;
    void testBookings;
    const data = new DeleteData(db);
    await use(data);
    await data.removeAll();
  },

  auditFailure11: async ({ db, deleteData }, use) => {
    void deleteData;
    const failure = new AuditDeleteFailure(db);
    await use(failure);
    await failure.disarm();
  },

  rowTrigger: async ({ db, deleteData }, use) => {
    void deleteData;
    const trigger = new RowTrigger(db);
    await use(trigger);
    await trigger.disarm();
  },

  // The lock is released and the connection ended before anything is removed.
  writeLock: async ({ db, testDatabaseUrl, deleteData }, use) => {
    void deleteData;
    const lock = new DeleteWriteLock(testDatabaseUrl, db);
    await use(lock);
    await lock.release();
  },
});
