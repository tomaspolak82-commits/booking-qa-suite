// Shared fixtures of the suite: database access for preparing data and the server's test clock.
// Tests import `test` and `expect` from here, never from @playwright/test directly.
import { test as base, expect } from '@playwright/test';
import { randomInt } from 'node:crypto';
import pg from 'pg';
import { clientAddressOf, TestAudit, TestAuditFailure } from './audit';
import { TestBlocks } from './blocks';
import { TestBookings } from './bookings';
import { TestContact } from './contact';
import { TestOwner } from './owner';
import { TestServices } from './services';
import { TestSettings } from './settings';

export type SuiteOptions = {
  testDatabaseUrl: string;
  serverClockUrl: string;
  // Owner's password for this run only (new random value every run, set by scripts/lib/test-db.mjs).
  ownerPassword: string;
};

type WorkerFixtures = {
  db: pg.Pool;
};

type TestFixtures = {
  serverClock: ServerClock;
  testServices: TestServices;
  testBookings: TestBookings;
  testContact: TestContact;
  testBlocks: TestBlocks;
  testSettings: TestSettings;
  testAudit: TestAudit;
  auditFailure: TestAuditFailure;
  testOwner: TestOwner;
};

// Moves the app server's clock (scripts/app-clock/preload.mjs). Time keeps running from the moment set.
export class ServerClock {
  constructor(private readonly url: string) {}

  async set(instant: Date): Promise<void> {
    await this.send({ now: instant.toISOString() });
  }

  async reset(): Promise<void> {
    await this.send({ now: null });
  }

  private async send(body: { now: string | null }): Promise<void> {
    const response = await fetch(this.url, { method: 'POST', body: JSON.stringify(body) });
    if (!response.ok) throw new Error(`server clock refused ${JSON.stringify(body)}: ${response.status} ${await response.text()}`);
  }
}

export const test = base.extend<TestFixtures, WorkerFixtures & SuiteOptions>({
  testDatabaseUrl: ['', { option: true, scope: 'worker' }],
  serverClockUrl: ['', { option: true, scope: 'worker' }],
  ownerPassword: ['', { option: true, scope: 'worker' }],

  // Owner role of the _test database (checked by scripts/run-tests.mjs before the run).
  db: [
    async ({ testDatabaseUrl }, use) => {
      if (!testDatabaseUrl) throw new Error('testDatabaseUrl is empty: start the tests with npm test');
      const pool = new pg.Pool({ connectionString: testDatabaseUrl, max: 2 });
      await use(pool);
      await pool.end();
    },
    { scope: 'worker' },
  ],

  // Every test that moves the server clock gets it back to real time afterwards, also when it fails.
  serverClock: async ({ serverClockUrl }, use) => {
    const clock = new ServerClock(serverClockUrl);
    await use(clock);
    await clock.reset();
  },

  testServices: async ({ db }, use) => {
    const services = new TestServices(db);
    await use(services);
    await services.removeCreated();
  },

  // Depends on testServices, so it is torn down first: bookings go before the services they belong to.
  testBookings: async ({ db, testServices }, use) => {
    void testServices;
    const bookings = new TestBookings(db);
    await use(bookings);
    await bookings.removeTracked();
  },

  // Sets the owner's contact phone for the test; the original value is put back afterwards, also when the test fails.
  testContact: async ({ db }, use) => {
    const contact = new TestContact(db);
    await use(contact);
    await contact.restore();
  },

  // Blocks written for the test (support/blocks.ts); removed afterwards, also when the test fails.
  testBlocks: async ({ db }, use) => {
    const blocks = new TestBlocks(db);
    await use(blocks);
    await blocks.removeCreated();
  },

  // Booking rules written for the test (support/settings.ts); the original values are put back afterwards, also when it fails.
  testSettings: async ({ db }, use) => {
    const settings = new TestSettings(db);
    await use(settings);
    await settings.restore();
  },

  // Reads audit_log and booking_submissions; nothing to clean up.
  testAudit: async ({ db }, use) => {
    await use(new TestAudit(db));
  },

  // Rules that make an audit write fail (support/audit.ts); every rule the test armed is removed afterwards, also when it fails.
  auditFailure: async ({ db }, use) => {
    const failure = new TestAuditFailure(db);
    await use(failure);
    await failure.disarm();
  },

  // The owner's login for the test (support/owner.ts): its sessions, the login attempts of its address, the owner row and the
  // blocks it registered are cleaned afterwards, also when the test fails (docs/test-cases/US-08-prihlaseni-majitelky.md, "Úklid").
  testOwner: async ({ db, extraHTTPHeaders }, use) => {
    const owner = new TestOwner(db, clientAddressOf(extraHTTPHeaders));
    await use(owner);
    await owner.cleanUp();
  },

  // Every test is a client with an address of its own, so the limit of 10 bookings per hour and address does not
  // stop it (docs/strategy.md, section 7). The app reads the first address of x-forwarded-for.
  extraHTTPHeaders: async ({}, use) => {
    const address = `10.${randomInt(0, 256)}.${randomInt(0, 256)}.${randomInt(1, 255)}`;
    await use({ 'x-forwarded-for': address });
  },
});

export { expect };
