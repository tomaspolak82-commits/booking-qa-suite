// Cards of the card file (tables clients, client_notes) and the bookings that point to them, written straight into the database as a
// precondition of the tests of the batches US-17 (docs/test-cases/US-17-karta-klienta.md, "Data" and "Úklid"). The stored values are
// read here too, so a test compares what the owner did with what the database holds, not only with what the page shows.
//
// Cleanup (fixture clientCards in support/client-fixtures.ts), also when the test fails: the bookings first (bookings.client_id has no
// cascade), then the notes, at last the cards. A booking is found by its id, by the card it points to and by the customer name the test
// registered (a booking the application wrote for a card of the test). The rows of audit_log are never deleted (support/audit.ts).
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { uniquePhone } from './phones';
import { uniqueName, type PreparedService } from './services';

export type CardValues = { name: string; phone: string; address: string | null };
export type CardRow = CardValues & { id: string; version: number };
export type NoteRow = { id: string; noteDate: string; text: string; version: number };
export type BookingStatus = 'pending' | 'confirmed' | 'cancelled';

export type AuditRow = { id: number; action: string; before: Record<string, string> | null; after: Record<string, string> | null; content: string };

export type BookingOfCard = { id: string; customerName: string; customerPhone: string };

export class TestClientCards {
  private readonly clientIds: string[] = [];
  private readonly bookingIds: string[] = [];
  private readonly bookingNames: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // --- cards ---

  // A card with its own unique name; the phone and the address are the test's own or a unique phone and no address.
  async create(input: { name?: string; phone?: string; address?: string | null } = {}): Promise<CardRow> {
    const values: CardValues = { name: input.name ?? uniqueName('QA Karta'), phone: input.phone ?? uniquePhone(), address: input.address ?? null };
    const id = randomUUID();
    // Registered before the insert, so a row that got in is removed even when the insert reports an error.
    this.clientIds.push(id);
    await this.db.query('insert into clients (id, name, phone, address) values ($1, $2, $3, $4)', [id, values.name, values.phone, values.address]);
    return { id, version: 1, ...values };
  }

  // `count` cards whose names are `<prefix> <two digits>`, written by one statement (the same phone, it is not unique).
  async createMany(prefix: string, count: number): Promise<string[]> {
    const ids = Array.from({ length: count }, () => randomUUID());
    this.clientIds.push(...ids);
    await this.db.query(
      `insert into clients (id, name, phone)
       select ids.id, $2::text || ' ' || lpad(ids.n::text, 2, '0'), '777 000 ' || lpad(ids.n::text, 3, '0')
         from unnest($1::uuid[]) with ordinality as ids(id, n)`,
      [ids, prefix],
    );
    return ids;
  }

  async card(id: string): Promise<CardRow | undefined> {
    const result = await this.db.query('select id, name, phone, address, version from clients where id = $1', [id]);
    if (result.rows.length === 0) return undefined;
    const row = result.rows[0];
    return { id: row.id, name: row.name, phone: row.phone, address: row.address, version: row.version };
  }

  // The card the test expects to exist (a missing one stops the test with a clear message, never an empty answer).
  async requireCard(id: string): Promise<CardRow> {
    const row = await this.card(id);
    if (!row) throw new Error(`the card ${id} is not in the database`);
    return row;
  }

  async countAllCards(): Promise<number> {
    const result = await this.db.query('select count(*)::int as n from clients');
    return result.rows[0].n;
  }

  // How many of the given cards are in the table now.
  async countCards(ids: string[]): Promise<number> {
    const result = await this.db.query('select count(*)::int as n from clients where id = any($1::uuid[])', [ids]);
    return result.rows[0].n;
  }

  // --- notes ---

  // A note of the card; `noteDate` is "YYYY-MM-DD". Notes are written one after another, so their created_at differs.
  async addNote(clientId: string, input: { noteDate: string; text: string }): Promise<string> {
    const result = await this.db.query('insert into client_notes (client_id, note_date, text) values ($1, $2::date, $3) returning id', [
      clientId,
      input.noteDate,
      input.text,
    ]);
    return result.rows[0].id;
  }

  // The notes of a card, newest massage first (the date as text "YYYY-MM-DD"); the order of one day is by the time of writing.
  async notes(clientId: string): Promise<NoteRow[]> {
    const result = await this.db.query(
      `select id, to_char(note_date, 'YYYY-MM-DD') as note_date, text, version from client_notes
        where client_id = $1 order by note_date desc, created_at desc, id desc`,
      [clientId],
    );
    return result.rows.map((row) => ({ id: row.id, noteDate: row.note_date, text: row.text, version: row.version }));
  }

  async noteCount(clientId: string): Promise<number> {
    const result = await this.db.query('select count(*)::int as n from client_notes where client_id = $1', [clientId]);
    return result.rows[0].n;
  }

  // The columns of client_notes (the proof that a note has no link to a booking, TC-17-55).
  async noteColumns(): Promise<string[]> {
    const result = await this.db.query(
      "select column_name from information_schema.columns where table_schema = 'public' and table_name = 'client_notes' order by ordinal_position",
    );
    return result.rows.map((row) => row.column_name);
  }

  // --- bookings ---

  // A booking written straight into the table (a state the application would not make: a pending booking with a card), `clientId` null
  // for a booking without a card. The name and the phone are unique; a cancelled booking is cancelled by the owner.
  async addBooking(input: {
    service: PreparedService;
    clientId: string | null;
    isoDay: string;
    from: string;
    to: string;
    status: BookingStatus;
  }): Promise<BookingOfCard> {
    const id = randomUUID();
    const customerName = uniqueName('QA Rezervace');
    const customerPhone = uniquePhone();
    this.bookingIds.push(id);
    this.bookingNames.push(customerName);
    await this.db.query(
      `insert into bookings (id, service_id, starts_at, ends_at, customer_name, customer_phone, customer_address, note, status, cancelled_by,
                             form_token, location, service_name, service_duration_minutes, service_price_czk, client_id)
       values ($1, $2, ($3::date + $4::time) at time zone 'Europe/Prague', ($3::date + $5::time) at time zone 'Europe/Prague',
               $6, $7, null, null, $8::text, case when $8::text = 'cancelled' then 'owner' else null end,
               $9, 'studio', $10, $11::int, $12::int, $13)`,
      [
        id,
        input.service.id,
        input.isoDay,
        input.from,
        input.to,
        customerName,
        customerPhone,
        input.status,
        randomUUID(),
        input.service.name,
        input.service.durationMinutes,
        input.service.priceCzk,
        input.clientId,
      ],
    );
    return { id, customerName, customerPhone };
  }

  // Registers the customer name of a booking that the application writes for a card of the test (the manual form).
  trackBookingName(customerName: string): void {
    this.bookingNames.push(customerName);
  }

  async bookingState(bookingId: string): Promise<{ status: string; version: number; clientId: string | null } | undefined> {
    const result = await this.db.query('select status, version, client_id from bookings where id = $1', [bookingId]);
    if (result.rows.length === 0) return undefined;
    const row = result.rows[0];
    return { status: row.status, version: row.version, clientId: row.client_id };
  }

  // The bookings of the card (any status), or of the customer name.
  async bookingsOfCard(clientId: string): Promise<{ id: string; status: string }[]> {
    const result = await this.db.query('select id, status from bookings where client_id = $1 order by starts_at desc', [clientId]);
    return result.rows.map((row) => ({ id: row.id, status: row.status }));
  }

  async bookingsOfCustomer(customerName: string): Promise<{ id: string; clientId: string | null }[]> {
    const result = await this.db.query('select id, client_id from bookings where customer_name = $1', [customerName]);
    return result.rows.map((row) => ({ id: row.id, clientId: row.client_id }));
  }

  // --- audit (the rows are never deleted: everything is compared with the state before the action and by the entity) ---

  // The highest id of audit_log now (0 for an empty log): the rows of the test are the ones above it.
  async auditMark(): Promise<number> {
    const result = await this.db.query('select coalesce(max(id), 0)::int as id from audit_log');
    return result.rows[0].id;
  }

  // The rows about one entity (a card) written after the mark, oldest first; `content` is before and after as one text.
  async auditAfter(mark: number, entityId: string): Promise<AuditRow[]> {
    const result = await this.db.query(
      `select id, action, before, after, coalesce(before::text, '') || ' ' || coalesce(after::text, '') as content
         from audit_log where id > $1 and entity_id = $2 order by id`,
      [mark, entityId],
    );
    return result.rows.map((row) => ({ id: row.id, action: row.action, before: row.before, after: row.after, content: row.content }));
  }

  // --- the second connection of the test (concurrency, role of the application) ---

  // `delete from clients` as the account of the application: the connection of the owner switched to the role massage_runtime inside a
  // transaction (`set local role`, checked by every run, docs/decisions.md 2026-12-12). Returns what the database answered: the code of the
  // error and the name of the constraint, or `deleted` when the delete went through (the transaction is rolled back in both cases).
  async deleteAsApplication(clientId: string): Promise<{ user: string; deleted: number; code?: string; constraint?: string }> {
    const connection = await this.db.connect();
    try {
      await connection.query('begin');
      await connection.query('set local role massage_runtime');
      const user = await connection.query('select current_user as name');
      // The statement may fail; the failure is returned as a value so the test can compare the code and the constraint.
      const outcome = await connection.query('delete from clients where id = $1', [clientId]).then(
        (result) => ({ deleted: result.rowCount ?? 0 }),
        (error: { code?: string; constraint?: string }) => ({ deleted: 0, code: error.code, constraint: error.constraint }),
      );
      return { user: user.rows[0].name, ...outcome };
    } finally {
      await connection.query('rollback');
      connection.release();
    }
  }

  async removeAll(): Promise<void> {
    if (this.bookingIds.length > 0 || this.bookingNames.length > 0 || this.clientIds.length > 0) {
      await this.db.query('delete from bookings where id = any($1::uuid[]) or customer_name = any($2::text[]) or client_id = any($3::uuid[])', [
        this.bookingIds,
        this.bookingNames,
        this.clientIds,
      ]);
    }
    if (this.clientIds.length > 0) {
      await this.db.query('delete from client_notes where client_id = any($1::uuid[])', [this.clientIds]);
      await this.db.query('delete from clients where id = any($1::uuid[])', [this.clientIds]);
    }
    this.bookingIds.length = 0;
    this.bookingNames.length = 0;
    this.clientIds.length = 0;
  }
}
