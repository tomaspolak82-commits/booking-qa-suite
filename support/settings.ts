// The booking rules and the weekly schedule as a precondition of a test (not the behaviour under test). The rules row is
// written for the test and the original values are put back afterwards (fixtures.ts), also when the test fails.
// The schedule is never changed here: a test only checks it, and when it differs the result is BLOKOVÁNO, not a silent edit.
import type pg from 'pg';

export type RuleValues = {
  travelPauseMinutes: number;
  homePauseMinutes: number;
  slotIntervalMinutes: number;
  cutoffHour: number;
  maxDaysAhead: number;
};

// Defaults of the migration (app_src/migrations/0004_settings.sql): travel pause 30, pause at home 0, interval 30,
// cutoff 18 o'clock, 90 days ahead. Label: kód.
export const DEFAULT_RULES: RuleValues = {
  travelPauseMinutes: 30,
  homePauseMinutes: 0,
  slotIntervalMinutes: 30,
  cutoffHour: 18,
  maxDaysAhead: 90,
};

export class TestSettings {
  private original: RuleValues | undefined;

  constructor(private readonly db: pg.Pool) {}

  // Writes the default rules with the given values changed. The first call remembers what was there before.
  async useRules(changes: Partial<RuleValues> = {}): Promise<void> {
    if (!this.original) this.original = await this.readRules();
    await this.writeRules({ ...DEFAULT_RULES, ...changes });
  }

  // The weekday of `isoDay` must be open from `opensAt` to `closesAt` (Prague "HH:MM"), otherwise the test is blocked.
  async requireOpeningHours(isoDay: string, opensAt: string, closesAt: string): Promise<void> {
    const result = await this.db.query(
      `select to_char(opens_at, 'HH24:MI') as opens, to_char(closes_at, 'HH24:MI') as closes, closed
         from weekly_schedule where weekday = extract(isodow from $1::date)::int`,
      [isoDay],
    );
    if (result.rows.length !== 1) throw new Error(`BLOKOVÁNO: the weekly schedule has no single row for ${isoDay}`);
    const row = result.rows[0];
    if (row.closed || row.opens !== opensAt || row.closes !== closesAt) {
      throw new Error(`BLOKOVÁNO: ${isoDay} is not open ${opensAt}-${closesAt} (schedule: closed=${row.closed}, ${row.opens}-${row.closes})`);
    }
  }

  async restore(): Promise<void> {
    if (!this.original) return;
    await this.writeRules(this.original);
    this.original = undefined;
  }

  private async readRules(): Promise<RuleValues> {
    const result = await this.db.query(
      'select travel_pause_minutes, home_pause_minutes, slot_interval_minutes, cutoff_hour, max_days_ahead from booking_rules where id = 1',
    );
    if (result.rows.length !== 1) throw new Error('BLOKOVÁNO: booking_rules has no row with id 1');
    const row = result.rows[0];
    return {
      travelPauseMinutes: row.travel_pause_minutes,
      homePauseMinutes: row.home_pause_minutes,
      slotIntervalMinutes: row.slot_interval_minutes,
      cutoffHour: row.cutoff_hour,
      maxDaysAhead: row.max_days_ahead,
    };
  }

  private async writeRules(values: RuleValues): Promise<void> {
    const result = await this.db.query(
      `update booking_rules set travel_pause_minutes = $1, home_pause_minutes = $2, slot_interval_minutes = $3,
              cutoff_hour = $4, max_days_ahead = $5 where id = 1`,
      [values.travelPauseMinutes, values.homePauseMinutes, values.slotIntervalMinutes, values.cutoffHour, values.maxDaysAhead],
    );
    if (result.rowCount !== 1) throw new Error('booking_rules was not updated');
  }
}
