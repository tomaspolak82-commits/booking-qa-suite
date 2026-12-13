// Fixtures and the preparation of the batch TK-04 on top of support/phone-limit-fixtures.ts (the same `test` and `expect`, with the
// lock of bookings `writeLock` of the batch US-06), see docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md, "Souběžné odeslání":
// - race: the requests of the simultaneous submissions (planned, sent together or in an order the test chooses) and what they leave
//   behind; torn down before the clock, the rules, the services and the bookings it depends on;
// - tk04Blocks: the blocks written straight into the table, removed afterwards.
// Nothing here is a locator.
import { randomUUID } from 'node:crypto';
import type { APIRequestContext } from '@playwright/test';
import pg from 'pg';
import { SLOT_TAKEN, SUBMISSION_DAY_HOURS } from '../data/tk04';
import { solvedAltcha } from './altcha';
import { clientAddressOf } from './audit';
import type { TestBookings } from './bookings';
import { type CalendarDay, dayFromToday, firstOpenDayFromDayAfterTomorrow, pragueInstant } from './dates';
import { requireEmptyDays } from './empty-days';
import type { ServerClock } from './fixtures';
import { challengeIdOf, expect, test as base, type WriteLock } from './phone-limit-fixtures';
import { rowsByNames, type LimitRow } from './phone-limit';
import { uniquePhone } from './phones';
import type { Answer } from './replay';
import { type PreparedService, type ServiceInput, type TestServices, uniqueName } from './services';
import type { TestSettings } from './settings';
import { type Asked, expectRefused, expectSaved, type FormRequest, type Outcome, outcomeOf } from './tk04-submission';
import { Tk04Blocks } from './tk04-db';

export { expect };

// One request of a client K: the copy of the captured form with its own name, phone, form number and solution, and what the answer
// to it is compared with.
export type Planned = Asked & { label: string; time: string; request: FormRequest };

// What a test of the simultaneous submissions needs before the first action (docs/test-cases, "Společné", "Čas serveru"): the default
// rules, day D open 9:00 to 17:00, own services and the clock of the server at today 12:00 Prague time (set last, so nothing before it
// reaches the server). BLOKOVÁNO when day D (and its neighbours) already holds a booking that is not cancelled or a block.
export async function prepareSubmissionDay<S extends Record<string, Omit<ServiceInput, 'name'>>>(
  env: { db: pg.Pool; serverClock: ServerClock; testServices: TestServices; testSettings: TestSettings },
  services: S,
): Promise<{ day: CalendarDay; services: { [K in keyof S]: PreparedService } }> {
  const day = firstOpenDayFromDayAfterTomorrow();
  await env.testSettings.useRules();
  await env.testSettings.setWeekday(day.iso, { closed: false, ...SUBMISSION_DAY_HOURS });
  await requireEmptyDays(env.db, [day.iso]);
  const created: Record<string, PreparedService> = {};
  for (const [key, input] of Object.entries(services)) created[key] = await env.testServices.create({ ...input, name: uniqueName(`QA masaz ${key}`) });
  await env.serverClock.set(pragueInstant(dayFromToday(0).iso, '12:00'));
  return { day, services: created as { [K in keyof S]: PreparedService } };
}

// Judges every answer against its own request: an answer that says saved must carry the values of its request, every other one must be
// the refusal SLOT_TAKEN (another code means the refusal came from another reason). Returns the requests of the two groups.
export function judge(planned: Planned[], outcomes: Outcome[]): { saved: Planned[]; refused: Planned[] } {
  expect(outcomes, 'one answer for each request').toHaveLength(planned.length);
  const saved: Planned[] = [];
  const refused: Planned[] = [];
  planned.forEach((one, index) => {
    if (outcomes[index].status === 'saved') {
      expectSaved(outcomes[index], one, one.label);
      saved.push(one);
    } else {
      expectRefused(outcomes[index], SLOT_TAKEN, one.label);
      refused.push(one);
    }
  });
  return { saved, refused };
}

type RaceEnv = {
  db: pg.Pool;
  connectionString: string;
  request: APIRequestContext;
  address: string;
  testBookings: TestBookings;
  writeLock: WriteLock;
};

export class Tk04Race {
  private tableClient: pg.Client | undefined;
  // Every request that was sent, as a promise that ends (with an answer or an error) and never rejects.
  private readonly sent: Promise<unknown>[] = [];
  private readonly names: string[] = [];
  private readonly bookingIds: string[] = [];
  private readonly challenges: string[] = [];

  constructor(private readonly env: RaceEnv) {}

  // A copy of the captured form for one client: new name and phone (the name is registered for cleanup before anything is sent), form
  // number and solution, this time and this service; the place only when it differs from the captured one.
  async plan(captured: FormRequest, input: { label: string; time: string; service: PreparedService; location?: 'studio' | 'client_home' }): Promise<Planned> {
    const name = uniqueName('QA Soubeh');
    this.env.testBookings.track(name);
    this.names.push(name);
    const phone = uniquePhone();
    const altcha = await solvedAltcha(this.env.request);
    this.challenges.push(challengeIdOf(altcha));
    const fields: Record<string, string> = { time: input.time, name, phone, formToken: randomUUID(), altcha, serviceId: input.service.id };
    if (input.location !== undefined) fields.location = input.location;
    return { label: input.label, time: input.time, name, phone, serviceName: input.service.name, request: captured.withFields(fields) };
  }

  // The sample save: one copy at this time, sent alone, must be answered with a saved booking of its own values (the shape of the
  // answer is then known before anything is judged by it); the row is then removed. The id is kept for the cleanup of the audit.
  async sample(captured: FormRequest, input: { label: string; time: string; service: PreparedService; location?: 'studio' | 'client_home' }): Promise<void> {
    const planned = await this.plan(captured, input);
    const outcome = outcomeOf(await planned.request.send(this.env.request), planned.label);
    expect(outcome.status, `${planned.label}: the sample save is not a saved booking (${JSON.stringify(outcome)})`).toBe('saved');
    if (outcome.status === 'saved') {
      expect(outcome.summary, planned.label).toMatchObject({ serviceName: planned.serviceName, name: planned.name, phone: planned.phone });
    }
    const rows = await rowsByNames(this.env.db, [planned.name]);
    expect(rows, `${planned.label}: the sample booking is in the table once`).toHaveLength(1);
    this.bookingIds.push(rows[0].id);
    await this.env.testBookings.removeByCustomerName(planned.name);
  }

  // Sends the requests while the test holds the lock of bookings and lets it go when at least two transactions of the server wait for
  // it (writeLock of the batch US-06); returns the outcomes in the order of the requests.
  async together(planned: Planned[]): Promise<Outcome[]> {
    const answers = await this.env.writeLock.sendTogether(planned.map((one) => () => one.request.send(this.env.request)));
    return planned.map((one, index) => outcomeOf(answers[index], one.label));
  }

  // The same with many requests (TC-04-69), sent on node:http: before the lock is let go every request has been written to the
  // connection and none has been answered (the proof that they are all on their way at once).
  async togetherMany(planned: Planned[]): Promise<Outcome[]> {
    expect(new Set(this.challenges).size, 'the solutions must have different challenge ids').toBe(this.challenges.length);
    await this.env.writeLock.hold();
    const raws = planned.map((one) => one.request.sendRaw());
    const settled = Promise.allSettled(raws.map((raw) => raw.answer));
    this.sent.push(settled);
    const written = (): number => raws.filter((raw) => raw.state().written).length;
    const answered = (): number => raws.filter((raw) => raw.state().answered).length;
    await expect
      .poll(
        async () => {
          if (answered() > 0) throw new Error(`${answered()} requests were answered before the lock was released`);
          return written();
        },
        { message: `not all ${planned.length} requests were written to the connection` },
      )
      .toBe(planned.length);
    expect(answered(), 'no request is answered before the lock is released').toBe(0);
    await expect
      .poll(
        async () => {
          if (answered() > 0) throw new Error(`${answered()} requests were answered before the lock was released`);
          return this.env.writeLock.waitingRequests();
        },
        { message: 'aplikace nečeká na zámek zápisů: v pg_locks nečekají aspoň dvě žádosti o zámek 4210001' },
      )
      .toBeGreaterThanOrEqual(2);
    expect(answered(), 'no request is answered before the lock is released').toBe(0);
    await this.env.writeLock.release();
    const results = await settled;
    return results.map((result, index) => {
      if (result.status === 'rejected') throw result.reason;
      return outcomeOf(result.value, planned[index].label);
    });
  }

  // Sends the first request, waits until it has passed all the checks and waits for the insert (the test holds the lock of the table
  // bookings against inserts), sends the second and waits until it waits for the lock of writes behind the first, then lets the table
  // go. The first one therefore reaches the insert first. Returns the outcomes in the order [first, second].
  async inOrder(first: Planned, second: Planned): Promise<Outcome[]> {
    await this.holdTable();
    const firstSent = first.request.send(this.env.request);
    const firstDone = this.track(firstSent);
    await expect
      .poll(() => this.waiting(`locktype = 'relation' and relation = 'bookings'::regclass and mode = 'RowExclusiveLock'`), {
        message: `${first.label} nedošla k zápisu do tabulky rezervací: v pg_locks nečeká žádný zápis`,
      })
      .toBeGreaterThanOrEqual(1);
    expect(firstDone(), `${first.label} has been answered before the table was released`).toBe(false);
    const secondSent = second.request.send(this.env.request);
    const secondDone = this.track(secondSent);
    await expect
      .poll(() => this.waiting(`locktype = 'advisory'`), { message: 'aplikace nečeká na zámek zápisů: druhý požadavek nečeká v pg_locks na zámek za prvním' })
      .toBeGreaterThanOrEqual(1);
    expect(firstDone() || secondDone(), 'a request has been answered before the table was released').toBe(false);
    await this.releaseTable();
    return [outcomeOf(await firstSent, first.label), outcomeOf(await secondSent, second.label)];
  }

  // The rows of these requests in the table (any state), in the order of their start.
  async rowsOf(planned: Planned[]): Promise<LimitRow[]> {
    return rowsByNames(
      this.env.db,
      planned.map((one) => one.name),
    );
  }

  // Everything is let go and finished before the fixtures the requests use are removed (docs/test-cases, "Úklid při pádu"): the lock
  // of the table and of the writes are released, every request that was sent has ended, no connection of the application is writing;
  // only then the rows the requests left in tables the other fixtures do not clean are removed.
  async finish(): Promise<void> {
    try {
      await this.releaseTable();
      await this.env.writeLock.settleAll();
      await Promise.allSettled(this.sent);
      await expect
        .poll(
          async () => {
            const result = await this.env.db.query(
              `select count(*)::int as n from pg_stat_activity
                where datname = current_database() and usename = 'massage_runtime' and state in ('active', 'idle in transaction')`,
            );
            return result.rows[0].n as number;
          },
          { message: 'a connection of the application still works after the test' },
        )
        .toBe(0);
    } finally {
      await this.removeLeftovers();
    }
  }

  // The audit records of the bookings, the counter of the address and the spent solutions: tables that are not cleaned between tests.
  private async removeLeftovers(): Promise<void> {
    const db = this.env.db;
    const stored = await db.query('select id from bookings where customer_name = any($1::text[])', [this.names]);
    const ids = [...this.bookingIds, ...stored.rows.map((row) => row.id as string)];
    if (ids.length > 0) await db.query('delete from audit_log where entity_id = any($1::text[])', [ids]);
    await db.query('delete from booking_submissions where client_key = $1', [this.env.address]);
    if (this.challenges.length > 0) await db.query('delete from altcha_used_challenges where challenge_id = any($1::text[])', [this.challenges]);
    this.names.length = 0;
    this.bookingIds.length = 0;
    this.challenges.length = 0;
  }

  // Remembers that a request has ended (with an answer or an error); the returned function says so.
  private track(sending: Promise<Answer>): () => boolean {
    let done = false;
    this.sent.push(
      sending.then(
        () => {
          done = true;
        },
        () => {
          done = true;
        },
      ),
    );
    return () => done;
  }

  // How many requests for a lock that has not been granted there are now in this database (a condition on pg_locks).
  private async waiting(condition: string): Promise<number> {
    const result = await this.env.db.query(
      `select count(*)::int as n from pg_locks
        where not granted and ${condition} and database = (select oid from pg_database where datname = current_database())`,
    );
    return result.rows[0].n as number;
  }

  // The lock of the table bookings against inserts (SHARE ROW EXCLUSIVE; reads are not blocked), on a connection of its own.
  private async holdTable(): Promise<void> {
    if (this.tableClient !== undefined) throw new Error('the lock of the table is already held');
    const client = new pg.Client({ connectionString: this.env.connectionString });
    this.tableClient = client;
    await client.connect();
    await client.query('begin');
    await client.query('lock table bookings in share row exclusive mode');
  }

  private async releaseTable(): Promise<void> {
    const client = this.tableClient;
    this.tableClient = undefined;
    if (client === undefined) return;
    try {
      await client.query('rollback');
    } finally {
      await client.end();
    }
  }
}

type Tk04Fixtures = {
  race: Tk04Race;
  tk04Blocks: Tk04Blocks;
};

export const test = base.extend<Tk04Fixtures>({
  // Depends on the clock, the rules, the services and the bookings, so it is torn down before them.
  race: async ({ db, testDatabaseUrl, request, extraHTTPHeaders, testBookings, writeLock, serverClock, testSettings, testServices }, use) => {
    void [serverClock, testSettings, testServices];
    const race = new Tk04Race({ db, connectionString: testDatabaseUrl, request, address: clientAddressOf(extraHTTPHeaders), testBookings, writeLock });
    await use(race);
    await race.finish();
  },

  tk04Blocks: async ({ db }, use) => {
    const blocks = new Tk04Blocks(db);
    await use(blocks);
    await blocks.removeAll();
  },
});

