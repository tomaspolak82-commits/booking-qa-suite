// Direct writes and reads of the batch TK-04 (docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md, "Společné"): the
// database is asked to refuse a booking, a block or the deletion of a service, with no application between. The bookings are
// written by testBookings.insertOccupying (support/bookings.ts); here are the blocks, the entry checks, the reads and the
// connection that works under the role of the application. A write the database refuses rejects with the error of `pg`
// (`code`, `constraint`); a test compares it with expect(...).rejects, so there is no catch anywhere.
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { HOME_ADDRESS, RUNTIME_ROLE } from '../data/tk04';
import { uniquePhone } from './phones';
import { type PreparedService, uniqueName } from './services';

// The values of one booking written straight into the table (for testBookings.insertOccupying): the client has a name and a phone of
// its own, a booking at the client's home has a valid address, one at the studio none. `from` and `to` are Prague "HH:MM" of `isoDay`.
export function directBooking(
  service: PreparedService,
  isoDay: string,
  from: string,
  to: string,
  status: 'pending' | 'confirmed' | 'cancelled',
  location: 'studio' | 'client_home' = 'studio',
) {
  return {
    service,
    isoDay,
    from,
    to,
    status,
    location,
    address: location === 'client_home' ? HOME_ADDRESS : null,
    customerName: uniqueName('QA Zapis'),
    customerPhone: uniquePhone(),
  };
}

// A day and a Prague "HH:MM" on it.
export type DayTime = { isoDay: string; time: string };

// Blocks the test wrote, found by their id and removed afterwards, also when a write was refused or the test failed.
export class Tk04Blocks {
  private readonly ids: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // One block from `start` to `end` (the end may be on another day). The id is registered before the write, so a block that
  // got in by mistake is removed. Resolves with the id; rejects with the database error when the table refuses the block.
  async write(start: DayTime, end: DayTime): Promise<string> {
    const id = randomUUID();
    this.ids.push(id);
    await this.db.query(
      `insert into blocks (id, starts_at, ends_at)
       values ($1, ($2::date + $3::time) at time zone 'Europe/Prague', ($4::date + $5::time) at time zone 'Europe/Prague')`,
      [id, start.isoDay, start.time, end.isoDay, end.time],
    );
    return id;
  }

  // The ids of the blocks that have exactly this start and this end (any block, not only the ones of the test).
  async idsWithTimes(start: DayTime, end: DayTime): Promise<string[]> {
    const result = await this.db.query(
      `select id from blocks
        where starts_at = ($1::date + $2::time) at time zone 'Europe/Prague' and ends_at = ($3::date + $4::time) at time zone 'Europe/Prague'
        order by id`,
      [start.isoDay, start.time, end.isoDay, end.time],
    );
    return result.rows.map((row) => row.id as string);
  }

  async removeAll(): Promise<void> {
    if (this.ids.length === 0) return;
    await this.db.query('delete from blocks where id = any($1::uuid[])', [this.ids]);
    this.ids.length = 0;
  }
}

// BLOKOVÁNO when a block with one of these times is already in the table (the table has no uniqueness, so a leftover would be
// counted as the test's own).
export async function requireNoBlocksWithTimes(blocks: Tk04Blocks, pairs: { start: DayTime; end: DayTime }[]): Promise<void> {
  const found: string[] = [];
  for (const pair of pairs) found.push(...(await blocks.idsWithTimes(pair.start, pair.end)));
  if (found.length > 0) throw new Error(`BLOKOVÁNO: v použitém čase je cizí blokace: ${found.join(', ')}`);
}

// BLOKOVÁNO when a booking that is not cancelled overlaps this range of the day (the database guards the overlap over the whole
// table, so a foreign booking in the range would change the result; docs/test-cases, "Sdílená tabulka"). `from` and `to` are Prague "HH:MM".
export async function requireNoOpenBookingIn(db: pg.Pool, isoDay: string, from: string, to: string): Promise<void> {
  const ids = await openBookingIdsIn(db, isoDay, from, to);
  if (ids.length > 0) throw new Error(`BLOKOVÁNO: v použitém čase je cizí rezervace: ${ids.join(', ')}`);
}

// The ids of the bookings that are not cancelled and overlap the range `from` to `to` of the day (any client).
export async function openBookingIdsIn(db: pg.Pool, isoDay: string, from: string, to: string): Promise<string[]> {
  const result = await db.query(
    `select id from bookings
      where status <> 'cancelled'
        and starts_at < ($1::date + $3::time) at time zone 'Europe/Prague' and ends_at > ($1::date + $2::time) at time zone 'Europe/Prague'
      order by starts_at, id`,
    [isoDay, from, to],
  );
  return result.rows.map((row) => row.id as string);
}

// The ids of the bookings in any state that start exactly at this Prague time of this day (any client).
export async function idsStartingAt(db: pg.Pool, isoDay: string, time: string): Promise<string[]> {
  const result = await db.query(`select id from bookings where starts_at = ($1::date + $2::time) at time zone 'Europe/Prague' order by id`, [isoDay, time]);
  return result.rows.map((row) => row.id as string);
}

// The service as the table has it now, or undefined when it is not there.
export async function serviceRow(db: pg.Pool, serviceId: string): Promise<{ id: string; name: string } | undefined> {
  const result = await db.query('select id, name from services where id = $1', [serviceId]);
  return result.rows[0] as { id: string; name: string } | undefined;
}

// Opens a connection of its own as the owner, starts a transaction and switches it to the role of the application
// (SET LOCAL ROLE massage_runtime; the owner is a member of the role). `work` gets the connection under that role. A refusal of the
// switch with the code 42501 (no right) is BLOKOVÁNO; any other error of the switch is a failure of the test. The transaction is
// always cancelled and the connection ended in `finally`, so an open transaction never keeps a lock; `commit` finishes it with COMMIT
// first (only TC-04-75 needs the deletion to stay).
export async function underRuntimeRole<T>(connectionString: string, work: (client: pg.Client) => Promise<T>, finish: 'commit' | 'rollback'): Promise<T> {
  const client = new pg.Client({ connectionString });
  let connected = false;
  try {
    await client.connect();
    connected = true;
    await client.query('begin');
    const switched = await client.query(`set local role ${RUNTIME_ROLE}`).then(
      () => undefined,
      (error: unknown) => error,
    );
    if (switched !== undefined) {
      if (switched instanceof pg.DatabaseError && switched.code === '42501') {
        throw new Error(`BLOKOVÁNO: role ${RUNTIME_ROLE} není pro vlastníka dostupná (${switched.message})`);
      }
      throw switched;
    }
    const done = await work(client);
    if (finish === 'commit') await client.query('commit');
    return done;
  } finally {
    try {
      if (connected) await client.query('rollback');
    } finally {
      await client.end();
    }
  }
}

// Who the connection is now (current_user), to prove the switch of the role happened.
export async function currentUserOf(client: pg.Client): Promise<string> {
  const result = await client.query('select current_user as name');
  return result.rows[0].name as string;
}

// What the deletion of a service on a connection came to: the number of deleted rows, or the error of the database (its SQLSTATE
// and the name of the constraint). An error that is not an error of the database is thrown, never turned into a result.
export type DeleteOutcome = { deleted: number } | { refused: { code: string; constraint: string } };

export async function deleteServiceOn(client: pg.Client, serviceId: string): Promise<DeleteOutcome> {
  return client.query('delete from services where id = $1', [serviceId]).then(
    (result): DeleteOutcome => {
      if (result.rowCount === null) throw new Error('the database did not report how many rows the deletion changed');
      return { deleted: result.rowCount };
    },
    (error: unknown): DeleteOutcome => {
      if (!(error instanceof pg.DatabaseError)) throw error;
      return { refused: { code: String(error.code), constraint: String(error.constraint) } };
    },
  );
}
