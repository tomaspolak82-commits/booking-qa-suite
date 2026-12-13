// The database side of the batch US-13 "upozornění na dotčené rezervace" (docs/test-cases/US-13-upozorneni-na-dotcene-rezervace.md, "Pro automatizaci"):
// the bookings the test writes as a precondition (by id, so a test that changes a name still cleans up), the whole row of a booking as evidence
// that nothing changed, the blocks the owner's form wrote (new ids across the whole table) and the audit counts. Nothing here is a locator and
// nothing asserts: the tests compare what these functions return.
// The audit log is never cleaned (support/audit.ts); a test compares counts with the state before it.
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import type { PreparedService } from './services';

export type NoticeBooking = {
  service: PreparedService;
  isoDay: string;
  // Prague "HH:MM" of the same day.
  from: string;
  to: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  // Needed (and only allowed) for a cancelled booking.
  cancelledBy?: 'client' | 'owner';
  customerName: string;
  customerPhone: string;
  note: string;
};

// One block as the database keeps it, read as Prague time.
export type NoticeBlock = { id: string; startsOnDay: string; from: string; to: string; startsAtMs: number; endsAtMs: number };

// The whole row of a booking, every column (the JSON form of the row). Compared column by column with a later read of the same id.
export type BookingSnapshot = Record<string, unknown>;

export class NoticeData {
  private readonly bookingIds: string[] = [];
  private readonly blockIds: string[] = [];
  private blocksAtStart: Set<string> = new Set();

  constructor(private readonly db: pg.Pool) {}

  // Called by the fixture before the test writes anything: the blocks that are in the table now are not the test's.
  async rememberStart(): Promise<void> {
    this.blocksAtStart = await this.blockIds_();
  }

  // --- bookings the test writes (a precondition, not the behaviour under test) ---

  // A booking at the studio written straight into the table. The id is registered for cleanup before the write, so a row that got in is removed.
  async insertBooking(input: NoticeBooking): Promise<string> {
    if ((input.status === 'cancelled') !== (input.cancelledBy !== undefined)) {
      throw new Error('a cancelled booking needs cancelledBy and any other booking must not have it (bookings_cancelled_by_with_status)');
    }
    const id = randomUUID();
    this.bookingIds.push(id);
    await this.db.query(
      `insert into bookings (id, service_id, starts_at, ends_at, customer_name, customer_phone, customer_address, note, status, cancelled_by,
                             form_token, location, service_name, service_duration_minutes, service_price_czk)
       values ($1, $2, ($3::date + $4::time) at time zone 'Europe/Prague', ($3::date + $5::time) at time zone 'Europe/Prague',
               $6, $7, null, $8, $9::text, $10, $11, 'studio', $12, $13::int, $14::int)`,
      [
        id,
        input.service.id,
        input.isoDay,
        input.from,
        input.to,
        input.customerName,
        input.customerPhone,
        input.note,
        input.status,
        input.cancelledBy ?? null,
        randomUUID(),
        input.service.name,
        input.service.durationMinutes,
        input.service.priceCzk,
      ],
    );
    return id;
  }

  // The owner cancels a booking: status, cancelled_by and the version go up together, as the application writes it.
  async cancelByOwner(bookingId: string): Promise<void> {
    const result = await this.db.query(
      `update bookings set status = 'cancelled', cancelled_by = 'owner', version = version + 1 where id = $1 and status in ('pending', 'confirmed')`,
      [bookingId],
    );
    if (result.rowCount !== 1) throw new Error(`booking ${bookingId} not found or not open, nothing was cancelled`);
  }

  // The note is changed and the version goes up, as an edit of the booking would do it. Returns the version before and after.
  async changeNote(bookingId: string, note: string): Promise<{ before: number; after: number }> {
    const result = await this.db.query(
      `update bookings set note = $2, version = version + 1 where id = $1 returning version`,
      [bookingId, note],
    );
    if (result.rowCount !== 1) throw new Error(`booking ${bookingId} not found, nothing was changed`);
    const after = Number(result.rows[0].version);
    return { before: after - 1, after };
  }

  // The whole row of a booking (every column). A missing row is an error, never an empty answer.
  async snapshot(bookingId: string): Promise<BookingSnapshot> {
    const result = await this.db.query('select to_jsonb(b) as row from bookings b where id = $1', [bookingId]);
    if (result.rows.length !== 1) throw new Error(`booking ${bookingId} not found`);
    return result.rows[0].row as BookingSnapshot;
  }

  async snapshots(bookingIds: string[]): Promise<BookingSnapshot[]> {
    const rows: BookingSnapshot[] = [];
    for (const id of bookingIds) rows.push(await this.snapshot(id));
    return rows;
  }

  // The number of bookings in the day that are not cancelled and start in [from, to) of Prague time: the count before and after a swap.
  async openInRange(isoDay: string, from: string, to: string): Promise<number> {
    const result = await this.db.query(
      `select count(*)::int as n from bookings
        where status <> 'cancelled'
          and starts_at < ($1::date + $3::time) at time zone 'Europe/Prague'
          and ends_at > ($1::date + $2::time) at time zone 'Europe/Prague'`,
      [isoDay, from, to],
    );
    return result.rows[0].n;
  }

  // --- blocks ---

  private async blockIds_(): Promise<Set<string>> {
    const result = await this.db.query('select id from blocks');
    return new Set(result.rows.map((row) => String(row.id)));
  }

  // The ids of all blocks in the table now. Taken before an action of the owner; the blocks it wrote are then the new ids.
  async markBlocks(): Promise<Set<string>> {
    return this.blockIds_();
  }

  // The blocks that are new since the mark, anywhere in the table (not only on the day of the test), by their start. They are registered for cleanup.
  async newBlocksSince(mark: Set<string>): Promise<NoticeBlock[]> {
    const result = await this.db.query(
      `select id,
              to_char(starts_at at time zone 'Europe/Prague', 'YYYY-MM-DD') as starts_on_day,
              to_char(starts_at at time zone 'Europe/Prague', 'HH24:MI') as from_time,
              to_char(ends_at at time zone 'Europe/Prague', 'HH24:MI') as to_time,
              (extract(epoch from starts_at) * 1000)::bigint::text as starts_ms,
              (extract(epoch from ends_at) * 1000)::bigint::text as ends_ms
         from blocks order by starts_at, ends_at`,
    );
    const fresh = result.rows.filter((row) => !mark.has(String(row.id)));
    for (const row of fresh) {
      if (!this.blockIds.includes(String(row.id))) this.blockIds.push(String(row.id));
    }
    return fresh.map((row) => ({
      id: String(row.id),
      startsOnDay: row.starts_on_day,
      from: row.from_time,
      to: row.to_time,
      startsAtMs: Number(row.starts_ms),
      endsAtMs: Number(row.ends_ms),
    }));
  }

  // The instants of the Prague midnights that frame the day `isoDay` and the day after it, worked out by PostgreSQL (not by the application).
  async wholeDayInstants(isoDay: string): Promise<{ startsAtMs: number; endsAtMs: number }> {
    const result = await this.db.query(
      `select (extract(epoch from $1::date::timestamp at time zone 'Europe/Prague') * 1000)::bigint::text as starts_ms,
              (extract(epoch from ($1::date + 1)::timestamp at time zone 'Europe/Prague') * 1000)::bigint::text as ends_ms`,
      [isoDay],
    );
    return { startsAtMs: Number(result.rows[0].starts_ms), endsAtMs: Number(result.rows[0].ends_ms) };
  }

  // The test lifts a block it wrote itself (the preparation of TC-13-22 and TC-13-26).
  async removeBlock(blockId: string): Promise<void> {
    const result = await this.db.query('delete from blocks where id = $1', [blockId]);
    if (result.rowCount !== 1) throw new Error(`block ${blockId} not found, nothing was removed`);
  }

  // --- audit ---

  async auditCount(action: string): Promise<number> {
    const result = await this.db.query('select count(*)::int as n from audit_log where action = $1', [action]);
    return result.rows[0].n;
  }

  // The records about these bookings, of any action (a block over a booking must not write any).
  async auditCountOfBookings(bookingIds: string[]): Promise<number> {
    const result = await this.db.query('select count(*)::int as n from audit_log where entity_id = any($1::text[])', [bookingIds]);
    return result.rows[0].n;
  }

  // --- cleanup ---

  // Called by the fixture after the test, also when the test failed: the blocks the owner's form wrote (new since the start), then the
  // bookings the test wrote, both by id.
  async removeAll(): Promise<void> {
    const now = await this.db.query('select id from blocks');
    const fresh = now.rows.map((row) => String(row.id)).filter((id) => !this.blocksAtStart.has(id));
    const blocks = [...new Set([...this.blockIds, ...fresh])];
    if (blocks.length > 0) await this.db.query('delete from blocks where id = any($1::uuid[])', [blocks]);
    if (this.bookingIds.length > 0) await this.db.query('delete from bookings where id = any($1::uuid[])', [this.bookingIds]);
    this.blockIds.length = 0;
    this.bookingIds.length = 0;
  }
}
