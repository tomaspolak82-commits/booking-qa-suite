// The login attempts and sessions of the batch TK-01 seen from the database (docs/test-cases/TK-01-limit-pokusu.md, "Pro automatizaci").
// The rules this class keeps:
//  - a test uses only addresses from the ranges for documentation that had no row in login_attempts before (freshAddress), and the
//    teardown deletes the rows of exactly these addresses, also when the test failed; other rows are never touched;
//  - before the first request begin() checks that nobody else left a failed attempt younger than 15 minutes (BLOKOVÁNO, nothing is
//    deleted) and remembers the set of session hashes; a hash that is new afterwards is the test's own (one worker) and is removed;
//  - counts are about rows of the test's own addresses in the window of 15 minutes, a new attempt is recognised by a new `id`.
import { randomInt } from 'node:crypto';
import type pg from 'pg';
import { ADDRESS_RANGES } from '../data/tk01';
import { tokenHashOf } from './owner';

export type Counts = { failed: number; succeeded: number };

export class LoginAttempts {
  private readonly own = new Set<string>();
  private readonly trackedHashes = new Set<string>();
  private baseline: Set<string> | undefined;

  constructor(private readonly db: pg.Pool) {}

  // --- addresses ---

  // An address with no row of any kind in login_attempts, used for one task only. It is registered for the teardown only after
  // it was found free, so the teardown never touches a row of somebody else.
  async freshAddress(): Promise<string> {
    for (let tried = 0; tried < 40; tried += 1) {
      const address = `${ADDRESS_RANGES[randomInt(ADDRESS_RANGES.length)]}.${randomInt(1, 255)}`;
      if (this.own.has(address)) continue;
      const result = await this.db.query('select count(*)::int as n from login_attempts where client_key = $1', [address]);
      if (result.rows[0].n === 0) {
        this.own.add(address);
        return address;
      }
    }
    throw new Error('BLOKOVÁNO: v rozsazích 203.0.113.0/24 a 198.51.100.0/24 se nenašla adresa bez řádku v login_attempts');
  }

  async freshAddresses(count: number): Promise<string[]> {
    const addresses: string[] = [];
    for (let at = 0; at < count; at += 1) addresses.push(await this.freshAddress());
    return addresses;
  }

  private requireOwn(address: string): void {
    if (!this.own.has(address)) throw new Error(`the address ${address} was not found free by this test, its rows are not touched`);
  }

  // Before the first request: no failed attempt of anybody else younger than 15 minutes (the limits count them), and the sessions
  // that exist now.
  async begin(): Promise<void> {
    const foreign = await this.db.query(
      `select client_key, extract(epoch from now() - attempted_at)::int as age_seconds, succeeded from login_attempts
        where succeeded = false and attempted_at > now() - interval '15 minutes' and client_key <> all($1::text[]) order by id`,
      [[...this.own]],
    );
    if (foreign.rows.length > 0) {
      const list = foreign.rows.map((row) => `${row.client_key}, stáří ${row.age_seconds} s, stav ${row.succeeded ? 'úspěšný' : 'neúspěšný'}`).join('; ');
      throw new Error(`BLOKOVÁNO: v login_attempts jsou cizí neúspěšné řádky v okně: ${list}`);
    }
    this.baseline = new Set(await this.sessionHashes());
  }

  // --- rows ---

  // Writes rows straight into the table as a precondition (not the behaviour under test). The age is a PostgreSQL interval,
  // counted from now() of the database. Returns the ids.
  async seed(address: string, input: { failed?: number; succeeded?: number; age: string }): Promise<number[]> {
    this.requireOwn(address);
    const ids: number[] = [];
    for (const [succeeded, count] of [[false, input.failed ?? 0], [true, input.succeeded ?? 0]] as const) {
      if (count === 0) continue;
      const result = await this.db.query(
        `insert into login_attempts (client_key, succeeded, attempted_at)
         select $1, $2::boolean, now() - $3::interval from generate_series(1, $4::int) returning id`,
        [address, succeeded, input.age, count],
      );
      ids.push(...result.rows.map((row) => Number(row.id)));
    }
    return ids;
  }

  // Moves rows (by id) to the given age, counted from now() of the database.
  async age(ids: number[], age: string): Promise<void> {
    const result = await this.db.query('update login_attempts set attempted_at = now() - $2::interval where id = any($1::bigint[])', [ids, age]);
    if (result.rowCount !== ids.length) throw new Error(`${ids.length} rows were to be moved, ${result.rowCount} were found`);
  }

  // The ids of the rows of an address, oldest first.
  async idsOf(address: string): Promise<number[]> {
    const result = await this.db.query('select id from login_attempts where client_key = $1 order by id', [address]);
    return result.rows.map((row) => Number(row.id));
  }

  async knownIds(addresses: string[]): Promise<Set<number>> {
    const result = await this.db.query('select id from login_attempts where client_key = any($1::text[])', [addresses]);
    return new Set(result.rows.map((row) => Number(row.id)));
  }

  // The ids of the rows of these addresses that were not in `known`: the attempts the application recorded since.
  async newIds(addresses: string[], known: Set<number>): Promise<number[]> {
    return [...(await this.knownIds(addresses))].filter((id) => !known.has(id)).sort((a, b) => a - b);
  }

  // Rows of each address in the window of 15 minutes, by state. Every given address has an entry.
  async counts(addresses: string[]): Promise<Record<string, Counts>> {
    const result = await this.db.query(
      `select client_key, count(*) filter (where not succeeded)::int as failed, count(*) filter (where succeeded)::int as succeeded
         from login_attempts where client_key = any($1::text[]) and attempted_at > now() - interval '15 minutes' group by client_key`,
      [addresses],
    );
    const counts: Record<string, Counts> = {};
    for (const address of addresses) counts[address] = { failed: 0, succeeded: 0 };
    for (const row of result.rows) counts[row.client_key] = { failed: row.failed, succeeded: row.succeeded };
    return counts;
  }

  async total(addresses: string[]): Promise<Counts> {
    const counts = await this.counts(addresses);
    return Object.values(counts).reduce((sum, one) => ({ failed: sum.failed + one.failed, succeeded: sum.succeeded + one.succeeded }), { failed: 0, succeeded: 0 });
  }

  // Of these rows, how many are younger than 15 minutes now (the check of a sample "just under the window").
  async insideWindow(ids: number[]): Promise<number> {
    const result = await this.db.query("select count(*)::int as n from login_attempts where id = any($1::bigint[]) and attempted_at > now() - interval '15 minutes'", [ids]);
    return result.rows[0].n;
  }

  // Of these rows, how many are 15 minutes old or older now (the check of a sample "over the window").
  async outsideWindow(ids: number[]): Promise<number> {
    const result = await this.db.query("select count(*)::int as n from login_attempts where id = any($1::bigint[]) and attempted_at <= now() - interval '15 minutes'", [ids]);
    return result.rows[0].n;
  }

  // The attempt the capture of the sample request left: exactly one failed row of the capture address, which is deleted.
  async removeCaptureRow(address: string): Promise<void> {
    this.requireOwn(address);
    const result = await this.db.query('select id, succeeded from login_attempts where client_key = $1', [address]);
    if (result.rows.length !== 1 || result.rows[0].succeeded !== false) {
      throw new Error(`the capture of the sample request should leave one failed attempt of ${address}, the table has ${JSON.stringify(result.rows)}`);
    }
    await this.db.query('delete from login_attempts where id = $1::bigint', [result.rows[0].id]);
  }

  // --- sessions ---

  async sessionHashes(): Promise<string[]> {
    const result = await this.db.query('select token_hash from sessions order by token_hash');
    return result.rows.map((row) => row.token_hash);
  }

  // Registers the cookie of a login for the teardown; returns the hash the application stores (SHA-256, hex).
  track(cookieValue: string): string {
    const hash = tokenHashOf(cookieValue);
    this.trackedHashes.add(hash);
    return hash;
  }

  // The hashes in `sessions` that were not there at begin(): a refused login must leave none.
  async newSessionHashes(): Promise<string[]> {
    if (!this.baseline) throw new Error('call begin() before the first request');
    const baseline = this.baseline;
    return (await this.sessionHashes()).filter((hash) => !baseline.has(hash));
  }

  // The row of a session by its hash: its times as epoch seconds, from the database.
  async session(hash: string): Promise<{ createdEpoch: number; expiresEpoch: number } | undefined> {
    const result = await this.db.query('select extract(epoch from created_at)::float8 as created, extract(epoch from expires_at)::float8 as expires from sessions where token_hash = $1', [hash]);
    if (result.rows.length === 0) return undefined;
    return { createdEpoch: result.rows[0].created, expiresEpoch: result.rows[0].expires };
  }

  // --- teardown ---

  async cleanUp(): Promise<void> {
    try {
      const own = new Set(this.trackedHashes);
      if (this.baseline) for (const hash of await this.newSessionHashes()) own.add(hash);
      if (own.size > 0) await this.db.query('delete from sessions where token_hash = any($1::text[])', [[...own]]);
    } finally {
      if (this.own.size > 0) await this.db.query('delete from login_attempts where client_key = any($1::text[])', [[...this.own]]);
    }
  }
}
