// Read-only views of the audit log and of the per-address booking counter (tables audit_log, booking_submissions).
// These tables are not cleaned after tests (cleaned before the audit log tests of US-18, docs/decisions.md), so a test
// compares a difference against the state taken just before it acts, never an absolute number.
import type pg from 'pg';

export class TestAudit {
  constructor(private readonly db: pg.Pool) {}

  // All rows with the action "booking.created" (any booking).
  async bookingCreatedCount(): Promise<number> {
    const result = await this.db.query("select count(*)::int as n from audit_log where action = 'booking.created'");
    return result.rows[0].n;
  }

  // Rows "booking.created" of one booking (entity_id is the booking id).
  async bookingCreatedFor(bookingId: string): Promise<number> {
    const result = await this.db.query("select count(*)::int as n from audit_log where action = 'booking.created' and entity_id = $1", [bookingId]);
    return result.rows[0].n;
  }

  // Rows of the counter of saved bookings for one client address (x-forwarded-for of the test).
  async submissionsFor(clientAddress: string): Promise<number> {
    const result = await this.db.query('select count(*)::int as n from booking_submissions where client_key = $1', [clientAddress]);
    return result.rows[0].n;
  }
}

// The address this test sends in x-forwarded-for (fixtures.ts, extraHTTPHeaders); the app counts bookings by it.
export function clientAddressOf(headers: Record<string, string> | undefined): string {
  const address = headers?.['x-forwarded-for'];
  if (!address) throw new Error('the test has no x-forwarded-for header: extraHTTPHeaders fixture did not run');
  return address;
}
