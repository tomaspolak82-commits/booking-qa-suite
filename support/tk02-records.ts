// Data of the batches of TK-02 written straight into the _test database as a precondition (docs/test-cases/TK-02-opravneni-spravy.md,
// "Rozlišitelná data", "Session a cookie"), its cleanup, the sessions of the test and the readers that give the whole state of a
// record as text, so a test compares "before" and "after" as a whole (docs, "Co je odmítnutí"). The rows of audit_log are never deleted.
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type pg from 'pg';
import { dayFromToday } from './dates';
import { requireEmptyDays } from './empty-days';
import { uniquePhone } from './phones';
import { uniqueName } from './services';

export type Service = { id: string; name: string; description: string; durationMinutes: number; priceCzk: number; active: boolean };
export type Booking = { id: string; name: string; phone: string; address: string | null; note: string | null; isoDay: string; from: string; to: string; serviceName: string };
export type Card = { id: string; name: string; phone: string; address: string };

const sha256 = (value: string): string => createHash('sha256').update(value).digest('hex');

export class Tk02Records {
  private readonly serviceIds: string[] = [];
  private readonly serviceNames: string[] = [];
  private readonly bookingIds: string[] = [];
  private readonly bookingNames: string[] = [];
  private readonly clientIds: string[] = [];
  private readonly clientPhones: string[] = [];
  private readonly clientNames: string[] = [];
  private readonly blockIds: string[] = [];
  private readonly blockDays: string[] = [];
  private readonly sessionHashes: string[] = [];
  private readonly addresses: string[] = [];
  private firstSessions: Set<string> | undefined;

  constructor(
    private readonly db: pg.Pool,
    readonly address: string,
  ) {
    this.addresses.push(address);
  }

  // --- days: own days nobody else uses (the application reads the day before and after too, support/empty-days.ts) ---

  // `count` open weekdays (Monday to Friday) at least 4 days apart, from 40 days ahead; BLOKOVÁNO when foreign data is on them.
  async days(count: number): Promise<string[]> {
    const found: string[] = [];
    let ahead = 40;
    while (found.length < count) {
      const day = dayFromToday(ahead);
      const weekday = new Date(`${day.iso}T12:00:00Z`).getUTCDay();
      if (weekday === 0 || weekday === 6) {
        ahead += 1;
        continue;
      }
      found.push(day.iso);
      ahead += 4;
    }
    await requireEmptyDays(this.db, found);
    for (const isoDay of found) this.blockDays.push(isoDay);
    return found;
  }

  // --- rows ---

  async service(input: { name?: string; description?: string; durationMinutes?: number; priceCzk?: number; active?: boolean } = {}): Promise<Service> {
    const service: Service = {
      id: randomUUID(),
      name: input.name ?? uniqueName('QA Sprava sluzba'),
      description: input.description ?? uniqueName('QA Sprava popis'),
      durationMinutes: input.durationMinutes ?? 60,
      priceCzk: input.priceCzk ?? 700,
      active: input.active ?? true,
    };
    this.serviceIds.push(service.id);
    this.serviceNames.push(service.name);
    await this.db.query('insert into services (id, name, description, duration_minutes, price_czk, active) values ($1, $2, $3, $4, $5, $6)', [
      service.id,
      service.name,
      service.description,
      service.durationMinutes,
      service.priceCzk,
      service.active,
    ]);
    return service;
  }

  // The owner makes a service through the form: its name is registered for the cleanup before the form is sent.
  trackServiceName(name: string): void {
    this.serviceNames.push(name);
  }

  // A booking at the studio (or at the client's home with an address) written straight into the table; `from` and `to` are Prague "HH:MM".
  async booking(input: {
    service: Service;
    isoDay: string;
    from: string;
    to: string;
    status: 'pending' | 'confirmed' | 'cancelled';
    name?: string;
    phone?: string;
    note?: string | null;
    clientId?: string | null;
    location?: 'studio' | 'client_home';
    address?: string | null;
  }): Promise<Booking> {
    const id = randomUUID();
    const name = input.name ?? uniqueName('QA Sprava jmeno');
    const phone = input.phone ?? uniquePhone();
    const location = input.location ?? 'studio';
    const address = input.address ?? (location === 'client_home' ? uniqueName('QA Sprava adresa') : null);
    const note = input.note ?? null;
    this.bookingIds.push(id);
    this.bookingNames.push(name);
    await this.db.query(
      `insert into bookings (id, service_id, starts_at, ends_at, customer_name, customer_phone, customer_address, note, status, cancelled_by,
                             form_token, location, service_name, service_duration_minutes, service_price_czk, client_id)
       values ($1, $2, ($3::date + $4::time) at time zone 'Europe/Prague', ($3::date + $5::time) at time zone 'Europe/Prague',
               $6, $7, $8, $9, $10::text, case when $10::text = 'cancelled' then 'owner' else null end,
               $11, $12, $13, $14::int, $15::int, $16)`,
      [
        id,
        input.service.id,
        input.isoDay,
        input.from,
        input.to,
        name,
        phone,
        address,
        note,
        input.status,
        randomUUID(),
        location,
        input.service.name,
        input.service.durationMinutes,
        input.service.priceCzk,
        input.clientId ?? null,
      ],
    );
    return { id, name, phone, address, note, isoDay: input.isoDay, from: input.from, to: input.to, serviceName: input.service.name };
  }

  // A booking the application writes for this name (the owner's own booking, a client's booking): found and removed by the name.
  trackBookingName(name: string): void {
    this.bookingNames.push(name);
  }

  async card(input: { name?: string; phone?: string; address?: string } = {}): Promise<Card> {
    const card: Card = { id: randomUUID(), name: input.name ?? uniqueName('QA Karta jmeno'), phone: input.phone ?? uniquePhone(), address: input.address ?? uniqueName('QA Karta adresa') };
    this.clientIds.push(card.id);
    await this.db.query('insert into clients (id, name, phone, address) values ($1, $2, $3, $4)', [card.id, card.name, card.phone, card.address]);
    return card;
  }

  // The application makes a card for this phone when the owner confirms a booking of it: registered before the owner acts.
  trackCardPhone(phone: string): void {
    this.clientPhones.push(phone);
  }

  trackCardName(name: string): void {
    this.clientNames.push(name);
  }

  async note(clientId: string, text?: string): Promise<{ id: string; text: string }> {
    const value = text ?? uniqueName('QA Soukroma poznamka');
    const result = await this.db.query('insert into client_notes (client_id, note_date, text) values ($1, current_date, $2) returning id', [clientId, value]);
    return { id: result.rows[0].id, text: value };
  }

  async block(isoDay: string, from: string, to: string): Promise<string> {
    const id = randomUUID();
    this.blockIds.push(id);
    await this.db.query(
      `insert into blocks (id, starts_at, ends_at) values ($1, ($2::date + $3::time) at time zone 'Europe/Prague', ($2::date + $4::time) at time zone 'Europe/Prague')`,
      [id, isoDay, from, to],
    );
    return id;
  }

  async wholeDayBlock(isoDay: string): Promise<string> {
    const id = randomUUID();
    this.blockIds.push(id);
    await this.db.query(
      `insert into blocks (id, starts_at, ends_at) values ($1, $2::date::timestamp at time zone 'Europe/Prague', ($2::date + 1)::timestamp at time zone 'Europe/Prague')`,
      [id, isoDay],
    );
    return id;
  }

  // --- sessions (docs, "Session a cookie") ---

  // Remembers the sessions that exist now, so the cleanup removes the ones a login of the test made (a copy of the login may make one).
  async rememberSessions(): Promise<void> {
    this.firstSessions = new Set(await this.sessionSet());
  }

  async sessionSet(): Promise<string[]> {
    const result = await this.db.query('select token_hash from sessions order by token_hash');
    return result.rows.map((row) => row.token_hash);
  }

  // A valid session for one hour, with the version of the password of the owner now; the cookie value is 43 random characters of base64url.
  async validSession(): Promise<{ cookie: string; hash: string }> {
    return this.insertSession("now() - interval '1 minute'", "now() + interval '1 hour'");
  }

  // Session P: made 12 hours ago, it ran out just now. Session H: it ran out an hour ago.
  async expiredSession(kind: 'P' | 'H'): Promise<{ cookie: string; hash: string }> {
    return kind === 'P' ? this.insertSession("now() - interval '12 hours'", 'now()') : this.insertSession("now() - interval '13 hours'", "now() - interval '1 hour'");
  }

  private async insertSession(createdAt: string, expiresAt: string): Promise<{ cookie: string; hash: string }> {
    const cookie = randomBytes(32).toString('base64url');
    const hash = sha256(cookie);
    // The hash is registered before the insert, so a row that got in is removed even when the insert reports an error.
    this.sessionHashes.push(hash);
    // createdAt and expiresAt are fixed texts of this file (SQL expressions), never a value of a test.
    const result = await this.db.query(
      `insert into sessions (token_hash, created_at, expires_at, password_set_at) select $1, ${createdAt}, ${expiresAt}, updated_at from owner where id = 1`,
      [hash],
    );
    if (result.rowCount !== 1) throw new Error('BLOKOVÁNO: the session could not be written (the owner row is missing)');
    return { cookie, hash };
  }

  async sessionExists(hash: string): Promise<boolean> {
    const result = await this.db.query('select 1 from sessions where token_hash = $1', [hash]);
    return result.rows.length === 1;
  }

  async sessionExpiresAt(hash: string): Promise<string | undefined> {
    const result = await this.db.query('select expires_at::text as expires_at from sessions where token_hash = $1', [hash]);
    return result.rows.length === 0 ? undefined : result.rows[0].expires_at;
  }

  async sessionIsExpired(hash: string): Promise<boolean> {
    const result = await this.db.query('select (expires_at <= now()) as expired from sessions where token_hash = $1', [hash]);
    if (result.rows.length !== 1) throw new Error('the session row is not in the database');
    return result.rows[0].expired;
  }

  // The hash of a cookie value (a session a login made is found by the set of hashes before and after).
  hashOf(cookie: string): string {
    return sha256(cookie);
  }

  // --- cleanup (bookings first, then notes, cards, services and blocks) ---

  async cleanUp(): Promise<void> {
    const cards = [this.clientIds, this.clientPhones, this.clientNames];
    const cardsOfTest = 'select id from clients where id = any($1::uuid[]) or phone = any($2::text[]) or name = any($3::text[])';
    const cardsOfTestAfterTwo = 'select id from clients where id = any($3::uuid[]) or phone = any($4::text[]) or name = any($5::text[])';
    const steps: (() => Promise<unknown>)[] = [
      () =>
        this.db.query(`delete from bookings where id = any($1::uuid[]) or customer_name = any($2::text[]) or client_id in (${cardsOfTestAfterTwo})`, [
          this.bookingIds,
          this.bookingNames,
          ...cards,
        ]),
      () => this.db.query(`delete from client_notes where client_id in (${cardsOfTest})`, cards),
      () => this.db.query('delete from clients where id = any($1::uuid[]) or phone = any($2::text[]) or name = any($3::text[])', cards),
      () => this.db.query('delete from services where id = any($1::uuid[]) or name = any($2::text[])', [this.serviceIds, this.serviceNames]),
      () => this.db.query('delete from blocks where id = any($1::uuid[])', [this.blockIds]),
      () => this.removeBlocksOfOwnDays(),
      () => this.db.query('delete from sessions where token_hash = any($1::text[])', [this.sessionHashes]),
      () => this.removeSessionsOfLogins(),
      () => this.db.query('delete from login_attempts where client_key = any($1::text[])', [this.addresses]),
      () => this.db.query('delete from booking_submissions where client_key = any($1::text[])', [this.addresses]),
    ];
    await runAll(steps);
  }

  private async removeBlocksOfOwnDays(): Promise<void> {
    for (const isoDay of this.blockDays) {
      await this.db.query(
        `delete from blocks where starts_at < ($1::date + 1)::timestamp at time zone 'Europe/Prague' and ends_at > $1::date::timestamp at time zone 'Europe/Prague'`,
        [isoDay],
      );
    }
  }

  private async removeSessionsOfLogins(): Promise<void> {
    if (this.firstSessions === undefined) return;
    const now = await this.sessionSet();
    const made = now.filter((hash) => !this.firstSessions?.has(hash));
    if (made.length > 0) await this.db.query('delete from sessions where token_hash = any($1::text[])', [made]);
  }
}

// Runs every step even when an earlier one fails, and reports the first failure at the end (a failing step must not leave the rest of the
// cleanup undone). try/finally only: the steps are run one after another by recursion.
async function runAll(steps: (() => Promise<unknown>)[]): Promise<void> {
  if (steps.length === 0) return;
  try {
    await steps[0]();
  } finally {
    await runAll(steps.slice(1));
  }
}

// The whole state of records as text, read from the database (to_jsonb of the row), so a test compares everything that could change.
export class Tk02Db {
  constructor(private readonly db: pg.Pool) {}

  private async text(sql: string, params: unknown[]): Promise<string> {
    const result = await this.db.query(sql, params);
    return result.rows[0].t;
  }

  booking(id: string): Promise<string> {
    return this.text("select coalesce((select to_jsonb(b)::text from bookings b where b.id = $1::uuid), 'none') as t", [id]);
  }

  bookings(ids: string[]): Promise<string> {
    return this.text("select coalesce((select jsonb_agg(to_jsonb(b) order by b.id)::text from bookings b where b.id = any($1::uuid[])), '[]') as t", [ids]);
  }

  service(id: string): Promise<string> {
    return this.text("select coalesce((select to_jsonb(s)::text from services s where s.id = $1::uuid), 'none') as t", [id]);
  }

  card(id: string): Promise<string> {
    return this.text("select coalesce((select to_jsonb(c)::text from clients c where c.id = $1::uuid), 'none') as t", [id]);
  }

  note(id: string): Promise<string> {
    return this.text("select coalesce((select to_jsonb(n)::text from client_notes n where n.id = $1::uuid), 'none') as t", [id]);
  }

  notesOf(clientId: string): Promise<string> {
    return this.text("select coalesce((select jsonb_agg(to_jsonb(n) order by n.id)::text from client_notes n where n.client_id = $1::uuid), '[]') as t", [clientId]);
  }

  // The blocks that touch the Prague day (the whole row of each).
  blocksOfDay(isoDay: string): Promise<string> {
    return this.text(
      `select coalesce((select jsonb_agg(to_jsonb(b) order by b.starts_at, b.id)::text from blocks b
                         where b.starts_at < ($1::date + 1)::timestamp at time zone 'Europe/Prague' and b.ends_at > $1::date::timestamp at time zone 'Europe/Prague'), '[]') as t`,
      [isoDay],
    );
  }

  block(id: string): Promise<string> {
    return this.text("select coalesce((select to_jsonb(b)::text from blocks b where b.id = $1::uuid), 'none') as t", [id]);
  }

  schedule(): Promise<string> {
    return this.text("select coalesce((select jsonb_agg(to_jsonb(w) order by w.weekday)::text from weekly_schedule w), '[]') as t", []);
  }

  rules(): Promise<string> {
    return this.text("select coalesce((select to_jsonb(r)::text from booking_rules r where r.id = 1), 'none') as t", []);
  }

  contact(): Promise<string> {
    return this.text("select coalesce((select to_jsonb(c)::text from contact c where c.id = 1), 'none') as t", []);
  }

  async auditCount(action?: string): Promise<number> {
    const result = await this.db.query('select count(*)::int as n from audit_log where $1::text is null or action = $1::text', [action ?? null]);
    return result.rows[0].n;
  }

  // The database clock as text (for the window of audit rows "from just before step 3").
  async databaseNow(): Promise<string> {
    return this.text('select clock_timestamp()::text as t', []);
  }

  async auditSince(action: string, since: string): Promise<number> {
    const result = await this.db.query('select count(*)::int as n from audit_log where action = $1 and occurred_at >= $2::timestamptz', [action, since]);
    return result.rows[0].n;
  }

  async bookingsNamed(name: string): Promise<{ id: string; status: string; source: string | null }[]> {
    const result = await this.db.query('select id, status, source from bookings where customer_name = $1 order by created_at', [name]);
    return result.rows.map((row) => ({ id: row.id, status: row.status, source: row.source }));
  }

  async cardCountWithPhone(phone: string): Promise<number> {
    const result = await this.db.query('select count(*)::int as n from clients where phone = $1', [phone]);
    return result.rows[0].n;
  }

  async cardCountWithName(name: string): Promise<number> {
    const result = await this.db.query('select count(*)::int as n from clients where name = $1', [name]);
    return result.rows[0].n;
  }

  async cardCount(): Promise<number> {
    const result = await this.db.query('select count(*)::int as n from clients');
    return result.rows[0].n;
  }

  async serviceCountNamed(name: string): Promise<number> {
    const result = await this.db.query('select count(*)::int as n from services where name = $1', [name]);
    return result.rows[0].n;
  }

  async idOfServiceNamed(name: string): Promise<string> {
    const result = await this.db.query('select id from services where name = $1', [name]);
    if (result.rows.length !== 1) throw new Error(`expected one service named ${name}, found ${result.rows.length}`);
    return result.rows[0].id;
  }

  async idOfBlockOn(isoDay: string, from: string, to: string): Promise<string> {
    const result = await this.db.query(
      `select id from blocks where starts_at = ($1::date + $2::time) at time zone 'Europe/Prague' and ends_at = ($1::date + $3::time) at time zone 'Europe/Prague'`,
      [isoDay, from, to],
    );
    if (result.rows.length !== 1) throw new Error(`expected one block on ${isoDay} ${from}-${to}, found ${result.rows.length}`);
    return result.rows[0].id;
  }

  async attempts(address: string): Promise<boolean[]> {
    const result = await this.db.query('select succeeded from login_attempts where client_key = $1 order by id', [address]);
    return result.rows.map((row) => row.succeeded);
  }

  async submissions(address: string): Promise<number> {
    const result = await this.db.query('select count(*)::int as n from booking_submissions where client_key = $1', [address]);
    return result.rows[0].n;
  }

  // The row of one weekday of the schedule (1 = Monday): `closed` and the times as "HH:MM" (null when it has none).
  async weekdayRow(isoWeekday: number): Promise<{ closed: boolean; opensAt: string | null; closesAt: string | null }> {
    const result = await this.db.query(
      "select closed, to_char(opens_at, 'HH24:MI') as opens_at, to_char(closes_at, 'HH24:MI') as closes_at from weekly_schedule where weekday = $1",
      [isoWeekday],
    );
    if (result.rows.length !== 1) throw new Error(`BLOKOVÁNO: the schedule has no single row for the weekday ${isoWeekday}`);
    return { closed: result.rows[0].closed, opensAt: result.rows[0].opens_at, closesAt: result.rows[0].closes_at };
  }

  // The bookings (anybody's) that are not cancelled and not ended and lie outside the hours the schedule would have when the weekday
  // `isoWeekday` got the given hours and every other day kept its stored ones: saveScheduleAction asks first instead of saving when there
  // is one (app_src/src/modules/bookings/api.ts:561). Times are Prague "HH:MM".
  async bookingsOutsideNewHours(isoWeekday: number, opensAt: string, closesAt: string): Promise<number> {
    const result = await this.db.query(
      `with b as (select starts_at at time zone 'Europe/Prague' as s, ends_at at time zone 'Europe/Prague' as e
                    from bookings where status <> 'cancelled' and ends_at > now())
       select count(*)::int as n from b
         left join weekly_schedule w on w.weekday = extract(isodow from b.s)::int
        where b.s::date <> b.e::date
           or case when extract(isodow from b.s)::int = $1 then (b.s::time < $2::time or b.e::time > $3::time)
                   else (w.closed or w.opens_at is null or b.s::time < w.opens_at or b.e::time > w.closes_at) end`,
      [isoWeekday, opensAt, closesAt],
    );
    return result.rows[0].n;
  }

  // The bookings of any name that have this form token (a booking the owner's form saved).
  async bookingIdByName(name: string): Promise<string> {
    const found = await this.bookingsNamed(name);
    if (found.length !== 1) throw new Error(`expected one booking named ${name}, found ${found.length}`);
    return found[0].id;
  }
}
