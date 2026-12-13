// Writing and reading rows of audit_log for the batches US-18 (docs/test-cases/US-18-vypis-a-obsah-zaznamu.md, "Zápis záznamů auditu pro test"
// and "Izolace", "Úklid"). The rows are written as the owner of the database (preparation, not the behaviour under test; the writing of
// rows is tested by TK-06 and US-10, US-12). support/audit.ts is read-only and is not used here.
//
// Cleanup (removeTracked, called by the fixture in us18-fixtures.ts, also when the test fails): only the rows of the entities the test
// registered (every written row registers its entity), never the whole log. The schedule rows of "Změněna pracovní doba" have the
// entity "3" (Wednesday), which is not unique, so they are removed by the highest id seen before the test acted (markSchedule).
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { dayFromToday, daysAfter, type CalendarDay } from './dates';

export type AuditActor = 'client' | 'owner';
type Values = Record<string, string> | null;

// Exactly one of the four ways to say when the row was written.
export type AuditRowInput = {
  action: string;
  actor: AuditActor;
  entityId: string;
  before?: Values;
  after?: Values;
  // Minutes before the start of the current minute (never in the future).
  agoMinutes?: number;
  // Milliseconds before the current database time now() (never in the future).
  agoMs?: number;
  // An instant.
  at?: Date;
  // A Prague wall-clock moment: day "YYYY-MM-DD" and time "HH:MM:SS".
  atPrague?: { day: string; time: string };
};

export type StoredAuditRow = {
  id: number;
  action: string;
  actor: string;
  entityId: string;
  before: Record<string, string> | null;
  after: Record<string, string> | null;
  occurredAt: Date;
  // Before and after as one text, for "the value is nowhere in the row".
  content: string;
};

export const newEntityId = (): string => randomUUID();

export class AuditSeed {
  private readonly entityIds = new Set<string>();
  private readonly clientPhones: string[] = [];
  private scheduleMark: number | undefined;

  constructor(private readonly db: pg.Pool) {}

  // Registers an entity (a booking, a card, a made-up id) whose audit rows are removed afterwards, also the ones the application wrote.
  track(entityId: string): void {
    this.entityIds.add(entityId);
  }

  // A card the application will create (confirming a booking with "Nový klient"): found by its unique phone and removed afterwards.
  trackClientPhone(phone: string): void {
    this.clientPhones.push(phone);
  }

  // The start of the current minute of the database: the base of every "before N minutes".
  async minuteBase(): Promise<Date> {
    const result = await this.db.query("select date_trunc('minute', now()) as base");
    return result.rows[0].base;
  }

  async write(input: AuditRowInput): Promise<{ id: number; occurredAt: Date }> {
    this.track(input.entityId);
    const params: unknown[] = [input.action, input.actor, input.entityId, JSON.stringify(input.before ?? null), JSON.stringify(input.after ?? null)];
    let when: string;
    if (input.at) {
      params.push(input.at.toISOString());
      when = '$6::timestamptz';
    } else if (input.atPrague) {
      params.push(input.atPrague.day, input.atPrague.time);
      when = "($6::date + $7::time) at time zone 'Europe/Prague'";
    } else if (input.agoMs !== undefined) {
      if (input.agoMs < 0) throw new Error('agoMs must be >= 0 (never in the future)');
      params.push(input.agoMs);
      when = "now() - ($6::double precision * interval '1 millisecond')";
    } else {
      params.push(input.agoMinutes ?? 0);
      when = "date_trunc('minute', now()) - make_interval(mins => $6::int)";
    }
    const result = await this.db.query(
      `insert into audit_log (occurred_at, action, actor, entity_id, before, after)
       values (${when}, $1, $2, $3, $4::jsonb, $5::jsonb) returning id, occurred_at`,
      params,
    );
    return { id: Number(result.rows[0].id), occurredAt: result.rows[0].occurred_at };
  }

  // `count` rows of "contact.updated" of one entity, written by one statement. Row n (1 to count) says "before n" and "after n" in the
  // line "telefon" of the column Změna; the higher the number the newer the row (a minute apart), or all rows share one instant
  // (the start of the minute before) when `sameInstant` is true.
  async writeNumbered(input: { entityId: string; count: number; sameInstant?: boolean }): Promise<void> {
    this.track(input.entityId);
    await this.db.query(
      `insert into audit_log (occurred_at, action, actor, entity_id, before, after)
       select date_trunc('minute', now()) - make_interval(mins => case when $4::boolean then 1 else $3::int - n + 1 end),
              'contact.updated', 'owner', $1, jsonb_build_object('phone', 'before ' || n::text), jsonb_build_object('phone', 'after ' || n::text)
         from generate_series(1, $2::int) as n`,
      [input.entityId, input.count, input.count, input.sameInstant ?? false],
    );
  }

  async rowsOf(entityId: string): Promise<StoredAuditRow[]> {
    const result = await this.db.query(
      `select id, action, actor, entity_id, before, after, occurred_at, coalesce(before::text, '') || ' ' || coalesce(after::text, '') as content
         from audit_log where entity_id = $1 order by occurred_at, id`,
      [entityId],
    );
    return result.rows.map((row) => ({
      id: Number(row.id),
      action: row.action,
      actor: row.actor,
      entityId: row.entity_id,
      before: row.before,
      after: row.after,
      occurredAt: row.occurred_at,
      content: row.content,
    }));
  }

  async countDistinctTimes(entityId: string): Promise<number> {
    const result = await this.db.query('select count(distinct occurred_at)::int as n from audit_log where entity_id = $1', [entityId]);
    return result.rows[0].n;
  }

  // --- the schedule rows (TC-18-04) ---

  // Remembers the highest id of the log; the rows "schedule.updated" of the entity "3" above it are the test's own.
  async markSchedule(): Promise<number> {
    const result = await this.db.query('select coalesce(max(id), 0)::bigint as id from audit_log');
    this.scheduleMark = Number(result.rows[0].id);
    return this.scheduleMark;
  }

  // The entities of the "schedule.updated" rows written after the mark.
  async scheduleEntitiesAfter(mark: number): Promise<string[]> {
    const result = await this.db.query("select entity_id from audit_log where action = 'schedule.updated' and id > $1 order by id", [mark]);
    return result.rows.map((row) => row.entity_id);
  }

  async weekday(isoWeekday: number): Promise<{ closed: boolean; opensAt: string; closesAt: string }> {
    const result = await this.db.query(
      "select closed, to_char(opens_at, 'HH24:MI') as opens, to_char(closes_at, 'HH24:MI') as closes from weekly_schedule where weekday = $1",
      [isoWeekday],
    );
    if (result.rows.length !== 1) throw new Error(`weekly_schedule has no single row for weekday ${isoWeekday}`);
    return { closed: result.rows[0].closed, opensAt: result.rows[0].opens, closesAt: result.rows[0].closes };
  }

  // --- bookings (preparation) ---

  // The test deletes a booking straight in the table (TC-18-08, TC-18-62); the rows of the audit stay.
  async deleteBooking(bookingId: string): Promise<void> {
    const result = await this.db.query('delete from bookings where id = $1', [bookingId]);
    if (result.rowCount !== 1) throw new Error(`booking ${bookingId} was not found, nothing was deleted`);
  }

  async bookingExists(bookingId: string): Promise<boolean> {
    const result = await this.db.query('select 1 from bookings where id = $1', [bookingId]);
    return result.rows.length === 1;
  }

  // --- cleanup ---

  async removeTracked(): Promise<void> {
    const cards = this.clientPhones.length > 0 ? (await this.db.query('select id::text as id from clients where phone = any($1::text[])', [this.clientPhones])).rows.map((row) => row.id) : [];
    const entities = [...this.entityIds, ...cards];
    if (entities.length > 0) await this.db.query('delete from audit_log where entity_id = any($1::text[])', [entities]);
    if (this.scheduleMark !== undefined) {
      await this.db.query("delete from audit_log where action = 'schedule.updated' and entity_id = '3' and id > $1", [this.scheduleMark]);
    }
    if (cards.length > 0) {
      await this.db.query('delete from bookings where client_id = any($1::uuid[])', [cards]);
      await this.db.query('delete from client_notes where client_id = any($1::uuid[])', [cards]);
      await this.db.query('delete from clients where id = any($1::uuid[])', [cards]);
    }
    this.entityIds.clear();
    this.clientPhones.length = 0;
    this.scheduleMark = undefined;
  }
}

// --- values computed by the test (never read from the application) ---

// "HH:MM" of an instant on the Prague clock.
export function pragueTimeOf(instant: Date): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(instant);
}

// What the column Kdy ends with for an instant: the Prague day "d. m. yyyy" and the time "HH:MM" (the weekday before it is not asked).
export function whenPattern(instant: Date): RegExp {
  const day = dayFromToday(0, instant);
  return new RegExp(`\\b${day.day}\\.\\s*${day.month}\\.\\s*${day.year}\\s+${pragueTimeOf(instant)}$`);
}

// The same for a Prague day and a time of it ("HH:MM").
export function whenPatternOf(day: CalendarDay, time: string): RegExp {
  return new RegExp(`\\b${day.day}\\.\\s*${day.month}\\.\\s*${day.year}\\s+${time}$`);
}

// The line of the column Změna of a row written by writeNumbered or with the phone values "before n" and "after n".
export const numberedLine = (n: number): RegExp => new RegExp(`→ after ${n}$`);
export const numberedLines = (numbers: number[]): RegExp[] => numbers.map(numberedLine);

// The numbers n of the texts of the column Změna written by writeNumbered.
export function numbersIn(texts: string[]): number[] {
  return texts.map((text) => {
    const found = /after (\d+)$/.exec(text.trim());
    if (!found) throw new Error(`the text "${text}" does not end with "after <number>"`);
    return Number(found[1]);
  });
}

const sortedNumbers = (count: number): number[] => Array.from({ length: count }, (_, index) => index + 1);
export const oneTo = sortedNumbers;

// The first Wednesday from today on (Prague).
export function nextWednesday(): CalendarDay {
  for (let ahead = 0; ahead < 7; ahead += 1) {
    const day = dayFromToday(ahead);
    if (new Date(`${day.iso}T12:00:00Z`).getUTCDay() === 3) return day;
  }
  throw new Error('no Wednesday in seven days');
}

// The Prague offset from UTC at noon UTC of a day, as text ("GMT+1").
function offsetOf(isoDay: string): string {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Prague', timeZoneName: 'shortOffset' }).formatToParts(new Date(`${isoDay}T12:00:00Z`));
  return parts.find((part) => part.type === 'timeZoneName')?.value ?? '';
}

// Day A (from `agoDays` days back, moved back by whole weeks until it fits) and day B two days after A, with no change of the clock in
// the days from the day before A to the day after B (docs: TC-18-54, a transition would test the clock change, not the period).
export function daysWithoutClockChange(agoDays: number): { a: CalendarDay; b: CalendarDay; shiftedDays: number } {
  for (let shift = 0; shift < 60; shift += 7) {
    const a = dayFromToday(-(agoDays + shift));
    const b = daysAfter(a, 2);
    const offsets = [-2, -1, 0, 1, 2, 3, 4].map((step) => offsetOf(daysAfter(a, step).iso));
    if (new Set(offsets).size === 1) return { a, b, shiftedDays: shift };
  }
  throw new Error('BLOKOVÁNO: no period of five days without a change of the clock was found in the last 70 days');
}
