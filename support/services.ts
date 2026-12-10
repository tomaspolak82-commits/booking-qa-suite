// Services prepared directly in the _test database as a precondition of a test (not the behaviour under test).
// Values must meet the table's checks (app_src/migrations/0006_phase4-checks.sql): name 1–80 characters,
// description 1–500, duration 15–240 in steps of 5, price 0–20 000 CZK.
import { randomUUID } from 'node:crypto';
import type pg from 'pg';

export type ServiceInput = {
  name: string;
  description: string;
  durationMinutes: number;
  priceCzk: number;
  active: boolean;
};

export type PreparedService = ServiceInput & { id: string };

// Creates services and removes them after the test (services with bookings are left to the booking cleanup).
export class TestServices {
  private readonly created: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  async create(input: ServiceInput): Promise<PreparedService> {
    const id = randomUUID();
    await this.db.query(
      'insert into services (id, name, description, duration_minutes, price_czk, active) values ($1, $2, $3, $4, $5, $6)',
      [id, input.name, input.description, input.durationMinutes, input.priceCzk, input.active],
    );
    this.created.push(id);
    return { id, ...input };
  }

  async removeCreated(): Promise<void> {
    if (this.created.length === 0) return;
    await this.db.query('delete from services where id = any($1::uuid[])', [this.created]);
    this.created.length = 0;
  }
}

// A name no other test uses, so a test never asserts on data it did not create.
export const uniqueName = (label: string): string => `${label} ${randomUUID().slice(0, 8)}`;
