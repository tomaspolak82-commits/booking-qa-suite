// Bookings the tests created through the form, found and removed by the unique client name the test chose.
// A service with a booking cannot be deleted, so these are removed before the services (see fixtures.ts).
import type pg from 'pg';

export type StoredBooking = {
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
};

export class TestBookings {
  private readonly names: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // Registers the client name for cleanup; call before the form is sent so a failing test still cleans up.
  track(customerName: string): void {
    this.names.push(customerName);
  }

  async findByCustomerName(customerName: string): Promise<StoredBooking[]> {
    const result = await this.db.query(
      `select status, location, service_name, customer_name, customer_phone, customer_address, note,
              to_char(starts_at at time zone 'Europe/Prague', 'YYYY-MM-DD') as starts_on_day,
              to_char(starts_at at time zone 'Europe/Prague', 'HH24:MI') as starts_at_time
         from bookings where customer_name = $1`,
      [customerName],
    );
    return result.rows.map((row) => ({
      status: row.status,
      location: row.location,
      serviceName: row.service_name,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      customerAddress: row.customer_address,
      note: row.note,
      startsOnDay: row.starts_on_day,
      startsAtTime: row.starts_at_time,
    }));
  }

  async removeByCustomerName(customerName: string): Promise<void> {
    await this.removeNames([customerName]);
  }

  async removeTracked(): Promise<void> {
    await this.removeNames(this.names);
    this.names.length = 0;
  }

  private async removeNames(names: string[]): Promise<void> {
    if (names.length === 0) return;
    await this.db.query('delete from bookings where customer_name = any($1::text[])', [names]);
  }
}
