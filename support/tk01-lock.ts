// The overlap of simultaneous login attempts made by the test (docs/test-cases/TK-01-limit-pokusu.md, "Souběh a jak se vynutí").
// Every login of the application first deletes from and inserts into login_attempts (both take ROW EXCLUSIVE on the table, even a
// delete that removes nothing). The test holds SHARE ROW EXCLUSIVE on the table in a transaction of its own, sends the requests,
// waits until at least two requests of the server wait for the lock (the application has a pool of two connections) and releases
// the lock. Only the number of the answers of each kind is judged afterwards, not their order.
import pg from 'pg';
import { expect } from './fixtures';

export class AttemptsLock {
  private client: pg.Client | undefined;
  private readonly inFlight: Promise<unknown>[] = [];

  constructor(
    private readonly connectionString: string,
    private readonly db: pg.Pool,
  ) {}

  // Takes the lock on a connection of its own (not one of the application's), in a transaction.
  async hold(): Promise<void> {
    if (this.client !== undefined) throw new Error('the lock is already held');
    const client = new pg.Client({ connectionString: this.connectionString });
    // Registered before the connection is made, so release() ends it even if a later step stops.
    this.client = client;
    await client.connect();
    await client.query('begin');
    await client.query('lock table login_attempts in share row exclusive mode');
  }

  // Cancels the transaction (the lock is gone) and ends the connection; harmless when nothing is held.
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

  // Requests of the server that wait for a lock on login_attempts that they have not been granted.
  async waitingRequests(): Promise<number> {
    const result = await this.db.query(
      `select count(*)::int as n from pg_locks
        where locktype = 'relation' and relation = 'login_attempts'::regclass and mode = 'RowExclusiveLock' and not granted`,
    );
    return result.rows[0].n;
  }

  // Holds the lock, starts all the requests without waiting for their answers, waits (by polling the database) until two requests
  // wait for the lock, releases it and returns the answers in the order of the requests. An answer before the release is a failure
  // that names it. Without two waiting requests the application did not reach the table: a failure (the lock is the test's own).
  async sendTogether<T>(sends: (() => Promise<T>)[]): Promise<T[]> {
    await this.hold();
    const early: string[] = [];
    const running = sends.map((send, index) =>
      send().then(
        (answer) => {
          early.push(`request ${index} was answered`);
          return answer;
        },
        (error: unknown) => {
          early.push(`request ${index}: ${String(error)}`);
          throw error;
        },
      ),
    );
    // Started at once into allSettled: no answer or error stays unhandled, and the fixture waits for all of them at the end.
    const settled = Promise.allSettled(running);
    this.inFlight.push(settled);
    await expect
      .poll(
        async () => {
          if (early.length > 0) throw new Error(`an answer came before the lock was released: ${early.join(' | ')}`);
          return this.waitingRequests();
        },
        { message: 'aplikace při přihlášení nesáhla na login_attempts: nečekají aspoň dvě žádosti o zámek' },
      )
      .toBeGreaterThanOrEqual(2);
    expect(early, 'an answer came before the lock was released').toEqual([]);
    await this.release();
    const results = await settled;
    return results.map((result) => {
      if (result.status === 'rejected') throw result.reason;
      return result.value;
    });
  }

  // At the end of the test: the lock is released and every request that was sent has ended, then the rows may be deleted.
  async settleAll(): Promise<void> {
    await this.release();
    await Promise.allSettled(this.inFlight);
    this.inFlight.length = 0;
  }
}
