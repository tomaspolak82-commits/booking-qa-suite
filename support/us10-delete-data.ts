// Database side of the batch US-10 "Smazání rezervace" (docs/test-cases/US-10-smazani-rezervace.md): reading of a booking and of its audit
// records, the few writes that are a precondition (a raised version, a service switched on again, rows of the counter of an address) and
// the cleanup of everything the owner's actions made for the test (audit records of the test's own bookings, cards of the card file).
// Nothing here is a locator. The bookings themselves are removed by the fixture testBookings (it is torn down after deleteData).
import type pg from 'pg';
import type { Reply } from './us12-copies';
import { toEntry, type AuditEntry } from './tk06-audit';

export type BookingRow = {
  status: string;
  version: number;
  cancelledBy: string | null;
  note: string | null;
  customerName: string;
  customerPhone: string;
  location: string;
  serviceName: string;
  startsAt: Date;
};

const AUDIT_COLUMNS = `id::text as id, occurred_at::text as occurred_at, action, actor, entity_id,
  "before"::jsonb as before_values, "after"::jsonb as after_values, to_jsonb(audit_log)::text as whole`;

export class DeleteData {
  private readonly bookingIds: string[] = [];
  private readonly cardPhones: string[] = [];
  private readonly submissionIds: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // Call for every booking of the test (also one the application makes), so its audit records are removed afterwards.
  trackBooking(bookingId: string): void {
    this.bookingIds.push(bookingId);
  }

  // The confirmation of a booking makes a card of the card file from its phone; the card is removed after the test.
  trackCardPhone(phone: string): void {
    this.cardPhones.push(phone);
  }

  // The row of the booking, or undefined when there is none (the booking is deleted).
  async row(bookingId: string): Promise<BookingRow | undefined> {
    const result = await this.db.query(
      `select status, version, cancelled_by, note, customer_name, customer_phone, location, service_name, starts_at
         from bookings where id = $1`,
      [bookingId],
    );
    if (result.rows.length === 0) return undefined;
    const row = result.rows[0];
    return {
      status: row.status,
      version: row.version,
      cancelledBy: row.cancelled_by,
      note: row.note,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      location: row.location,
      serviceName: row.service_name,
      startsAt: row.starts_at,
    };
  }

  // Every column of the row as JSON text (undefined when there is no row): two snapshots are equal when nothing in the row changed.
  async snapshot(bookingId: string): Promise<string | undefined> {
    const result = await this.db.query('select to_jsonb(b)::text as whole from bookings b where id = $1', [bookingId]);
    return result.rows.length === 0 ? undefined : result.rows[0].whole;
  }

  // The audit records about one entity (a booking, a card), oldest first. The order of writing is the order of `id`, not of the time:
  // the time of a record is the start of its transaction.
  async auditOf(entityId: string): Promise<AuditEntry[]> {
    const result = await this.db.query(`select ${AUDIT_COLUMNS} from audit_log where entity_id = $1 order by id`, [entityId]);
    return result.rows.map(toEntry);
  }

  // The number of rows of the booking itself in `bookings` for all the ids (a deleted booking has none).
  async countRows(bookingIds: string[]): Promise<number> {
    const result = await this.db.query('select count(*)::int as n from bookings where id = any($1::uuid[])', [bookingIds]);
    return result.rows[0].n;
  }

  // The number of the version is raised straight in the table, instead of a change made in a second tab (TC-10-27, "Předpoklady").
  async raiseVersion(bookingId: string, version: number): Promise<void> {
    const result = await this.db.query('update bookings set version = $2 where id = $1', [bookingId, version]);
    if (result.rowCount !== 1) throw new Error(`booking ${bookingId} not found, its version was not raised`);
  }

  // Switches a service on again after the test switched it off (support/services.ts only switches off).
  async activateService(serviceId: string): Promise<void> {
    const result = await this.db.query('update services set active = true where id = $1', [serviceId]);
    if (result.rowCount !== 1) throw new Error(`service ${serviceId} not found, nothing was switched on`);
  }

  // Adds rows to the counter of bookings of one address until it counts `total` of them in the last hour (TC-10-34), and remembers
  // them, so removeAdded() takes away only these. An address that has `total` or more already is a wrong preparation.
  async topUpSubmissions(address: string, total: number): Promise<number> {
    const counted = await this.db.query(
      `select count(*)::int as n from booking_submissions where client_key = $1 and saved_at > now() - interval '1 hour'`,
      [address],
    );
    const missing = total - counted.rows[0].n;
    if (missing <= 0) throw new Error(`BLOKOVÁNO: the address ${address} already counts ${counted.rows[0].n} bookings in the last hour`);
    const inserted = await this.db.query(
      `insert into booking_submissions (client_key, saved_at)
       select $1::text, now() - g * interval '1 second' from generate_series(1, $2::int) as g
       returning id::text as id`,
      [address, missing],
    );
    for (const row of inserted.rows) this.submissionIds.push(row.id);
    return missing;
  }

  async removeAdded(): Promise<void> {
    if (this.submissionIds.length === 0) return;
    await this.db.query('delete from booking_submissions where id = any($1::uuid[])', [this.submissionIds]);
    this.submissionIds.length = 0;
  }

  // Cleanup at the end of the test, also when it fails: the bookings that point to a card made for the test, then the card and its
  // records, then the audit records of the test's own bookings, at last the rows of the counter that were added.
  async removeAll(): Promise<void> {
    try {
      const cards =
        this.cardPhones.length === 0
          ? []
          : (await this.db.query('select id::text as id from clients where phone = any($1::text[])', [this.cardPhones])).rows.map((row) => row.id as string);
      if (cards.length > 0) {
        await this.db.query('delete from bookings where client_id = any($1::uuid[])', [cards]);
        await this.db.query('delete from client_notes where client_id = any($1::uuid[])', [cards]);
      }
      const entities = [...this.bookingIds, ...cards];
      if (entities.length > 0) await this.db.query('delete from audit_log where entity_id = any($1::text[])', [entities]);
      if (cards.length > 0) await this.db.query('delete from clients where id = any($1::uuid[])', [cards]);
    } finally {
      this.bookingIds.length = 0;
      this.cardPhones.length = 0;
      await this.removeAdded();
    }
  }
}

// The fingerprint a server answer carries (state "confirm"). An answer without one is a failure of the test with the start of the answer,
// never a made-up value.
export function fingerprintOf(reply: Reply, what: string): string {
  const fingerprint = reply.state?.fingerprint;
  if (fingerprint === undefined || fingerprint === '') {
    throw new Error(`${what}: the answer carries no fingerprint (HTTP ${reply.status}, state ${JSON.stringify(reply.state)}, redirect ${String(reply.redirect)})`);
  }
  return fingerprint;
}

// A caller that waited too long cannot say anything about a spent ALTCHA solution: the challenge lasts 10 minutes and an expired one
// is refused as BOT_CHECK_FAILED before the check of use (docs/test-cases/US-10-smazani-rezervace.md, "ALTCHA (jen AK15)").
const CHALLENGE_SAFE_MS = 5 * 60 * 1000;
export function requireYoungChallenge(sentAtMs: number): void {
  const age = Date.now() - sentAtMs;
  if (age > CHALLENGE_SAFE_MS) throw new Error(`BLOKOVÁNO: příprava trvala příliš dlouho (${Math.round(age / 1000)} s od odeslání prvního formuláře, limit ${CHALLENGE_SAFE_MS / 1000} s)`);
}
