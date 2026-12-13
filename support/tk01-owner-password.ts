// Setting the owner's password the way the command on the server does it, and putting the owner's row back (TK-01 AK1 to AK4,
// docs/test-cases/TK-01-ochrana-prihlaseni.md, "Heslo majitelky a jeho úklid").
// The command asks for the password from the keyboard, so the test calls its core, setOwnerPassword (the same function that
// scripts/lib/test-db.mjs uses to prepare the run). It deletes all rows of `sessions` and rewrites owner.updated_at, so:
//  - before the first change begin() checks that `sessions` has no row of anybody else (otherwise BLOKOVÁNO, nothing is deleted)
//    and remembers password_hash and updated_at as text taken straight from PostgreSQL (microseconds and the time zone);
//  - restore() writes both back with one UPDATE (not by another call of setOwnerPassword, which would move updated_at and
//    delete the sessions), and removes the one session row the test made itself.
import { randomBytes } from 'node:crypto';
import type pg from 'pg';
// The core of the command that sets the owner's password. It is plain JavaScript without types, hence the ignore of the declaration.
// @ts-ignore
import { setOwnerPassword } from '../app_src/scripts/owner-set-password.mjs';

const setPasswordLikeTheServer: (pool: pg.Pool, password: string) => Promise<void> = setOwnerPassword;

type OwnerSnapshot = { passwordHash: string; updatedAt: string };

export class OwnerPasswordRows {
  private snapshot: OwnerSnapshot | undefined;
  private readonly ownSessions: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // Call it before the first change of the password.
  async begin(): Promise<void> {
    const foreign = await this.db.query("select left(token_hash, 8) as hash, expires_at::text as expires_at from sessions order by expires_at");
    if (foreign.rows.length > 0) {
      const list = foreign.rows.map((row) => `${row.hash}… (platí do ${row.expires_at})`).join(', ');
      throw new Error(`BLOKOVÁNO: v sessions jsou cizí řádky, změna hesla by je smazala: ${list}`);
    }
    this.snapshot = await this.readOwner();
  }

  private async readOwner(): Promise<OwnerSnapshot> {
    const result = await this.db.query('select password_hash, updated_at::text as updated_at from owner where id = 1');
    if (result.rows.length !== 1) throw new Error('the owner row is missing');
    return { passwordHash: result.rows[0].password_hash, updatedAt: result.rows[0].updated_at };
  }

  private requireBegun(): OwnerSnapshot {
    if (!this.snapshot) throw new Error('call begin() before the test changes the owner row, or the teardown cannot restore it');
    return this.snapshot;
  }

  // The stored value of the password now.
  async stored(): Promise<string> {
    return (await this.readOwner()).passwordHash;
  }

  // Sets the password through the core of the command. A password the command refuses ends as the error it throws.
  async set(password: string): Promise<void> {
    this.requireBegun();
    await setPasswordLikeTheServer(this.db, password);
  }

  // A session row of the test (its own random hash, valid for an hour, of the password version taken at begin()), so a test can
  // see that a refused change did not delete the sessions. Registered before it is written.
  async insertOwnSession(): Promise<string> {
    const snapshot = this.requireBegun();
    const hash = randomBytes(32).toString('hex');
    this.ownSessions.push(hash);
    await this.db.query("insert into sessions (token_hash, expires_at, password_set_at) values ($1, now() + interval '1 hour', $2::timestamptz)", [hash, snapshot.updatedAt]);
    return hash;
  }

  async sessionExists(hash: string): Promise<boolean> {
    const result = await this.db.query('select 1 from sessions where token_hash = $1', [hash]);
    return result.rows.length === 1;
  }

  // The teardown of the fixture, also when the test failed.
  async restore(): Promise<void> {
    try {
      if (this.snapshot) {
        const result = await this.db.query('update owner set password_hash = $1, updated_at = $2::timestamptz where id = 1', [this.snapshot.passwordHash, this.snapshot.updatedAt]);
        if (result.rowCount !== 1) throw new Error('the owner row could not be restored');
      }
    } finally {
      if (this.ownSessions.length > 0) await this.db.query('delete from sessions where token_hash = any($1::text[])', [this.ownSessions]);
    }
  }
}
