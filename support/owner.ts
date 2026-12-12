// The owner's login seen from the database (tables sessions, login_attempts, owner) and the cleanup of everything a login test
// touches (docs/test-cases/US-08-prihlaseni-majitelky.md, "Úklid (fixtura testOwner)"). The browser side is in pages/owner-login-page.ts.
//
// What is cleaned in the teardown of the fixture (fixtures.ts), also when the test fails:
//  - only the rows of `sessions` whose hash came from a cookie this test registered (track), never by time and never all of them;
//  - the rows of `login_attempts` of the address of this test;
//  - the row of `owner`, when the test touched it: the original hash and the original updated_at, written back as text in the full
//    precision of the database (a JavaScript Date would round to milliseconds and break the match with sessions.password_set_at);
//  - the blocks the test registered by id (trackBlock); the rows of audit_log stay, like in every other batch.
import { createHash, randomBytes } from 'node:crypto';
import type pg from 'pg';
// The core of the command that sets the owner's password (the same function scripts/lib/test-db.mjs uses). It is plain
// JavaScript without types, hence the ignore of the missing declaration.
// @ts-ignore
import { setOwnerPassword } from '../app_src/scripts/owner-set-password.mjs';
import { dayFromToday } from './dates';

const setPasswordLikeTheServer: (pool: pg.Pool, password: string) => Promise<void> = setOwnerPassword;

export type SessionRow = {
  createdAt: string;
  expiresAt: string;
  passwordSetAt: string;
  expiresAtEpochSeconds: number;
  lifetimeIsTwelveHours: boolean;
  expiresInFuture: boolean;
};

export type OwnerSnapshot = { passwordHash: string; updatedAt: string };

// What UPDATE ... RETURNING gave back when a session was moved in time (text, in the precision of the database).
export type ShiftedSession = { expiresAt: string; databaseNow: string };

// The SHA-256 of the cookie value, as the application stores it (app_src/src/modules/auth/api.ts, hashToken).
export const tokenHashOf = (cookieValue: string): string => createHash('sha256').update(cookieValue).digest('hex');

// A random text of exactly `length` characters that nobody ever set as a password (used as a wrong password and as a new one).
export const randomPassword = (length = 20): string => randomBytes(length).toString('base64url').slice(0, length);

export class TestOwner {
  private readonly hashes = new Set<string>();
  private readonly blockIds: string[] = [];
  private readonly blockDays: string[] = [];
  // Cookies of logins that were still being made when the test stopped (TC-08-12): see awaitPending.
  private pendingLogin: Promise<string | undefined> | undefined;
  private snapshot: OwnerSnapshot | undefined;
  private lockClient: pg.PoolClient | undefined;
  private shifted: { hash: string; databaseNow: string } | undefined;

  // `address` is the x-forwarded-for of this test (fixtures.ts, extraHTTPHeaders): the application counts login attempts by it.
  constructor(
    private readonly db: pg.Pool,
    readonly address: string,
  ) {}

  // Registers the cookie of a login for the cleanup. Call it as soon as the cookie is known, before anything can fail.
  track(cookieValue: string): string {
    const hash = tokenHashOf(cookieValue);
    this.hashes.add(hash);
    return hash;
  }

  // --- sessions ---

  async sessionHashes(): Promise<string[]> {
    const result = await this.db.query('select token_hash from sessions order by token_hash');
    return result.rows.map((row) => row.token_hash);
  }

  async session(hash: string): Promise<SessionRow | undefined> {
    const result = await this.db.query(
      `select created_at::text as created_at, expires_at::text as expires_at, password_set_at::text as password_set_at,
              extract(epoch from expires_at)::float8 as expires_epoch,
              (expires_at - created_at = interval '12 hours') as twelve_hours,
              (expires_at > now()) as in_future
         from sessions where token_hash = $1`,
      [hash],
    );
    if (result.rows.length === 0) return undefined;
    const row = result.rows[0];
    return {
      createdAt: row.created_at,
      expiresAt: row.expires_at,
      passwordSetAt: row.password_set_at,
      expiresAtEpochSeconds: row.expires_epoch,
      lifetimeIsTwelveHours: row.twelve_hours,
      expiresInFuture: row.in_future,
    };
  }

  // The row of a session the test expects to exist.
  async requireSession(hash: string): Promise<SessionRow> {
    const row = await this.session(hash);
    if (!row) throw new Error('the session row of the test is not in the database');
    return row;
  }

  // Moves the stored times of this test's own session (docs, "Čas"): the login was `createdAgo` ago and ends in `expiresIn`,
  // both counted from now() of the database. Intervals are PostgreSQL text, e.g. '11 hours 59 minutes'.
  async shift(hash: string, input: { createdAgo: string; expiresIn: string }): Promise<ShiftedSession> {
    if (!this.hashes.has(hash)) throw new Error('refusing to move a session this test did not create');
    const result = await this.db.query(
      `update sessions set created_at = now() - $2::interval, expires_at = now() + $3::interval
        where token_hash = $1 returning expires_at::text as expires_at, now()::text as database_now`,
      [hash, input.createdAgo, input.expiresIn],
    );
    if (result.rows.length !== 1) throw new Error('the session of the test is not in the database, nothing was moved');
    this.shifted = { hash, databaseNow: result.rows[0].database_now };
    return { expiresAt: result.rows[0].expires_at, databaseNow: result.rows[0].database_now };
  }

  // Time guard of TC-08-06: called before each check of a page, it measures from the database (not from what the application
  // shows). With 10 seconds or less left, or 50 seconds or more since the move, the checks came too late to say anything.
  async requireTimeLeft(): Promise<void> {
    if (!this.shifted) throw new Error('requireTimeLeft needs a session moved with shift()');
    const result = await this.db.query(
      `select extract(epoch from (expires_at - clock_timestamp()))::float8 as left_seconds,
              extract(epoch from (clock_timestamp() - $2::timestamptz))::float8 as since_seconds
         from sessions where token_hash = $1`,
      [this.shifted.hash, this.shifted.databaseNow],
    );
    if (result.rows.length !== 1) throw new Error('the session of the test disappeared from the database');
    const { left_seconds: left, since_seconds: since } = result.rows[0];
    if (left <= 10 || since >= 50) {
      throw new Error(`BLOKOVÁNO: kontroly nestihly proběhnout před koncem platnosti přihlášení (do konce zbývá ${left.toFixed(1)} s, od posunu uplynulo ${since.toFixed(1)} s)`);
    }
  }

  // Valid sessions that are not this test's own: a change of the password would delete them too.
  async foreignValidSessions(): Promise<number> {
    const result = await this.db.query('select count(*)::int as n from sessions where expires_at > now() and token_hash <> all($1::text[])', [[...this.hashes]]);
    return result.rows[0].n;
  }

  // --- login attempts ---

  // The attempts of this test's address, oldest first: true = the attempt succeeded.
  async attempts(): Promise<boolean[]> {
    const result = await this.db.query('select succeeded from login_attempts where client_key = $1 order by id', [this.address]);
    return result.rows.map((row) => row.succeeded);
  }

  // Failed attempts of the last 15 minutes from other addresses; they count in the limit of 20 per account.
  async foreignRecentFailures(): Promise<number> {
    const result = await this.db.query(
      `select count(*)::int as n from login_attempts
        where succeeded = false and attempted_at > now() - interval '15 minutes' and client_key <> $1`,
      [this.address],
    );
    return result.rows[0].n;
  }

  // --- the owner's row ---

  async owner(): Promise<OwnerSnapshot> {
    const result = await this.db.query('select password_hash, updated_at::text as updated_at from owner where id = 1');
    if (result.rows.length !== 1) throw new Error('the owner row is missing');
    return { passwordHash: result.rows[0].password_hash, updatedAt: result.rows[0].updated_at };
  }

  // True when owner.updated_at is later than the given time (text from the database, compared inside the database).
  async ownerUpdatedAfter(updatedAt: string): Promise<boolean> {
    const result = await this.db.query('select updated_at > $1::timestamptz as later from owner where id = 1', [updatedAt]);
    return result.rows[0].later;
  }

  // Remembers the original hash and updated_at (as text) before the test changes the owner row; the teardown puts them back.
  async rememberOwner(): Promise<OwnerSnapshot> {
    this.snapshot = await this.owner();
    return this.snapshot;
  }

  // The command of the administrator: new password hash, new updated_at and all sessions deleted, in one transaction.
  async setPassword(newPassword: string): Promise<void> {
    this.requireSnapshot();
    await setPasswordLikeTheServer(this.db, newPassword);
  }

  // Moves owner.updated_at forward, so a session made earlier does not match the password version any more (TC-08-11).
  async moveOwnerUpdatedAtForward(interval: string): Promise<void> {
    this.requireSnapshot();
    const result = await this.db.query('update owner set updated_at = updated_at + $1::interval where id = 1', [interval]);
    if (result.rowCount !== 1) throw new Error('the owner row was not updated');
  }

  // A change of the password made directly in the table (not by setPassword, which would wait for the lock of sessions).
  async changePasswordHashDirectly(): Promise<void> {
    this.requireSnapshot();
    const result = await this.db.query("update owner set password_hash = 'qa-changed-' || md5(random()::text), updated_at = now() where id = 1");
    if (result.rowCount !== 1) throw new Error('the owner row was not updated');
  }

  // Puts the original hash and updated_at back with one UPDATE from the text values taken before.
  async restoreOwner(): Promise<void> {
    if (!this.snapshot) return;
    const result = await this.db.query('update owner set password_hash = $1, updated_at = $2::timestamptz where id = 1', [this.snapshot.passwordHash, this.snapshot.updatedAt]);
    if (result.rowCount !== 1) throw new Error('the owner row could not be restored');
  }

  private requireSnapshot(): void {
    if (!this.snapshot) throw new Error('call rememberOwner() before the test changes the owner row, or the teardown cannot restore it');
  }

  // --- the lock of the table sessions (TC-08-12) ---

  // Holds ACCESS EXCLUSIVE on sessions in a transaction of its own until releaseSessionsLock() (or the teardown).
  async lockSessions(): Promise<void> {
    const client = await this.db.connect();
    this.lockClient = client;
    await client.query('begin');
    await client.query('lock table sessions in access exclusive mode');
  }

  async releaseSessionsLock(): Promise<void> {
    const client = this.lockClient;
    if (!client) return;
    this.lockClient = undefined;
    try {
      await client.query('commit');
    } finally {
      client.release();
    }
  }

  // True while some connection waits for a lock on the table sessions that it has not been granted.
  async someoneWaitsForSessions(): Promise<boolean> {
    const result = await this.db.query(
      `select count(*)::int as n from pg_locks l join pg_class c on c.oid = l.relation
        where c.relname = 'sessions' and c.relnamespace = 'public'::regnamespace and not l.granted`,
    );
    return result.rows[0].n > 0;
  }

  // --- blocks (TC-08-13: the owner's work that must not extend the login) ---

  async blockIdsInDatabase(): Promise<string[]> {
    const result = await this.db.query('select id::text as id from blocks order by id');
    return result.rows.map((row) => row.id);
  }

  trackBlock(id: string): void {
    this.blockIds.push(id);
  }

  // Registers a Prague day on which the test will write a whole-day block; the teardown removes the whole-day block of that
  // day (only for a day the test found empty, so the block can only be the test's own).
  trackWholeDayBlockOf(isoDay: string): void {
    this.blockDays.push(isoDay);
  }

  async blockExists(id: string): Promise<boolean> {
    const result = await this.db.query('select 1 from blocks where id = $1::uuid', [id]);
    return result.rows.length === 1;
  }

  async auditRowsOf(action: string, entityId: string): Promise<number> {
    const result = await this.db.query('select count(*)::int as n from audit_log where action = $1 and entity_id = $2', [action, entityId]);
    return result.rows[0].n;
  }

  // The first day from 30 days ahead (Prague) with no pending or confirmed booking and no block on it. Nothing found in 60 days
  // is a missing precondition, not an error of the application.
  async firstDayWithoutBookingsAndBlocks(): Promise<string> {
    for (let ahead = 30; ahead < 90; ahead += 1) {
      const isoDay = dayFromToday(ahead).iso;
      const result = await this.db.query(
        `select (select count(*) from bookings
                  where status in ('pending', 'confirmed')
                    and starts_at < ($1::date + 1)::timestamp at time zone 'Europe/Prague'
                    and ends_at > $1::date::timestamp at time zone 'Europe/Prague')
              + (select count(*) from blocks
                  where starts_at < ($1::date + 1)::timestamp at time zone 'Europe/Prague'
                    and ends_at > $1::date::timestamp at time zone 'Europe/Prague') as n`,
        [isoDay],
      );
      if (Number(result.rows[0].n) === 0) return isoDay;
    }
    throw new Error('BLOKOVÁNO: v databázi není v prvních 90 dnech dopředu den bez rezervace a bez blokace');
  }

  // --- cleanup ---

  // A login the test started and left waiting (TC-08-12): `cookieOf` resolves with the value of the cookie the answer sets (or
  // undefined). When the test stops before it looked at the answer, the teardown still gets the cookie and cleans its session.
  watchPendingLogin(cookieOf: () => Promise<string | undefined>): void {
    // Teardown only: a login whose answer never came (page closed) has no cookie to register, so that case ends as "none".
    this.pendingLogin = cookieOf().then(
      (value) => value,
      () => undefined,
    );
  }

  async cleanUp(): Promise<void> {
    try {
      await this.releaseSessionsLock();
      // The lock is gone, so a login that waited for it can finish; its session (if it made one) is cleaned too.
      const pending = await this.pendingLogin;
      if (pending !== undefined) this.track(pending);
    } finally {
      try {
        await this.restoreOwner();
      } finally {
        try {
          if (this.hashes.size > 0) await this.db.query('delete from sessions where token_hash = any($1::text[])', [[...this.hashes]]);
        } finally {
          try {
            await this.db.query('delete from login_attempts where client_key = $1', [this.address]);
          } finally {
            try {
              if (this.blockIds.length > 0) await this.db.query('delete from blocks where id = any($1::uuid[])', [this.blockIds]);
            } finally {
              for (const isoDay of this.blockDays) {
                await this.db.query(
                  `delete from blocks where starts_at = $1::date::timestamp at time zone 'Europe/Prague'
                      and ends_at = ($1::date + 1)::timestamp at time zone 'Europe/Prague'`,
                  [isoDay],
                );
              }
            }
          }
        }
      }
    }
  }
}
