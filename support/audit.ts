// Read-only views of the audit log and of the per-address booking counter (tables audit_log, booking_submissions).
// These tables are not cleaned between tests (the whole audit_log is kept, docs/decisions.md), so a test compares a
// difference against the state taken just before it acts and looks at its own rows, never at an absolute number.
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

// Makes the write of an audit record fail on purpose (docs/decisions.md, "Vyvolání chyby zápisu auditu"): a rule in
// qa.audit_fail_rules, read by a trigger on audit_log that the test run installs. A rule matches an action and the
// beginning of the client name of the booking the record belongs to. The rule is removed by disarm() and, if the test
// fails before that, by the fixture (fixtures.ts), so it never leaks into another test.
export class TestAuditFailure {
  private readonly armed: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  async arm(action: string, customerNamePrefix: string): Promise<void> {
    // Registered before the insert, so a rule that got in is removed even when the insert reports an error.
    this.armed.push(customerNamePrefix);
    await this.db.query('insert into qa.audit_fail_rules (action, customer_name_prefix) values ($1, $2)', [action, customerNamePrefix]);
  }

  async disarm(): Promise<void> {
    if (this.armed.length === 0) return;
    await this.db.query('delete from qa.audit_fail_rules where customer_name_prefix = any($1::text[])', [this.armed]);
    this.armed.length = 0;
  }
}

// The address this test sends in x-forwarded-for (fixtures.ts, extraHTTPHeaders); the app counts bookings by it.
export function clientAddressOf(headers: Record<string, string> | undefined): string {
  const address = headers?.['x-forwarded-for'];
  if (!address) throw new Error('the test has no x-forwarded-for header: extraHTTPHeaders fixture did not run');
  return address;
}
