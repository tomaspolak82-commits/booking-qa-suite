// Fixtures of the batch TK-02-opravneni-spravy on top of support/fixtures.ts (the same `test` and `expect`):
// - records: the records, days and sessions the test writes into the database (support/tk02-records.ts); its cleanup runs also when the
//   test fails (bookings, cards, notes, services, blocks on own days, sessions, login attempts);
// - tk02: the readers that give the whole state of a record as text (support/tk02-records.ts, Tk02Db);
// - auditRows: rows of audit_log written straight into the table for TC-02-76 (support/us18-audit.ts); the rows of the test are removed afterwards.
import { clientAddressOf } from './audit';
import { expect, test as base } from './fixtures';
import { Tk02AuditSeed } from './tk02-audit';
import { Tk02Db, Tk02Records } from './tk02-records';

export { expect };

type PermFixtures = {
  records: Tk02Records;
  tk02: Tk02Db;
  auditRows: Tk02AuditSeed;
};

export const test = base.extend<PermFixtures>({
  records: async ({ db, extraHTTPHeaders }, use) => {
    const records = new Tk02Records(db, clientAddressOf(extraHTTPHeaders));
    await records.rememberSessions();
    await use(records);
    await records.cleanUp();
  },

  tk02: async ({ db }, use) => {
    await use(new Tk02Db(db));
  },

  auditRows: async ({ db }, use) => {
    const rows = new Tk02AuditSeed(db);
    await use(rows);
    await rows.removeTracked();
  },
});
