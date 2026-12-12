// The batch US-14 (management of services): what the tests read back from the tables `services` and `bookings`, and the cleanup of
// services the owner makes through the form (they are not in TestServices.created). docs/test-cases/US-14-sprava-sluzeb.md,
// "Úklid": register the name before the form is sent, so a failing test still cleans up.
import type pg from 'pg';

export type ServiceRow = {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
  priceCzk: number;
  active: boolean;
  // Length in characters as the database counts it (char_length).
  nameLength: number;
  descriptionLength: number;
};

export type BookingRow = { id: string; status: string; serviceId: string };

const SERVICE_COLUMNS = `id, name, description, duration_minutes, price_czk, active,
  char_length(name)::int as name_length, char_length(description)::int as description_length`;

function serviceRowOf(row: Record<string, unknown>): ServiceRow {
  return {
    id: row.id as string,
    name: row.name as string,
    description: row.description as string,
    durationMinutes: row.duration_minutes as number,
    priceCzk: row.price_czk as number,
    active: row.active as boolean,
    nameLength: row.name_length as number,
    descriptionLength: row.description_length as number,
  };
}

export class ManagedServices {
  private readonly names: string[] = [];
  private readonly ids: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // Registers the name of a service the owner is about to make through the form (before the form is sent).
  track(name: string): void {
    this.names.push(name);
  }

  // The rows with this name. The ids found are registered too, so a service that is renamed later is still cleaned up.
  async rowsByName(name: string): Promise<ServiceRow[]> {
    const result = await this.db.query(`select ${SERVICE_COLUMNS} from services where name = $1`, [name]);
    const rows = result.rows.map(serviceRowOf);
    for (const row of rows) this.ids.push(row.id);
    return rows;
  }

  async rowById(id: string): Promise<ServiceRow | undefined> {
    const result = await this.db.query(`select ${SERVICE_COLUMNS} from services where id = $1`, [id]);
    return result.rows.length === 0 ? undefined : serviceRowOf(result.rows[0]);
  }

  async bookingRow(id: string): Promise<BookingRow | undefined> {
    const result = await this.db.query('select id, status, service_id from bookings where id = $1', [id]);
    if (result.rows.length === 0) return undefined;
    return { id: result.rows[0].id, status: result.rows[0].status, serviceId: result.rows[0].service_id };
  }

  async removeAll(): Promise<void> {
    if (this.names.length > 0 || this.ids.length > 0) {
      await this.db.query('delete from services where name = any($1::text[]) or id = any($2::uuid[])', [this.names, this.ids]);
    }
    this.names.length = 0;
    this.ids.length = 0;
  }
}

const FILLER = 'ěščřžýáíéúůďťňóabcdefghijklmnopqrstuvwxyz';

// A text of exactly `length` characters that starts with `start` and ends with a letter (no space at the ends: the server trims them
// and the database refuses them). The letters are all one character long.
export function textOfLength(start: string, length: number): string {
  if (start.length >= length) throw new Error(`the start "${start}" is not shorter than ${length}`);
  let text = `${start} `;
  while (text.length < length) text += FILLER[text.length % FILLER.length];
  return text;
}
