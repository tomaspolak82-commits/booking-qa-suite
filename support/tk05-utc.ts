// The start of a booking in world time (UTC), read from the table with an explicit zone, so it does not depend on the time zone of
// the database connection (batch TK-05, "Databáze"). The format is "YYYY-MM-DD HH:MM".
import type pg from 'pg';

export async function utcStartOf(db: pg.Pool, bookingId: string): Promise<string> {
  const result = await db.query(`select to_char(starts_at at time zone 'UTC', 'YYYY-MM-DD HH24:MI') as starts from bookings where id = $1`, [bookingId]);
  if (result.rows.length !== 1) throw new Error(`booking ${bookingId} not found`);
  return result.rows[0].starts;
}
