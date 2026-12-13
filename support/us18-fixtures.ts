// Fixtures of the batches US-18 on top of support/client-fixtures.ts (the same `test` and `expect`, with `auditSeed` more): rows of
// audit_log written by the test (support/us18-audit.ts). The fixture depends on clientCards and testServices, so it is torn down before
// them: the audit rows, the cards the application made and their bookings go first, also when the test fails.
import { test as base, expect } from './client-fixtures';
import { AuditSeed } from './us18-audit';

export { expect };

export const test = base.extend<{ auditSeed: AuditSeed }>({
  auditSeed: async ({ db, clientCards, testServices, testBookings }, use) => {
    void clientCards;
    void testServices;
    void testBookings;
    const seed = new AuditSeed(db);
    await use(seed);
    await seed.removeTracked();
  },
});
