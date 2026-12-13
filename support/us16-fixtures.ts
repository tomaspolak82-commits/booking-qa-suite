// Fixtures of the batch US-16 on top of support/fixtures.ts (the same `test` and `expect`, with three more fixtures):
// - assignData: cards and bookings of the test and the cleanup of everything the application wrote for it (support/us16-data.ts);
// - writeLock: the advisory lock of bookings that the test holds so that two owner's actions meet at the server (TK-04, key 4210001);
// - bookingAuditFailure: a rule that makes the audit write of one action about one booking fail (qa.audit_fail_rules).
// Every fixture is torn down before the ones it depends on, also when the test fails.
import pg from 'pg';
import { expect, test as base } from './fixtures';
import { Us16Data } from './us16-data';

export { expect };

// The one lock every write of a booking takes first (app_src/src/db/transaction.ts). Label: kód.
const BOOKING_WRITE_LOCK_KEY = 4210001;

export class BookingWriteLock {
  private client: pg.Client | undefined;

  constructor(
    private readonly connectionString: string,
    private readonly db: pg.Pool,
  ) {}

  // Takes the lock on a connection of its own, in a transaction.
  async hold(): Promise<void> {
    if (this.client !== undefined) throw new Error('the lock is already held');
    const client = new pg.Client({ connectionString: this.connectionString });
    this.client = client;
    await client.connect();
    await client.query('begin');
    await client.query('select pg_advisory_xact_lock($1)', [BOOKING_WRITE_LOCK_KEY]);
  }

  async release(): Promise<void> {
    const client = this.client;
    this.client = undefined;
    if (client === undefined) return;
    try {
      await client.query('rollback');
    } finally {
      await client.end();
    }
  }

  // How many requests for the lock wait now (not granted).
  async waitingRequests(): Promise<number> {
    const result = await this.db.query(
      `select count(*)::int as n from pg_locks
        where locktype = 'advisory' and classid = 0 and objid = $1::oid and objsubid = 1 and not granted
          and database = (select oid from pg_database where datname = current_database())`,
      [BOOKING_WRITE_LOCK_KEY],
    );
    return result.rows[0].n;
  }

  // Waits until at least two transactions of the server wait for the lock (the proof that the two actions overlap) and lets the lock go.
  // Without two waiting requests the application does not wait for the lock the test holds: a failure, not BLOKOVÁNO.
  async releaseWhenTwoWait(): Promise<void> {
    await expect
      .poll(() => this.waitingRequests(), { message: 'aplikace nečeká na zámek zápisů: v pg_locks nečekají aspoň dvě žádosti o zámek 4210001' })
      .toBeGreaterThanOrEqual(2);
    await this.release();
  }
}

export class BookingAuditFailure {
  private readonly armed: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // The next audit row of `action` about the entity `entityId` (the id of the booking) fails to be written.
  async arm(action: string, entityId: string): Promise<void> {
    // Registered before the insert, so a rule that got in is removed even when the insert reports an error.
    this.armed.push(entityId);
    await this.db.query('insert into qa.audit_fail_rules (action, entity_id) values ($1, $2)', [action, entityId]);
  }

  async disarm(): Promise<void> {
    if (this.armed.length === 0) return;
    await this.db.query('delete from qa.audit_fail_rules where entity_id = any($1::text[])', [this.armed]);
    this.armed.length = 0;
  }
}

export const test = base.extend<{ assignData: Us16Data; writeLock: BookingWriteLock; bookingAuditFailure: BookingAuditFailure }>({
  assignData: async ({ db, testServices, testBookings }, use) => {
    void testServices;
    void testBookings;
    const data = new Us16Data(db);
    await use(data);
    await data.removeAll();
  },

  // Torn down before assignData: the lock is released and the connection ended before anything is removed.
  writeLock: async ({ db, testDatabaseUrl, assignData }, use) => {
    void assignData;
    const lock = new BookingWriteLock(testDatabaseUrl, db);
    await use(lock);
    await lock.release();
  },

  bookingAuditFailure: async ({ db, assignData }, use) => {
    void assignData;
    const failure = new BookingAuditFailure(db);
    await use(failure);
    await failure.disarm();
  },
});
