// Settings of the batch US-15 (schedule, booking rules, contact phone) as a precondition and as evidence of the tests.
// A test of this batch changes the real tables weekly_schedule, booking_rules and contact (the whole run shares them), so
// the first state of all three is remembered when the fixture starts (before the test writes or the form saves anything) and
// put back afterwards, also when the test fails (support/us15-fixtures.ts). The class does not use testSettings and testContact
// of support/fixtures.ts, so no other test is affected; a test of this batch uses only this one.
import type pg from 'pg';
import type { CalendarDay } from './dates';
import { weekdayOf } from './clock-days';

// The six values of the rules, as the columns are named in the database.
export type RulesRow = {
  travelPauseMinutes: number;
  homePauseMinutes: number;
  slotIntervalMinutes: number;
  cutoffHour: number;
  maxDaysAhead: number;
  maxBookingsPerPhone: number;
};

// Defaults of the migrations 0004 and 0011 (app_src/migrations). Label: kód. TC-15-01 proves them on the copy of the fresh
// database; the other tests use them only as the state "rules are default" they write before they start.
export const DEFAULT_RULES_ROW: RulesRow = {
  travelPauseMinutes: 30,
  homePauseMinutes: 0,
  slotIntervalMinutes: 30,
  cutoffHour: 18,
  maxDaysAhead: 90,
  maxBookingsPerPhone: 2,
};

// One row of weekly_schedule as the database keeps it: the times are "HH:MM:SS" text, or null (a closed day may have none).
export type DayRow = { weekday: number; closed: boolean; opensAt: string | null; closesAt: string | null };

// What a test writes into a day: times "HH:MM" (or "HH:MM:SS" for the writes that must be refused), null for no time.
export type DayWrite = { closed: boolean; opensAt: string | null; closesAt: string | null };

// The column of booking_rules a test writes directly. The map keeps the SQL fixed (no text of a test goes into a statement).
export const RULE_COLUMNS = {
  travelPauseMinutes: 'travel_pause_minutes',
  homePauseMinutes: 'home_pause_minutes',
  slotIntervalMinutes: 'slot_interval_minutes',
  cutoffHour: 'cutoff_hour',
  maxDaysAhead: 'max_days_ahead',
  maxBookingsPerPhone: 'max_bookings_per_phone',
} as const;

export type RuleName = keyof typeof RULE_COLUMNS;

// ISO number of the weekday of a calendar day: 1 = Monday ... 7 = Sunday (the number the form and the table use).
export const isoWeekdayOf = (day: CalendarDay): number => weekdayOf(day) || 7;

const RULES_SQL = `select travel_pause_minutes, home_pause_minutes, slot_interval_minutes, cutoff_hour, max_days_ahead, max_bookings_per_phone`;

function toRules(row: Record<string, number>): RulesRow {
  return {
    travelPauseMinutes: row.travel_pause_minutes,
    homePauseMinutes: row.home_pause_minutes,
    slotIntervalMinutes: row.slot_interval_minutes,
    cutoffHour: row.cutoff_hour,
    maxDaysAhead: row.max_days_ahead,
    maxBookingsPerPhone: row.max_bookings_per_phone,
  };
}

export class SettingsGuard {
  private constructor(
    private readonly db: pg.Pool,
    private readonly firstRules: RulesRow,
    private readonly firstSchedule: DayRow[],
    private readonly firstPhone: string,
  ) {}

  // Reads the three tables as they are now and keeps them for restore().
  static async remember(db: pg.Pool): Promise<SettingsGuard> {
    const guard = new SettingsGuard(db, await SettingsGuard.readRules(db), await SettingsGuard.readSchedule(db), await SettingsGuard.readPhone(db));
    return guard;
  }

  private static async readRules(db: pg.Pool): Promise<RulesRow> {
    const result = await db.query(`${RULES_SQL} from booking_rules where id = 1`);
    if (result.rows.length !== 1) throw new Error('BLOKOVÁNO: booking_rules has no row with id 1');
    return toRules(result.rows[0]);
  }

  private static async readSchedule(db: pg.Pool): Promise<DayRow[]> {
    const result = await db.query('select weekday, closed, opens_at::text as opens_at, closes_at::text as closes_at from weekly_schedule order by weekday');
    if (result.rows.length !== 7) throw new Error(`BLOKOVÁNO: weekly_schedule has ${result.rows.length} rows, expected 7`);
    return result.rows.map((row) => ({ weekday: row.weekday, closed: row.closed, opensAt: row.opens_at, closesAt: row.closes_at }));
  }

  private static async readPhone(db: pg.Pool): Promise<string> {
    const result = await db.query('select phone from contact where id = 1');
    if (result.rows.length !== 1) throw new Error('BLOKOVÁNO: contact has no row with id 1');
    return result.rows[0].phone;
  }

  // --- reading (evidence) ---

  rules(): Promise<RulesRow> {
    return SettingsGuard.readRules(this.db);
  }

  schedule(): Promise<DayRow[]> {
    return SettingsGuard.readSchedule(this.db);
  }

  async weekday(isoWeekday: number): Promise<DayRow> {
    const day = (await this.schedule()).find((row) => row.weekday === isoWeekday);
    if (!day) throw new Error(`weekly_schedule has no row for the weekday ${isoWeekday}`);
    return day;
  }

  phone(): Promise<string> {
    return SettingsGuard.readPhone(this.db);
  }

  // --- writing (a precondition, or a write outside the application whose refusal the test proves) ---

  // The rules are the defaults with the given values changed.
  async useRules(changes: Partial<RulesRow> = {}): Promise<void> {
    const values = { ...DEFAULT_RULES_ROW, ...changes };
    const result = await this.db.query(
      `update booking_rules set travel_pause_minutes = $1, home_pause_minutes = $2, slot_interval_minutes = $3,
              cutoff_hour = $4, max_days_ahead = $5, max_bookings_per_phone = $6 where id = 1`,
      [values.travelPauseMinutes, values.homePauseMinutes, values.slotIntervalMinutes, values.cutoffHour, values.maxDaysAhead, values.maxBookingsPerPhone],
    );
    if (result.rowCount !== 1) throw new Error('booking_rules was not updated');
  }

  // One rule written outside the application. The database may refuse the value: the promise then rejects with its error
  // (`code` is the SQLSTATE). A text is sent as it is, so the database itself decides whether it is a number.
  async writeRule(rule: RuleName, value: number | string): Promise<void> {
    const result = await this.db.query(`update booking_rules set ${RULE_COLUMNS[rule]} = $1 where id = 1`, [value]);
    if (result.rowCount !== 1) throw new Error('booking_rules was not updated');
  }

  // A day written outside the application. Times "HH:MM" (or with seconds). The database may refuse it: the promise rejects.
  async writeWeekday(isoWeekday: number, day: DayWrite): Promise<void> {
    const result = await this.db.query('update weekly_schedule set closed = $2, opens_at = $3::time, closes_at = $4::time where weekday = $1', [
      isoWeekday,
      day.closed,
      day.opensAt,
      day.closesAt,
    ]);
    if (result.rowCount !== 1) throw new Error(`weekly_schedule weekday ${isoWeekday} was not updated`);
  }

  // The weekday of `day` is open from `opensAt` to `closesAt` ("HH:MM"); every other weekday stays.
  async openWeekdayOf(day: CalendarDay, opensAt: string, closesAt: string): Promise<void> {
    await this.writeWeekday(isoWeekdayOf(day), { closed: false, opensAt, closesAt });
  }

  async writePhone(phone: string): Promise<void> {
    const result = await this.db.query('update contact set phone = $1 where id = 1', [phone]);
    if (result.rowCount !== 1) throw new Error('contact was not updated');
  }

  // Puts the state of the start back. Called by the fixture after the test, also when the test failed.
  async restore(): Promise<void> {
    await this.useRules(this.firstRules);
    for (const day of this.firstSchedule) await this.writeWeekday(day.weekday, { closed: day.closed, opensAt: day.opensAt, closesAt: day.closesAt });
    await this.writePhone(this.firstPhone);
  }
}

// What a fresh database holds, saved by the preparation of the run before the application started (docs/decisions.md,
// 2026-12-12, schema qa; scripts/lib/test-db.mjs). A missing copy is BLOKOVÁNO (the preparation did not run as agreed), not a failure.
export async function readFreshSettings(db: pg.Pool): Promise<{ rules: RulesRow; schedule: DayRow[] }> {
  const present = await db.query("select to_regclass('qa.fresh_weekly_schedule') is not null as schedule, to_regclass('qa.fresh_booking_rules') is not null as rules");
  if (!present.rows[0].schedule || !present.rows[0].rules) {
    throw new Error('BLOKOVÁNO: the copy of the fresh settings (qa.fresh_weekly_schedule, qa.fresh_booking_rules) is missing, the preparation of the database did not save it');
  }
  const rules = await db.query(`${RULES_SQL} from qa.fresh_booking_rules where id = 1`);
  if (rules.rows.length !== 1) throw new Error('BLOKOVÁNO: qa.fresh_booking_rules has no row with id 1');
  const schedule = await db.query('select weekday, closed, opens_at::text as opens_at, closes_at::text as closes_at from qa.fresh_weekly_schedule order by weekday');
  return {
    rules: toRules(rules.rows[0]),
    schedule: schedule.rows.map((row) => ({ weekday: row.weekday, closed: row.closed, opensAt: row.opens_at, closesAt: row.closes_at })),
  };
}

// Bookings that are not cancelled and have not ended, anywhere in the database: a change of the schedule through the form
// would list them if they lay outside the new hours (docs/test-cases/US-15-zmeny-a-rezervace.md, "Co se vypíše"). A test that
// proves "no warning" or a plain "Uloženo." needs none of them; found ones are BLOKOVÁNO (foreign data), nothing is deleted.
export async function requireNoOpenFutureBookings(db: pg.Pool): Promise<void> {
  const result = await db.query(
    `select id, status, customer_name,
            to_char(starts_at at time zone 'Europe/Prague', 'YYYY-MM-DD HH24:MI') as starts
       from bookings where status in ('pending', 'confirmed') and ends_at > now() order by starts_at`,
  );
  if (result.rows.length > 0) {
    const found = result.rows.map((row) => `${row.id} (${row.status}, ${row.customer_name}) ${row.starts}`).join('; ');
    throw new Error(`BLOKOVÁNO: the database holds bookings that are not cancelled and have not ended, the warning of the schedule could not be judged: ${found}`);
  }
}
