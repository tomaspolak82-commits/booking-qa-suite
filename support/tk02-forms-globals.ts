// The three global records of the settings (weekly_schedule, booking_rules, contact) as a precondition of the batch "Ochrana formulářů"
// of TK-02: read as whole rows before the test, put back after it, also when it fails (docs/test-cases/TK-02-ochrana-formularu.md,
// TC-02-82 and 97: "Test si přečte rozvrh, pravidla a kontakt a po testu je vrátí"). The fixture `globals` in support/tk02-forms-fixtures.ts.
import type pg from 'pg';

export class GlobalsGuard {
  private schedule: string | undefined;
  private rules: string | undefined;
  private contact: string | undefined;

  constructor(private readonly db: pg.Pool) {}

  private async one(sql: string): Promise<string> {
    const result = await this.db.query(sql);
    const text = result.rows[0]?.t;
    if (typeof text !== 'string') throw new Error(`BLOKOVÁNO: the settings table of "${sql}" has no row`);
    return text;
  }

  async remember(): Promise<void> {
    this.schedule = await this.one('select jsonb_agg(to_jsonb(w) order by w.weekday)::text as t from weekly_schedule w');
    this.rules = await this.one('select to_jsonb(r)::text as t from booking_rules r where r.id = 1');
    this.contact = await this.one('select to_jsonb(c)::text as t from contact c where c.id = 1');
  }

  // Puts the rows back; every part is tried even when an earlier one fails.
  async restore(): Promise<void> {
    try {
      if (this.schedule !== undefined) {
        await this.db.query(
          `update weekly_schedule w set closed = (r->>'closed')::boolean, opens_at = (r->>'opens_at')::time, closes_at = (r->>'closes_at')::time
             from jsonb_array_elements($1::jsonb) r where w.weekday = (r->>'weekday')::int`,
          [this.schedule],
        );
      }
    } finally {
      try {
        if (this.rules !== undefined) {
          await this.db.query(
            `update booking_rules b set travel_pause_minutes = (x.r->>'travel_pause_minutes')::int, home_pause_minutes = (x.r->>'home_pause_minutes')::int,
                    slot_interval_minutes = (x.r->>'slot_interval_minutes')::int, cutoff_hour = (x.r->>'cutoff_hour')::int,
                    max_days_ahead = (x.r->>'max_days_ahead')::int, max_bookings_per_phone = (x.r->>'max_bookings_per_phone')::int
               from (select $1::jsonb as r) x where b.id = 1`,
            [this.rules],
          );
        }
      } finally {
        if (this.contact !== undefined) await this.db.query("update contact set phone = $1::jsonb->>'phone' where id = 1", [this.contact]);
      }
    }
  }
}
