// Data of the batch US-16 written straight into the database as a precondition (cards of the card file, bookings with or without a card)
// and read back as proof (docs/test-cases/US-16-prirazeni-rezervace-ke-klientovi.md, "Data", "Uložení", "Úklid").
// Cleanup (fixture assignData in support/us16-fixtures.ts), also when the test fails, only own rows: bookings first (a booking points to a
// card, bookings_client_id_clients_id_fk), then the cards, then the audit rows of the own bookings and cards. Never a bulk delete.
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { uniquePhone } from './phones';
import { uniqueName, type PreparedService } from './services';

export type CardRow = { id: string; name: string; phone: string; address: string | null; version: number };
export type BookingRow = {
  id: string;
  status: string;
  version: number;
  clientId: string | null;
  note: string | null;
  customerName: string;
  customerPhone: string;
  customerAddress: string | null;
  cancelledBy: string | null;
};
export type AuditRow = { id: number; action: string; actor: string; before: Record<string, string> | null; after: Record<string, string> | null };

// The label of an option of a client in the choice (the attribute label of the option, client-select.tsx).
export const cardLabel = (card: { name: string; phone: string }): string => `${card.name} · ${card.phone}`;

export class Us16Data {
  private readonly cardIds: string[] = [];
  private readonly bookingIds: string[] = [];
  private readonly bookingNames: string[] = [];
  private readonly cardPhones: string[] = [];
  private readonly cardNames: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // --- registration for the cleanup: call before the application writes something ---

  trackBookingName(name: string): void {
    this.bookingNames.push(name);
  }

  // Cards the application makes (confirming, assigning, writing by hand) are found by the unique phone or name of the booking.
  trackCardPhone(phone: string): void {
    this.cardPhones.push(phone);
  }

  trackCardName(name: string): void {
    this.cardNames.push(name);
  }

  // --- cards ---

  async createCard(input: { name?: string; phone?: string; address?: string | null } = {}): Promise<CardRow> {
    const card = { id: randomUUID(), name: input.name ?? uniqueName('QA Klient'), phone: input.phone ?? uniquePhone(), address: input.address ?? null, version: 1 };
    // Registered before the insert, so a row that got in is removed even when the insert reports an error.
    this.cardIds.push(card.id);
    await this.db.query('insert into clients (id, name, phone, address) values ($1, $2, $3, $4)', [card.id, card.name, card.phone, card.address]);
    return card;
  }

  async card(id: string): Promise<CardRow> {
    const result = await this.db.query('select id, name, phone, address, version from clients where id = $1', [id]);
    if (result.rows.length !== 1) throw new Error(`the card ${id} is not in the database`);
    return result.rows[0];
  }

  async cardsByPhone(phone: string): Promise<CardRow[]> {
    const result = await this.db.query('select id, name, phone, address, version from clients where phone = $1 order by created_at, id', [phone]);
    return result.rows;
  }

  async cardsByName(name: string): Promise<CardRow[]> {
    const result = await this.db.query('select id, name, phone, address, version from clients where name = $1 order by created_at, id', [name]);
    return result.rows;
  }

  async bookingsOfCard(clientId: string): Promise<string[]> {
    const result = await this.db.query('select id from bookings where client_id = $1', [clientId]);
    return result.rows.map((row) => row.id);
  }

  // --- bookings ---

  // A booking of the test written into the table; `clientId` null for a booking without a card. Name and phone unique unless given.
  async addBooking(input: {
    service: PreparedService;
    isoDay: string;
    from: string;
    to: string;
    status: 'pending' | 'confirmed' | 'cancelled';
    location?: 'studio' | 'client_home';
    address?: string | null;
    name?: string;
    phone?: string;
    clientId?: string | null;
  }): Promise<{ id: string; name: string; phone: string; address: string | null }> {
    const id = randomUUID();
    const name = input.name ?? uniqueName('QA Rezervace');
    const phone = input.phone ?? uniquePhone();
    const location = input.location ?? 'studio';
    const address = location === 'client_home' ? (input.address ?? 'Dlouhá 12, Praha') : null;
    this.bookingIds.push(id);
    this.bookingNames.push(name);
    await this.db.query(
      `insert into bookings (id, service_id, starts_at, ends_at, customer_name, customer_phone, customer_address, note, status, cancelled_by,
                             form_token, location, service_name, service_duration_minutes, service_price_czk, client_id)
       values ($1, $2, ($3::date + $4::time) at time zone 'Europe/Prague', ($3::date + $5::time) at time zone 'Europe/Prague',
               $6, $7, $8, null, $9::text, case when $9::text = 'cancelled' then 'owner' else null end,
               $10, $11, $12, $13::int, $14::int, $15)`,
      [
        id,
        input.service.id,
        input.isoDay,
        input.from,
        input.to,
        name,
        phone,
        address,
        input.status,
        randomUUID(),
        location,
        input.service.name,
        input.service.durationMinutes,
        input.service.priceCzk,
        input.clientId ?? null,
      ],
    );
    return { id, name, phone, address };
  }

  async booking(id: string): Promise<BookingRow> {
    const result = await this.db.query(
      `select id, status, version, client_id, note, customer_name, customer_phone, customer_address, cancelled_by from bookings where id = $1`,
      [id],
    );
    if (result.rows.length !== 1) throw new Error(`the booking ${id} is not in the database`);
    return this.toBooking(result.rows[0]);
  }

  async bookingsByName(name: string): Promise<BookingRow[]> {
    const result = await this.db.query(
      `select id, status, version, client_id, note, customer_name, customer_phone, customer_address, cancelled_by
         from bookings where customer_name = $1`,
      [name],
    );
    return result.rows.map((row) => this.toBooking(row));
  }

  private toBooking(row: Record<string, unknown>): BookingRow {
    return {
      id: row.id as string,
      status: row.status as string,
      version: row.version as number,
      clientId: row.client_id as string | null,
      note: row.note as string | null,
      customerName: row.customer_name as string,
      customerPhone: row.customer_phone as string,
      customerAddress: row.customer_address as string | null,
      cancelledBy: row.cancelled_by as string | null,
    };
  }

  // --- audit (read by the entity, oldest first) ---

  async audit(entityId: string): Promise<AuditRow[]> {
    const result = await this.db.query('select id, action, actor, before, after from audit_log where entity_id = $1 order by id', [entityId]);
    return result.rows;
  }

  async auditActions(entityId: string, action: string): Promise<AuditRow[]> {
    return (await this.audit(entityId)).filter((row) => row.action === action);
  }

  // All rows of one action in the whole log (the rows of other tests are there too, so a test compares a difference).
  async auditCount(action: string): Promise<number> {
    const result = await this.db.query('select count(*)::int as n from audit_log where action = $1', [action]);
    return result.rows[0].n;
  }

  async removeAll(): Promise<void> {
    const foundCards = await this.db.query('select id from clients where phone = any($1::text[]) or name = any($2::text[]) or id = any($3::uuid[])', [
      this.cardPhones,
      this.cardNames,
      this.cardIds,
    ]);
    const cardIds: string[] = foundCards.rows.map((row) => row.id);
    const foundBookings = await this.db.query('select id from bookings where id = any($1::uuid[]) or customer_name = any($2::text[]) or client_id = any($3::uuid[])', [
      this.bookingIds,
      this.bookingNames,
      cardIds,
    ]);
    const bookingIds: string[] = foundBookings.rows.map((row) => row.id);
    try {
      await this.db.query('delete from bookings where id = any($1::uuid[])', [bookingIds]);
      await this.db.query('delete from clients where id = any($1::uuid[])', [cardIds]);
    } finally {
      await this.db.query('delete from audit_log where entity_id = any($1::text[])', [[...bookingIds, ...cardIds]]);
      for (const list of [this.cardIds, this.bookingIds, this.bookingNames, this.cardPhones, this.cardNames]) list.length = 0;
    }
  }
}
