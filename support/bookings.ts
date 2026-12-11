// Bookings the tests created through the form, found and removed by the unique client name the test chose.
// A service with a booking cannot be deleted, so these are removed before the services (see fixtures.ts).
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { uniquePhone } from './phones';
import { uniqueName, type PreparedService } from './services';

export type StoredBooking = {
  id: string;
  status: string;
  location: string;
  serviceName: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string | null;
  note: string | null;
  // Start in Prague time, split so a test compares day and time without time zone arithmetic.
  startsOnDay: string;
  startsAtTime: string;
  // End in Prague time ("HH:MM", on the same day for every booking the tests write).
  endsAtTime: string;
};

export class TestBookings {
  private readonly names: string[] = [];
  private readonly phones: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // Registers the client name for cleanup; call before the form is sent so a failing test still cleans up.
  track(customerName: string): void {
    this.names.push(customerName);
  }

  async findByCustomerName(customerName: string): Promise<StoredBooking[]> {
    const result = await this.db.query(
      `select id, status, location, service_name, customer_name, customer_phone, customer_address, note,
              to_char(starts_at at time zone 'Europe/Prague', 'YYYY-MM-DD') as starts_on_day,
              to_char(starts_at at time zone 'Europe/Prague', 'HH24:MI') as starts_at_time,
              to_char(ends_at at time zone 'Europe/Prague', 'HH24:MI') as ends_at_time
         from bookings where customer_name = $1`,
      [customerName],
    );
    return result.rows.map((row) => ({
      id: row.id,
      status: row.status,
      location: row.location,
      serviceName: row.service_name,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      customerAddress: row.customer_address,
      note: row.note,
      startsOnDay: row.starts_on_day,
      startsAtTime: row.starts_at_time,
      endsAtTime: row.ends_at_time,
    }));
  }

  // The start and the end of one booking as instants (milliseconds since 1970), read from the table.
  async instantsOf(bookingId: string): Promise<{ startsAtMs: number; endsAtMs: number }> {
    const result = await this.db.query(
      'select (extract(epoch from starts_at) * 1000)::bigint::text as starts_ms, (extract(epoch from ends_at) * 1000)::bigint::text as ends_ms from bookings where id = $1',
      [bookingId],
    );
    if (result.rows.length !== 1) throw new Error(`booking ${bookingId} not found`);
    return { startsAtMs: Number(result.rows[0].starts_ms), endsAtMs: Number(result.rows[0].ends_ms) };
  }

  // A booking of somebody else, written straight into the table as a precondition (not the behaviour under test): the
  // same service, day and time as the client's, so the client's own booking is then refused as taken. The name is
  // registered for cleanup first. `time` is Prague "HH:MM"; the end is the service's length later.
  async insertForeign(input: {
    service: PreparedService;
    isoDay: string;
    time: string;
    customerName: string;
    customerPhone: string;
    address: string;
  }): Promise<void> {
    await this.insertDirect({ ...input, location: 'client_home', note: null });
  }

  // A booking written straight into the table, outside the application and its checks (US-05/AK14: the table's own
  // checks). Every field not under test must be valid; the database may refuse the write, so the promise can reject
  // with the database error (its `code` is the SQLSTATE, `constraint` the check). The name is registered for cleanup
  // first, so a row that got in is removed. `time` is Prague "HH:MM"; the end is the service's length later.
  async insertDirect(input: {
    service: PreparedService;
    isoDay: string;
    time: string;
    customerName: string;
    customerPhone: string;
    location: 'client_home' | 'studio';
    address: string | null;
    note: string | null;
  }): Promise<void> {
    this.track(input.customerName);
    await this.db.query(
      `insert into bookings (service_id, starts_at, ends_at, customer_name, customer_phone, customer_address, note, status, form_token, location,
                             service_name, service_duration_minutes, service_price_czk)
       values ($1, ($2::date + $3::time) at time zone 'Europe/Prague',
               ($2::date + $3::time) at time zone 'Europe/Prague' + make_interval(mins => $4::int),
               $5, $6, $7, $11, 'pending', $8, $12, $9, $4::int, $10::int)`,
      [
        input.service.id,
        input.isoDay,
        input.time,
        input.service.durationMinutes,
        input.customerName,
        input.customerPhone,
        input.address,
        randomUUID(),
        input.service.name,
        input.service.priceCzk,
        input.note,
        input.location,
      ],
    );
  }

  // A booking of somebody else with the start, end, status and place the test chooses (US-02: what occupies time), written
  // straight into the table as a precondition. The end is not tied to the service's length; the app reads only start and
  // end. `from` and `to` are Prague "HH:MM" of `isoDay`; a cancelled booking is written as cancelled by the owner (the
  // table's check bookings_cancelled_by_with_status). A booking at the client's home needs an address of 5 to 200
  // characters, one at the studio none. The name is registered for cleanup first. Returns the id of the row.
  async insertOccupying(input: {
    service: PreparedService;
    isoDay: string;
    from: string;
    to: string;
    status: 'pending' | 'confirmed' | 'cancelled';
    location: 'client_home' | 'studio';
    address: string | null;
    customerName: string;
    customerPhone: string;
    // The client's note (optional, none when left out).
    note?: string | null;
  }): Promise<string> {
    this.track(input.customerName);
    const result = await this.db.query(
      `insert into bookings (service_id, starts_at, ends_at, customer_name, customer_phone, customer_address, note, status, cancelled_by,
                             form_token, location, service_name, service_duration_minutes, service_price_czk)
       values ($1, ($2::date + $3::time) at time zone 'Europe/Prague', ($2::date + $4::time) at time zone 'Europe/Prague',
               $5, $6, $7, $14, $8::text, case when $8::text = 'cancelled' then 'owner' else null end,
               $9, $10, $11, $12::int, $13::int)
       returning id`,
      [
        input.service.id,
        input.isoDay,
        input.from,
        input.to,
        input.customerName,
        input.customerPhone,
        input.address,
        input.status,
        randomUUID(),
        input.location,
        input.service.name,
        input.service.durationMinutes,
        input.service.priceCzk,
        input.note ?? null,
      ],
    );
    return result.rows[0].id;
  }

  // The owner cancels a booking (status cancelled, cancelled by the owner), written straight into the table as a precondition.
  async cancelByOwner(bookingId: string): Promise<void> {
    const result = await this.db.query(
      `update bookings set status = 'cancelled', cancelled_by = 'owner' where id = $1 and status in ('pending', 'confirmed')`,
      [bookingId],
    );
    if (result.rowCount !== 1) throw new Error(`booking ${bookingId} not found or not open, nothing was cancelled`);
  }

  // Status and Prague start and end of one booking.
  async stateOf(bookingId: string): Promise<{ status: string; startsAtTime: string; endsAtTime: string }> {
    const result = await this.db.query(
      `select status, to_char(starts_at at time zone 'Europe/Prague', 'HH24:MI') as starts_at_time,
              to_char(ends_at at time zone 'Europe/Prague', 'HH24:MI') as ends_at_time
         from bookings where id = $1`,
      [bookingId],
    );
    if (result.rows.length !== 1) throw new Error(`booking ${bookingId} not found`);
    const row = result.rows[0];
    return { status: row.status, startsAtTime: row.starts_at_time, endsAtTime: row.ends_at_time };
  }

  // How many bookings that are not cancelled start at this Prague time of this day (any client).
  async countOpenStartingAt(isoDay: string, time: string): Promise<number> {
    const result = await this.db.query(
      `select count(*)::int as n from bookings
        where status <> 'cancelled' and starts_at = ($1::date + $2::time) at time zone 'Europe/Prague'`,
      [isoDay, time],
    );
    return result.rows[0].n;
  }

  // Books every start the service can have on one day at the studio, back to back from the opening time on, so the day
  // has no free time left (a precondition, not the behaviour under test). Each booking has its own name and phone and is
  // registered for cleanup. `opensAt` and `closesAt` are Prague "HH:MM". Returns how many bookings were written.
  async occupyDay(input: { service: PreparedService; isoDay: string; opensAt: string; closesAt: string }): Promise<number> {
    const minutesOf = (time: string): number => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
    const timeOf = (minutes: number): string => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
    const step = input.service.durationMinutes;
    let written = 0;
    for (let start = minutesOf(input.opensAt); start + step <= minutesOf(input.closesAt); start += step) {
      await this.insertDirect({
        service: input.service,
        isoDay: input.isoDay,
        time: timeOf(start),
        customerName: uniqueName('QA Obsazeno'),
        customerPhone: uniquePhone(),
        location: 'studio',
        address: null,
        note: null,
      });
      written += 1;
    }
    return written;
  }

  // Registers a phone for cleanup: for a test whose client name is not unique (a one-character name), the booking
  // is found and removed by the unique phone.
  trackPhone(customerPhone: string): void {
    this.phones.push(customerPhone);
  }

  async findByPhone(customerPhone: string): Promise<StoredBooking[]> {
    const result = await this.db.query(
      `select id, status, location, service_name, customer_name, customer_phone, customer_address, note,
              to_char(starts_at at time zone 'Europe/Prague', 'YYYY-MM-DD') as starts_on_day,
              to_char(starts_at at time zone 'Europe/Prague', 'HH24:MI') as starts_at_time,
              to_char(ends_at at time zone 'Europe/Prague', 'HH24:MI') as ends_at_time
         from bookings where customer_phone = $1`,
      [customerPhone],
    );
    return result.rows.map((row) => ({
      id: row.id,
      status: row.status,
      location: row.location,
      serviceName: row.service_name,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      customerAddress: row.customer_address,
      note: row.note,
      startsOnDay: row.starts_on_day,
      startsAtTime: row.starts_at_time,
      endsAtTime: row.ends_at_time,
    }));
  }

  // The snapshot of the service that the booking keeps (name, length, price at the time it was made).
  async serviceSnapshotOf(bookingId: string): Promise<{ name: string; durationMinutes: number; priceCzk: number }> {
    const result = await this.db.query('select service_name, service_duration_minutes, service_price_czk from bookings where id = $1', [bookingId]);
    if (result.rows.length !== 1) throw new Error(`booking ${bookingId} not found`);
    const row = result.rows[0];
    return { name: row.service_name, durationMinutes: row.service_duration_minutes, priceCzk: row.service_price_czk };
  }

  // Which of these client names have a row in the table now.
  async namesStored(customerNames: string[]): Promise<string[]> {
    const result = await this.db.query('select customer_name from bookings where customer_name = any($1::text[])', [customerNames]);
    return result.rows.map((row) => row.customer_name);
  }

  async removeByCustomerName(customerName: string): Promise<void> {
    await this.removeNames([customerName]);
  }

  async removeTracked(): Promise<void> {
    await this.removeNames(this.names);
    this.names.length = 0;
    if (this.phones.length > 0) await this.db.query('delete from bookings where customer_phone = any($1::text[])', [this.phones]);
    this.phones.length = 0;
  }

  private async removeNames(names: string[]): Promise<void> {
    if (names.length === 0) return;
    await this.db.query('delete from bookings where customer_name = any($1::text[])', [names]);
  }
}
