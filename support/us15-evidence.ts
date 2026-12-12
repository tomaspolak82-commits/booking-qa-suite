// Evidence read from the database by the batch US-15 (nothing is written here): whole rows of bookings for the "unchanged" checks,
// the bookings of one service, and the new rows of the audit log. The audit log is not cleaned between tests (docs/decisions.md), so
// a test notes the last id before it acts and looks only at the rows after it (support/us15-settings.ts holds what the batch writes).
import type pg from 'pg';

// The whole rows of these bookings (every column, including the version and the snapshot of the service), in the order of the id.
// A test reads them before an action and compares them with the rows after it.
export async function fullBookingRows(db: pg.Pool, ids: string[]): Promise<Record<string, unknown>[]> {
  const result = await db.query('select * from bookings where id = any($1::uuid[]) order by id', [ids]);
  if (result.rows.length !== ids.length) throw new Error(`BLOKOVÁNO: ${ids.length} bookings were expected in the table, ${result.rows.length} found`);
  return result.rows;
}

export type ServiceBooking = { id: string; status: string; customerName: string; startsOnDay: string; startsAtTime: string };

// Every booking of one service of the test (the service is the test's own, so the rows are the test's own).
export async function bookingsOfService(db: pg.Pool, serviceId: string): Promise<ServiceBooking[]> {
  const result = await db.query(
    `select id, status, customer_name,
            to_char(starts_at at time zone 'Europe/Prague', 'YYYY-MM-DD') as starts_on_day,
            to_char(starts_at at time zone 'Europe/Prague', 'HH24:MI') as starts_at_time
       from bookings where service_id = $1 order by starts_at, id`,
    [serviceId],
  );
  return result.rows.map((row) => ({
    id: row.id,
    status: row.status,
    customerName: row.customer_name,
    startsOnDay: row.starts_on_day,
    startsAtTime: row.starts_at_time,
  }));
}

export type AuditRow = { id: string; action: string; actor: string; entityId: string; before: Record<string, string> | null; after: Record<string, string> | null };

// The id of the newest audit record (0 for an empty log), as text.
export async function lastAuditId(db: pg.Pool): Promise<string> {
  const result = await db.query('select coalesce(max(id), 0)::text as id from audit_log');
  return result.rows[0].id;
}

// The audit records written after the given id, oldest first.
export async function auditRowsAfter(db: pg.Pool, id: string): Promise<AuditRow[]> {
  const result = await db.query(
    `select id::text as id, action, actor, entity_id, "before"::jsonb as before_values, "after"::jsonb as after_values
       from audit_log where id > $1::bigint order by id`,
    [id],
  );
  return result.rows.map((row) => ({
    id: row.id,
    action: row.action,
    actor: row.actor,
    entityId: row.entity_id,
    before: row.before_values,
    after: row.after_values,
  }));
}
