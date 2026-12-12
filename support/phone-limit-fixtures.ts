// Fixtures of the batch US-06 on top of support/fixtures.ts (the same `test` and `expect`, with two more fixtures):
// - writeLock: the advisory lock of bookings that the test itself holds so that two submissions meet at the server
//   (docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md, "Souběžné odeslání"; used by TC-06-11 and TC-06-12);
// - ownerWritten: what the owner's forms wrote (bookings and cards of the card file), removed afterwards.
// Both are torn down before the fixtures they depend on, also when the test fails or times out.
import { randomInt, randomUUID } from 'node:crypto';
import type { APIRequestContext, Request } from '@playwright/test';
import pg from 'pg';
import { solvedAltcha } from './altcha';
import type { TestBookings } from './bookings';
import { newClient } from './clients';
import { expect, test as base } from './fixtures';
import { type Answer, CapturedSubmission, savedMarkers } from './replay';
import { uniqueName } from './services';

export { expect };

// The one lock every write of a booking takes first (app_src/src/db/transaction.ts:25-28). Label: kód.
const BOOKING_WRITE_LOCK_KEY = 4210001;

export class WriteLock {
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
    // Registered before the connection is made, so release() ends it even if one of the next steps stops.
    this.client = client;
    await client.connect();
    await client.query('begin');
    await client.query('select pg_advisory_xact_lock(4210001)');
  }

  // Cancels the transaction (the lock is released) and ends the connection; harmless when nothing is held.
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

  // How many requests for the lock wait now (not granted): transactions of the server that wait for it at the same time.
  async waitingRequests(): Promise<number> {
    const result = await this.db.query(
      `select count(*)::int as n from pg_locks
        where locktype = 'advisory' and classid = 0 and objid = $1::oid and objsubid = 1 and not granted
          and database = (select oid from pg_database where datname = current_database())`,
      [BOOKING_WRITE_LOCK_KEY],
    );
    return result.rows[0].n;
  }

  // Holds the lock, sends all the requests at once without waiting for their answers, waits until at least two transactions
  // of the server wait for the lock (the proof that the submissions really overlap), releases the lock and returns the
  // answers in the order of the requests. An answer that comes before the release means the server refused the request before
  // it reached the lock: that is a failure that names the answer. Without two waiting requests the application does not wait
  // for the lock (the lock is held by the test itself): a failure, not BLOKOVÁNO.
  async sendTogether(sends: (() => Promise<Answer>)[]): Promise<Answer[]> {
    await this.hold();
    const early: string[] = [];
    const running = sends.map((send, index) =>
      send().then(
        (answer) => {
          early.push(`request ${index}: HTTP ${answer.status} ${answer.text.slice(0, 200)}`);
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
          if (early.length > 0) throw new Error(`an answer came before the lock was released, so the request did not reach it: ${early.join(' | ')}`);
          return this.waitingRequests();
        },
        { message: 'aplikace nečeká na zámek zápisů: v pg_locks nečekají aspoň dvě žádosti o zámek 4210001' },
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

  // At the end of the test: the lock is released and every request that was sent has ended (with an answer or an error).
  async settleAll(): Promise<void> {
    await this.release();
    await Promise.allSettled(this.inFlight);
    this.inFlight.length = 0;
  }
}

// A client address no other test uses (the application reads the first address of x-forwarded-for).
export function uniqueAddress(): string {
  return `10.${randomInt(0, 256)}.${randomInt(0, 256)}.${randomInt(1, 255)}`;
}

// The identifier of the challenge of an ALTCHA solution (the value of the form field "altcha": base64 of JSON
// { challenge, solution }); the server records a solution by it (app_src/src/modules/protection/api.ts:65).
export function challengeIdOf(altcha: string): string {
  const parsed: unknown = JSON.parse(Buffer.from(altcha, 'base64').toString('utf8'));
  const nonce = (parsed as { challenge?: { parameters?: { nonce?: unknown } } }).challenge?.parameters?.nonce;
  if (typeof nonce !== 'string' || nonce === '') throw new Error('BLOKOVÁNO: the ALTCHA solution carries no challenge nonce, its copies cannot be told apart');
  return nonce;
}

export type RoundCopy = { name: string; phone: string; time: string; answer: Answer };

// One round of a simultaneous submission: copies of the captured request, one for each time, all with this phone and this
// client address, each with its own name (registered for cleanup before the send), formToken and ALTCHA solution (all worked out
// before anything is sent, with different challenge ids), sent together under the held lock.
export async function submitCopiesAtOnce(
  env: { request: APIRequestContext; writeLock: WriteLock; testBookings: TestBookings },
  input: { source: Request; address: string; phone: string; times: string[] },
): Promise<RoundCopy[]> {
  const solutions = await Promise.all(input.times.map(() => solvedAltcha(env.request)));
  const challengeIds = solutions.map(challengeIdOf);
  expect(new Set(challengeIds).size, 'the solutions of the copies must have different challenge ids').toBe(solutions.length);
  const captured = await CapturedSubmission.of(input.source, input.address);
  const copies = input.times.map((time, index) => {
    const name = uniqueName('QA Soubeh');
    env.testBookings.track(name);
    return { name, time, request: captured.withFields({ time, name, phone: input.phone, formToken: randomUUID(), altcha: solutions[index] }) };
  });
  const answers = await env.writeLock.sendTogether(copies.map((copy) => () => copy.request.send(env.request)));
  return copies.map((copy, index) => ({ name: copy.name, phone: input.phone, time: copy.time, answer: answers[index] }));
}

// The sample save (TK-04): before the rounds one copy of the captured request with a client of its own, a time far from the
// times of the rounds and no lock held, so the shape of a saved answer is known before it is used for a verdict. The
// row is removed again.
export async function saveSampleCopy(
  env: { request: APIRequestContext; testBookings: TestBookings },
  input: { source: Request; serviceName: string; time: string },
): Promise<void> {
  const client = newClient(env.testBookings);
  const altcha = await solvedAltcha(env.request);
  const captured = await CapturedSubmission.of(input.source, uniqueAddress());
  const answer = await captured.withFields({ time: input.time, name: client.name, phone: client.phone, formToken: randomUUID(), altcha }).send(env.request);
  expect(answer.status, `the sample save was answered with HTTP ${answer.status}: ${answer.text.slice(0, 200)}`).toBe(200);
  for (const marker of savedMarkers({ service: input.serviceName, name: client.name, phone: client.phone })) {
    expect(answer.text, `the sample save is not a saved booking (${marker} missing): ${answer.text.slice(0, 200)}`).toContain(marker);
  }
  await env.testBookings.removeByCustomerName(client.name);
}

// What the owner's forms wrote in a test: bookings (by client name) and the cards of the card file made with them (by phone).
// The bookings go first, a card cannot be deleted while a booking points to it.
export class OwnerWritten {
  private readonly names: string[] = [];
  private readonly phones: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // Call before the owner's form is sent, so a failing test still cleans up.
  track(customerName: string, storedPhone: string): void {
    this.names.push(customerName);
    this.phones.push(storedPhone);
  }

  async removeAll(): Promise<void> {
    if (this.names.length > 0) await this.db.query('delete from bookings where customer_name = any($1::text[])', [this.names]);
    if (this.phones.length > 0) await this.db.query('delete from clients where phone = any($1::text[])', [this.phones]);
    this.names.length = 0;
    this.phones.length = 0;
  }
}

type PhoneLimitFixtures = {
  writeLock: WriteLock;
  ownerWritten: OwnerWritten;
};

export const test = base.extend<PhoneLimitFixtures>({
  // Depends on the clock, the services and the bookings, so it is torn down before them: the lock is released and the sent
  // requests have ended before a service or a booking they use is removed.
  writeLock: async ({ db, testDatabaseUrl, serverClock, testServices, testBookings }, use) => {
    void [serverClock, testServices, testBookings];
    const lock = new WriteLock(testDatabaseUrl, db);
    await use(lock);
    await lock.settleAll();
  },

  ownerWritten: async ({ db, testBookings }, use) => {
    void testBookings;
    const written = new OwnerWritten(db);
    await use(written);
    await written.removeAll();
  },
});
