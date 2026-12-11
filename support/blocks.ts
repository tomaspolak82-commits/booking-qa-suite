// Blocks of time written straight into the _test database as a precondition of a test (not the behaviour under test;
// the owner's own way of blocking belongs to US-10 and US-13). Every block the test wrote is removed afterwards.
import { randomUUID } from 'node:crypto';
import type pg from 'pg';

export type StoredBlock = { startsOnDay: string; from: string; to: string };

export class TestBlocks {
  private readonly created: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // `from` and `to` are Prague "HH:MM" of the day `isoDay` ("YYYY-MM-DD"); the table needs `to` after `from`.
  async insert(input: { isoDay: string; from: string; to: string }): Promise<string> {
    const id = randomUUID();
    this.created.push(id);
    await this.db.query(
      `insert into blocks (id, starts_at, ends_at)
       values ($1, ($2::date + $3::time) at time zone 'Europe/Prague', ($2::date + $4::time) at time zone 'Europe/Prague')`,
      [id, input.isoDay, input.from, input.to],
    );
    return id;
  }

  // The blocks that touch the Prague day `isoDay`, by their start.
  async onDay(isoDay: string): Promise<StoredBlock[]> {
    const result = await this.db.query(
      `select to_char(starts_at at time zone 'Europe/Prague', 'YYYY-MM-DD') as starts_on_day,
              to_char(starts_at at time zone 'Europe/Prague', 'HH24:MI') as from_time,
              to_char(ends_at at time zone 'Europe/Prague', 'HH24:MI') as to_time
         from blocks
        where starts_at < ($1::date + 1)::timestamp at time zone 'Europe/Prague'
          and ends_at > $1::date::timestamp at time zone 'Europe/Prague'
        order by starts_at`,
      [isoDay],
    );
    return result.rows.map((row) => ({ startsOnDay: row.starts_on_day, from: row.from_time, to: row.to_time }));
  }

  async removeCreated(): Promise<void> {
    if (this.created.length === 0) return;
    await this.db.query('delete from blocks where id = any($1::uuid[])', [this.created]);
    this.created.length = 0;
  }
}
