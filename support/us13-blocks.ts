// The blocks the owner writes through the form (batch US-13-zapis-a-ucinek-blokace) as seen from the database, and the audit records of
// blocks. The test never writes a block itself here: it only notes which rows exist before an action (mark), finds what the action added in
// the whole table (added) and, after the test, removes every row that was not there when the test started, also when the test failed.
// The database booking_qa_test belongs to this suite alone and runs one worker, so a new row is always the test's own (docs/test-cases/
// US-13-zapis-a-ucinek-blokace.md, "Výchozí stav a úklid"). The audit table is never cleaned: it is read by the id of the block.
import type pg from 'pg';

// A block as the database holds it, both ends in Prague time as "YYYY-MM-DD HH:MM".
export type BlockRow = { id: string; startsAt: string; endsAt: string };

export type AuditRow = {
  action: string;
  actor: string;
  before: Record<string, string> | null;
  after: Record<string, string> | null;
};

const PRAGUE_STAMP = `'YYYY-MM-DD HH24:MI'`;

export class Us13Blocks {
  private marked: Set<string>;

  private constructor(
    private readonly db: pg.Pool,
    private readonly firstIds: Set<string>,
  ) {
    this.marked = new Set(firstIds);
  }

  // Reads the ids of all blocks as they are at the start of the test.
  static async begin(db: pg.Pool): Promise<Us13Blocks> {
    return new Us13Blocks(db, await Us13Blocks.allIds(db));
  }

  private static async allIds(db: pg.Pool): Promise<Set<string>> {
    const result = await db.query('select id::text as id from blocks');
    return new Set(result.rows.map((row) => row.id as string));
  }

  // Notes the ids of all blocks now; `added` then lists what came after this call.
  async mark(): Promise<void> {
    this.marked = await Us13Blocks.allIds(this.db);
  }

  // Blocks in the whole table that were not there at the last mark, by start and end.
  async added(): Promise<BlockRow[]> {
    const result = await this.db.query(
      `select id::text as id,
              to_char(starts_at at time zone 'Europe/Prague', ${PRAGUE_STAMP}) as starts_at,
              to_char(ends_at at time zone 'Europe/Prague', ${PRAGUE_STAMP}) as ends_at
         from blocks where id <> all($1::uuid[]) order by blocks.starts_at, blocks.ends_at`,
      [[...this.marked]],
    );
    return result.rows.map((row) => ({ id: row.id, startsAt: row.starts_at, endsAt: row.ends_at }));
  }

  // The cleanup of the fixture: every row that was not there when the test started.
  async removeAdded(): Promise<void> {
    await this.db.query('delete from blocks where id <> all($1::uuid[])', [[...this.firstIds]]);
  }

  async exists(id: string): Promise<boolean> {
    const result = await this.db.query('select 1 from blocks where id = $1::uuid', [id]);
    return result.rows.length === 1;
  }

  // The length of the block in minutes, as PostgreSQL counts it (a real length, not the difference of two wall clock times).
  async lengthMinutes(id: string): Promise<number> {
    const result = await this.db.query('select (extract(epoch from ends_at - starts_at) / 60)::float8 as minutes from blocks where id = $1::uuid', [id]);
    if (result.rows.length !== 1) throw new Error(`block ${id} not found`);
    return result.rows[0].minutes;
  }

  // Whether the block runs from the Prague midnight of `isoDay` to the Prague midnight of the next day, and how many hours that is
  // (24, or 23 and 25 on the days of the clock change); PostgreSQL computes the midnights.
  async wholeDay(id: string, isoDay: string): Promise<{ startsAtMidnight: boolean; endsAtNextMidnight: boolean; hours: number }> {
    const result = await this.db.query(
      `select starts_at = $2::date::timestamp at time zone 'Europe/Prague' as starts_at_midnight,
              ends_at = ($2::date + 1)::timestamp at time zone 'Europe/Prague' as ends_at_next_midnight,
              (extract(epoch from ends_at - starts_at) / 3600)::float8 as hours
         from blocks where id = $1::uuid`,
      [id, isoDay],
    );
    if (result.rows.length !== 1) throw new Error(`block ${id} not found`);
    const row = result.rows[0];
    return { startsAtMidnight: row.starts_at_midnight, endsAtNextMidnight: row.ends_at_next_midnight, hours: row.hours };
  }

  // The start and the end as UTC instants in the text form the audit record keeps (ISO 8601 with milliseconds and Z).
  async isoInstants(id: string): Promise<{ startsAt: string; endsAt: string }> {
    const result = await this.db.query(
      `select to_char(starts_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as starts_at,
              to_char(ends_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as ends_at
         from blocks where id = $1::uuid`,
      [id],
    );
    if (result.rows.length !== 1) throw new Error(`block ${id} not found`);
    return { startsAt: result.rows[0].starts_at, endsAt: result.rows[0].ends_at };
  }

  // --- audit ---

  // All records of one action in the table (any block); a test compares a difference before and after.
  async auditCount(action: 'block.created' | 'block.removed'): Promise<number> {
    const result = await this.db.query('select count(*)::int as n from audit_log where action = $1', [action]);
    return result.rows[0].n;
  }

  // The records of one block, in the order they were written.
  async auditOf(blockId: string): Promise<AuditRow[]> {
    const result = await this.db.query('select action, actor, before, after from audit_log where entity_id = $1 order by id', [blockId]);
    return result.rows.map((row) => ({ action: row.action, actor: row.actor, before: row.before, after: row.after }));
  }
}
