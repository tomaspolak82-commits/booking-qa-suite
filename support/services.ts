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

  // The owner's edit of a service (name, length, price), written straight into the table: a precondition of the test, not the
  // behaviour under test. Values must meet the table's checks (see the top of this file).
  async edit(id: string, change: { name: string; durationMinutes: number; priceCzk: number }): Promise<void> {
    const result = await this.db.query('update services set name = $2, duration_minutes = $3, price_czk = $4 where id = $1', [
      id,
      change.name,
      change.durationMinutes,
      change.priceCzk,
    ]);
    if (result.rowCount !== 1) throw new Error(`service ${id} not found, nothing was edited`);
  }

  // The owner switches a service off (active = false), written straight into the table as a precondition.
  async deactivate(id: string): Promise<void> {
    const result = await this.db.query('update services set active = false where id = $1', [id]);
    if (result.rowCount !== 1) throw new Error(`service ${id} not found, nothing was switched off`);
  }

  async removeCreated(): Promise<void> {
    if (this.created.length === 0) return;
    await this.db.query('delete from services where id = any($1::uuid[])', [this.created]);
    this.created.length = 0;
  }
}

// A name no other test uses, so a test never asserts on data it did not create.
export const uniqueName = (label: string): string => `${label} ${randomUUID().slice(0, 8)}`;
