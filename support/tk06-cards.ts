// Cards of the card file for the batch TK-06 (TC-06-65, TC-06-66): a card written by the test as a precondition and the cards the
// application makes when the owner confirms a booking or assigns it to "Nový klient" (found and removed by their unique phone).
// Clean-up (fixture `cards`, also when the test fails): the bookings that point to the cards first (bookings.client_id has no
// cascade), then the notes, at last the cards. The rows of audit_log are removed by the fixture `auditTrail`.
import { randomUUID } from 'node:crypto';
import type pg from 'pg';

export class Tk06Cards {
  private readonly ids: string[] = [];
  private readonly phones: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // `phone` in the stored form "777 123 456".
  async create(name: string, phone: string): Promise<string> {
    const id = randomUUID();
    this.ids.push(id);
    await this.db.query('insert into clients (id, name, phone) values ($1, $2, $3)', [id, name, phone]);
    return id;
  }

  // The application will make a card for this phone (registered before the owner acts).
  trackPhone(phone: string): void {
    this.phones.push(phone);
  }

  async stored(id: string): Promise<{ name: string; phone: string } | undefined> {
    const result = await this.db.query('select name, phone from clients where id = $1', [id]);
    return result.rows.length === 0 ? undefined : { name: result.rows[0].name, phone: result.rows[0].phone };
  }

  // The id of the one card with this phone; none or more is an error of the test.
  async idByPhone(phone: string): Promise<string> {
    const result = await this.db.query('select id from clients where phone = $1', [phone]);
    if (result.rows.length !== 1) throw new Error(`expected one card with the phone ${phone}, found ${result.rows.length}`);
    return result.rows[0].id;
  }

  async removeAll(): Promise<void> {
    if (this.ids.length === 0 && this.phones.length === 0) return;
    const found = await this.db.query('select id from clients where id = any($1::uuid[]) or phone = any($2::text[])', [this.ids, this.phones]);
    const ids = found.rows.map((row) => row.id as string);
    this.ids.length = 0;
    this.phones.length = 0;
    if (ids.length === 0) return;
    await this.db.query('delete from bookings where client_id = any($1::uuid[])', [ids]);
    await this.db.query('delete from client_notes where client_id = any($1::uuid[])', [ids]);
    await this.db.query('delete from clients where id = any($1::uuid[])', [ids]);
  }
}
