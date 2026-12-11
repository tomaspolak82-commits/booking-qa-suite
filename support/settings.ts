// The booking rules and the weekly schedule as a precondition of a test (not the behaviour under test). The rules row and
// the schedule rows the test changes are written for the test and the original values are put back afterwards
// (fixtures.ts), also when the test fails.
// A test that only needs the schedule as it is checks it with requireOpeningHours: when it differs the result is
// BLOKOVÁNO, not a silent edit. A test whose subject is the working hours writes the weekday itself (setWeekday).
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

// One row of weekly_schedule as stored: the times are "HH:MM:SS" text or null (a closed day may have none).
type StoredWeekday = { closed: boolean; opensAt: string | null; closesAt: string | null };

export class TestSettings {
  private original: RuleValues | undefined;
  // The first state of every weekday this test changed (key: ISO weekday 1 = Monday to 7 = Sunday).
  private readonly originalWeekdays = new Map<number, StoredWeekday>();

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

  // Writes the weekday of `isoDay`: open from `opensAt` to `closesAt` (Prague "HH:MM"), or closed with those times kept
  // (the table and the application allow a closed day with stored times, the flag decides, spec M-8/AK6). The first write
  // to a weekday remembers its row; restore() puts it back. Every other weekday stays as it is.
  async setWeekday(isoDay: string, day: { closed: boolean; opensAt: string; closesAt: string }): Promise<void> {
    const weekday = await this.weekdayOf(isoDay);
    if (!this.originalWeekdays.has(weekday)) this.originalWeekdays.set(weekday, await this.readWeekday(weekday));
    await this.writeWeekday(weekday, { closed: day.closed, opensAt: day.opensAt, closesAt: day.closesAt });
  }

  async restore(): Promise<void> {
    if (this.original) {
      await this.writeRules(this.original);
      this.original = undefined;
    }
    for (const [weekday, stored] of this.originalWeekdays) await this.writeWeekday(weekday, stored);
    this.originalWeekdays.clear();
  }

  private async weekdayOf(isoDay: string): Promise<number> {
    const result = await this.db.query('select extract(isodow from $1::date)::int as weekday', [isoDay]);
    return result.rows[0].weekday;
  }

  private async readWeekday(weekday: number): Promise<StoredWeekday> {
    const result = await this.db.query('select closed, opens_at::text as opens_at, closes_at::text as closes_at from weekly_schedule where weekday = $1', [weekday]);
    if (result.rows.length !== 1) throw new Error(`BLOKOVÁNO: the weekly schedule has no single row for weekday ${weekday}`);
    const row = result.rows[0];
    return { closed: row.closed, opensAt: row.opens_at, closesAt: row.closes_at };
  }

  private async writeWeekday(weekday: number, day: StoredWeekday): Promise<void> {
    const result = await this.db.query('update weekly_schedule set closed = $2, opens_at = $3::time, closes_at = $4::time where weekday = $1', [
      weekday,
      day.closed,
      day.opensAt,
      day.closesAt,
    ]);
    if (result.rowCount !== 1) throw new Error(`weekly_schedule weekday ${weekday} was not updated`);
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
