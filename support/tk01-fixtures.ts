// Fixtures of the batches TK-01 on top of support/fixtures.ts (the same `test` and `expect`):
// - attempts: the addresses, rows of login_attempts and sessions of the test (support/tk01-attempts.ts), cleaned afterwards;
// - extraHTTPHeaders: the browser and the request of the test come from an address found free in login_attempts (the address the
//   limits count by), not from the random 10.x address of the shared fixture;
// - ownerRows: the owner's password row, put back afterwards (support/tk01-owner-password.ts);
// - attemptsLock: the lock that makes simultaneous attempts meet (support/tk01-lock.ts), released and awaited before the rows go.
// Every one is torn down also when the test fails.
import { AttemptsLock } from './tk01-lock';
import { LoginAttempts } from './tk01-attempts';
import { OwnerPasswordRows } from './tk01-owner-password';
import { expect, test as base } from './fixtures';

export { expect };

type Tk01Fixtures = {
  attempts: LoginAttempts;
  ownerRows: OwnerPasswordRows;
  attemptsLock: AttemptsLock;
};

export const test = base.extend<Tk01Fixtures>({
  attempts: async ({ db }, use) => {
    const attempts = new LoginAttempts(db);
    await use(attempts);
    await attempts.cleanUp();
  },

  extraHTTPHeaders: async ({ attempts }, use) => {
    await use({ 'x-forwarded-for': await attempts.freshAddress() });
  },

  ownerRows: async ({ db }, use) => {
    const rows = new OwnerPasswordRows(db);
    await use(rows);
    await rows.restore();
  },

  // Depends on the attempts, so it is torn down before them: the lock is released and every request has ended before a row goes.
  attemptsLock: async ({ db, testDatabaseUrl, attempts }, use) => {
    void attempts;
    const lock = new AttemptsLock(testDatabaseUrl, db);
    await use(lock);
    await lock.settleAll();
  },
});
