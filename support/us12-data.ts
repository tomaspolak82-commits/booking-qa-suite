// The database side of the batches US-12: what a booking written or edited by the owner looks like in the tables, the cards of the card
// file and the audit records that go with it, and the cleanup of everything the owner's forms wrote for a test
// (docs/test-cases/US-12-rucni-zapis-nove-rezervace.md, "Uložení (Du)" and "Úklid").
// The audit records are never deleted (support/audit.ts); a test compares counts with the state before and looks at its own entity.
import { randomUUID } from 'node:crypto';
import type pg from 'pg';

export type BookingRow = {
  id: string;
  status: string;
  source: string;
  version: number;
  clientId: string | null;
  location: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string | null;
  addressLength: number | null;
  note: string | null;
  serviceId: string;
  serviceName: string;
  durationMinutes: number;
  priceCzk: number;
  startsAtMs: number;
  endsAtMs: number;
};

export type CardRow = { id: string; name: string; phone: string; address: string | null };
export type AuditRow = { id: number; action: string; actor: string; entityId: string; before: Record<string, string> | null; after: Record<string, string> | null };

const BOOKING_SQL = `select id, status, source, version, client_id, location, customer_name, customer_phone, customer_address,
       char_length(customer_address) as address_length, note, service_id, service_name, service_duration_minutes, service_price_czk,
       (extract(epoch from starts_at) * 1000)::bigint::text as starts_ms, (extract(epoch from ends_at) * 1000)::bigint::text as ends_ms
  from bookings`;

function toBooking(row: Record<string, unknown>): BookingRow {
  return {
    id: String(row.id),
    status: String(row.status),
    source: String(row.source),
    version: Number(row.version),
    clientId: row.client_id === null ? null : String(row.client_id),
    location: String(row.location),
    customerName: String(row.customer_name),
    customerPhone: String(row.customer_phone),
    customerAddress: row.customer_address === null ? null : String(row.customer_address),
    addressLength: row.address_length === null ? null : Number(row.address_length),
    note: row.note === null ? null : String(row.note),
    serviceId: String(row.service_id),
    serviceName: String(row.service_name),
    durationMinutes: Number(row.service_duration_minutes),
    priceCzk: Number(row.service_price_czk),
    startsAtMs: Number(row.starts_ms),
    endsAtMs: Number(row.ends_ms),
  };
}

export class Us12Data {
  private readonly names: string[] = [];
  private readonly phones: string[] = [];
  private readonly submissionIds: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // Call before the form is sent, so a failing test still cleans up: the name of the booking and the phone of its card.
  track(customerName: string, storedPhone?: string): void {
    this.names.push(customerName);
    if (storedPhone !== undefined) this.phones.push(storedPhone);
  }

  async bookingsNamed(customerName: string): Promise<BookingRow[]> {
    const result = await this.db.query(`${BOOKING_SQL} where customer_name = $1 order by starts_at`, [customerName]);
    return result.rows.map(toBooking);
  }

  // The one booking with this name; none or more than one stops the test with a clear message.
  async onlyBookingNamed(customerName: string): Promise<BookingRow> {
    const rows = await this.bookingsNamed(customerName);
    if (rows.length !== 1) throw new Error(`expected one booking named ${customerName}, found ${rows.length}`);
    return rows[0];
  }

  async booking(bookingId: string): Promise<BookingRow> {
    const result = await this.db.query(`${BOOKING_SQL} where id = $1`, [bookingId]);
    if (result.rows.length !== 1) throw new Error(`booking ${bookingId} not found`);
    return toBooking(result.rows[0]);
  }

  async cardsNamed(name: string): Promise<CardRow[]> {
    const result = await this.db.query('select id, name, phone, address from clients where name = $1', [name]);
    return result.rows.map((row) => ({ id: row.id, name: row.name, phone: row.phone, address: row.address }));
  }

  async cardsWithPhone(storedPhone: string): Promise<CardRow[]> {
    const result = await this.db.query('select id, name, phone, address from clients where phone = $1', [storedPhone]);
    return result.rows.map((row) => ({ id: row.id, name: row.name, phone: row.phone, address: row.address }));
  }

  // Bookings of the web (source "web") of this phone that are not cancelled and have not ended.
  async openWebBookingsOfPhone(storedPhone: string): Promise<number> {
    const result = await this.db.query(
      "select count(*)::int as n from bookings where customer_phone = $1 and source = 'web' and status in ('pending', 'confirmed') and ends_at > now()",
      [storedPhone],
    );
    return result.rows[0].n;
  }

  // --- audit ---

  async auditCount(action: string): Promise<number> {
    const result = await this.db.query('select count(*)::int as n from audit_log where action = $1', [action]);
    return result.rows[0].n;
  }

  // The records about one entity (a booking or a card), oldest first.
  async auditOf(entityId: string): Promise<AuditRow[]> {
    const result = await this.db.query('select id, action, actor, entity_id, "before", "after" from audit_log where entity_id = $1 order by id', [entityId]);
    return result.rows.map((row) => ({ id: row.id, action: row.action, actor: row.actor, entityId: row.entity_id, before: row.before, after: row.after }));
  }

  // The highest id of audit_log now: the records of the test are the ones above it.
  async auditMark(): Promise<number> {
    const result = await this.db.query('select coalesce(max(id), 0)::int as id from audit_log');
    return result.rows[0].id;
  }

  // Records about one entity written after the mark.
  async auditAfter(mark: number, entityId: string): Promise<AuditRow[]> {
    return (await this.auditOf(entityId)).filter((row) => row.id > mark);
  }

  // --- the protection tables ---

  async altchaUsedCount(): Promise<number> {
    const result = await this.db.query('select count(*)::int as n from altcha_used_challenges');
    return result.rows[0].n;
  }

  async submissionsTotal(): Promise<number> {
    const result = await this.db.query('select count(*)::int as n from booking_submissions');
    return result.rows[0].n;
  }

  // `count` rows of the counter of saved bookings for this client address, saved `minutesAgo` minutes ago. Their ids are kept for the cleanup.
  async insertSubmissions(clientAddress: string, count: number, minutesAgo: number): Promise<void> {
    for (let index = 0; index < count; index += 1) {
      const id = randomUUID();
      // Registered before the insert, so a row that got in is removed even when the insert reports an error.
      this.submissionIds.push(id);
      await this.db.query("insert into booking_submissions (id, client_key, saved_at) values ($1, $2, now() - make_interval(mins => $3::int))", [id, clientAddress, minutesAgo]);
    }
  }

  async submissionsOfAddress(clientAddress: string): Promise<number> {
    const result = await this.db.query('select count(*)::int as n from booking_submissions where client_key = $1', [clientAddress]);
    return result.rows[0].n;
  }

  // Bookings first (a card cannot be deleted while a booking points to it), then the cards the owner's form made (their names are the
  // names of the bookings, their phones the phones the test registered), then the rows of the counter the test wrote.
  async removeAll(): Promise<void> {
    if (this.names.length > 0) await this.db.query('delete from bookings where customer_name = any($1::text[])', [this.names]);
    if (this.names.length > 0 || this.phones.length > 0) {
      await this.db.query('delete from clients where name = any($1::text[]) or phone = any($2::text[])', [this.names, this.phones]);
    }
    if (this.submissionIds.length > 0) await this.db.query('delete from booking_submissions where id = any($1::uuid[])', [this.submissionIds]);
    this.names.length = 0;
    this.phones.length = 0;
    this.submissionIds.length = 0;
  }
}
