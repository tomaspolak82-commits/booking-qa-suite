// Data of the batch US-10 (confirming and cancelling) written straight into the database as a precondition and read back as proof
// (docs/test-cases/US-10-potvrzeni-a-zruseni.md, "Pro automatizaci": "Data", "Co dokazuje uložení", "Úklid").
// Cleanup (fixture confirmData in support/us10-confirm-fixtures.ts), also when the test fails, only own rows: bookings first (a booking
// points to a card), then the cards the confirmation made (found by the unique phone and name of the own bookings), then the audit rows
// of the own bookings and cards. The audit rows are deleted by the owner of the database; the application's role cannot.
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { HOME_ADDRESS } from '../data/us10-confirm';
import { uniquePhone } from './phones';
import { uniqueName, type PreparedService } from './services';

export type BookingRow = {
  id: string;
  status: string;
  cancelledBy: string | null;
  version: number;
  note: string | null;
  customerName: string;
  customerPhone: string;
  customerAddress: string | null;
  location: string;
  // Prague "HH:MM".
  startsAtTime: string;
  endsAtTime: string;
};

export type AuditRecord = {
  id: string;
  action: string;
  actor: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
};

export type NewBooking = { id: string; name: string; phone: string; address: string | null };

export class Us10ConfirmData {
  private readonly bookingIds: string[] = [];
  private readonly names: string[] = [];
  private readonly phones: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // A booking of the test written into the table (the table's own checks apply). The name and the phone are unique unless given; both
  // are registered for the cleanup first, so also the card that a confirmation makes from them is found. A cancelled booking is
  // written as cancelled by `cancelledBy` (the table's check bookings_cancelled_by_with_status), by the owner when it is left out.
  async addBooking(input: {
    service: PreparedService;
    isoDay: string;
    from: string;
    to: string;
    status: 'pending' | 'confirmed' | 'cancelled';
    location?: 'studio' | 'client_home';
    address?: string;
    note?: string;
    cancelledBy?: 'client' | 'owner';
    name?: string;
    phone?: string;
  }): Promise<NewBooking> {
    const id = randomUUID();
    const name = input.name ?? uniqueName('QA Rezervace');
    const phone = input.phone ?? uniquePhone();
    const location = input.location ?? 'studio';
    const address = location === 'client_home' ? (input.address ?? HOME_ADDRESS) : null;
    const cancelledBy = input.status === 'cancelled' ? (input.cancelledBy ?? 'owner') : null;
    // Registered before the insert, so a row that got in is removed even when the insert reports an error.
    this.bookingIds.push(id);
    this.names.push(name);
    this.phones.push(phone);
    await this.db.query(
      `insert into bookings (id, service_id, starts_at, ends_at, customer_name, customer_phone, customer_address, note, status, cancelled_by,
                             form_token, location, service_name, service_duration_minutes, service_price_czk)
       values ($1, $2, ($3::date + $4::time) at time zone 'Europe/Prague', ($3::date + $5::time) at time zone 'Europe/Prague',
               $6, $7, $8, $9, $10::text, $11::text, $12, $13, $14, $15::int, $16::int)`,
      [
        id,
        input.service.id,
        input.isoDay,
        input.from,
        input.to,
        name,
        phone,
        address,
        input.note ?? null,
        input.status,
        cancelledBy,
        randomUUID(),
        location,
        input.service.name,
        input.service.durationMinutes,
        input.service.priceCzk,
      ],
    );
    return { id, name, phone, address };
  }

  // The row of a booking, or undefined when there is none (a deleted booking).
  async find(bookingId: string): Promise<BookingRow | undefined> {
    const result = await this.db.query(
      `select id, status, cancelled_by, version, note, customer_name, customer_phone, customer_address, location,
              to_char(starts_at at time zone 'Europe/Prague', 'HH24:MI') as starts_at_time,
              to_char(ends_at at time zone 'Europe/Prague', 'HH24:MI') as ends_at_time
         from bookings where id = $1`,
      [bookingId],
    );
    if (result.rows.length === 0) return undefined;
    const row = result.rows[0];
    return {
      id: row.id,
      status: row.status,
      cancelledBy: row.cancelled_by,
      version: row.version,
      note: row.note,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      customerAddress: row.customer_address,
      location: row.location,
      startsAtTime: row.starts_at_time,
      endsAtTime: row.ends_at_time,
    };
  }

  // The row of a booking that must exist; a missing row is an error of the test (or of the application), never an empty value.
  async row(bookingId: string): Promise<BookingRow> {
    const found = await this.find(bookingId);
    if (!found) throw new Error(`the booking ${bookingId} is not in the database`);
    return found;
  }

  // The audit records of one booking in the order they were written (by id; occurred_at is the start of the transaction, so it
  // does not tell the order).
  async audit(bookingId: string): Promise<AuditRecord[]> {
    const result = await this.db.query(
      `select id::text as id, action, actor, "before" as before_values, "after" as after_values from audit_log where entity_id = $1 order by id`,
      [bookingId],
    );
    return result.rows.map((row) => ({ id: row.id, action: row.action, actor: row.actor, before: row.before_values, after: row.after_values }));
  }

  // The row and the audit records together, so a test compares two moments of the same booking with one check.
  async snapshot(bookingId: string): Promise<{ row: BookingRow; audit: AuditRecord[] }> {
    return { row: await this.row(bookingId), audit: await this.audit(bookingId) };
  }

  // The start of TC-10-32: the booking was cancelled straight in the table, which does not change its version. A version that
  // differs from the one on the old pages means the preparation failed (BLOKOVÁNO), not that the application is wrong.
  async requireVersion(bookingId: string, version: number): Promise<void> {
    const row = await this.row(bookingId);
    if (row.version !== version) throw new Error(`BLOKOVÁNO: the booking ${bookingId} has version ${row.version}, the preparation needs ${version}`);
  }

  async removeAll(): Promise<void> {
    const cards = await this.db.query('select id from clients where phone = any($1::text[]) or name = any($2::text[])', [this.phones, this.names]);
    const cardIds: string[] = cards.rows.map((row) => row.id);
    const found = await this.db.query('select id from bookings where id = any($1::uuid[]) or customer_name = any($2::text[]) or client_id = any($3::uuid[])', [
      this.bookingIds,
      this.names,
      cardIds,
    ]);
    const allBookingIds = [...new Set([...this.bookingIds, ...found.rows.map((row) => row.id as string)])];
    try {
      await this.db.query('delete from bookings where id = any($1::uuid[])', [allBookingIds]);
      await this.db.query('delete from clients where id = any($1::uuid[])', [cardIds]);
    } finally {
      // The records of a booking the test deleted are still there (the id is known from the test, not from the table).
      await this.db.query('delete from audit_log where entity_id = any($1::text[])', [[...allBookingIds, ...cardIds]]);
      this.bookingIds.length = 0;
      this.names.length = 0;
      this.phones.length = 0;
    }
  }
}
