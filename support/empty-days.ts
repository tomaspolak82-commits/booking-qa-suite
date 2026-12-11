// Precondition of a test that compares whole lists of times: nothing of anybody else may be on the days the application reads.
// The application reads bookings and blocks of the day before and after as well (pause around the first and last massage,
// app_src/src/modules/bookings/api.ts, dayInput), so the check covers D-1 to D+1 of every given day.
// It only reports: nothing is deleted or tidied, foreign data is for the person who owns the database to decide about.
import type pg from 'pg';

// Throws "BLOKOVÁNO: ..." with the list of found records when a day or its neighbours hold a booking that is not cancelled
// or a block. Call it in the preparation of the test, before the test writes its own data.
export async function requireEmptyDays(db: pg.Pool, isoDays: string[]): Promise<void> {
  const found: string[] = [];
  for (const isoDay of isoDays) {
    const bookings = await db.query(
      `select id, status, customer_name,
              to_char(starts_at at time zone 'Europe/Prague', 'YYYY-MM-DD HH24:MI') as starts,
              to_char(ends_at at time zone 'Europe/Prague', 'HH24:MI') as ends
         from bookings
        where status <> 'cancelled'
          and starts_at < ($1::date + 2)::timestamp at time zone 'Europe/Prague'
          and ends_at > ($1::date - 1)::timestamp at time zone 'Europe/Prague'
        order by starts_at`,
      [isoDay],
    );
    for (const row of bookings.rows) found.push(`booking ${row.id} (${row.status}, ${row.customer_name}) ${row.starts}-${row.ends}`);
    const blocks = await db.query(
      `select id,
              to_char(starts_at at time zone 'Europe/Prague', 'YYYY-MM-DD HH24:MI') as starts,
              to_char(ends_at at time zone 'Europe/Prague', 'YYYY-MM-DD HH24:MI') as ends
         from blocks
        where starts_at < ($1::date + 2)::timestamp at time zone 'Europe/Prague'
          and ends_at > ($1::date - 1)::timestamp at time zone 'Europe/Prague'
        order by starts_at`,
      [isoDay],
    );
    for (const row of blocks.rows) found.push(`block ${row.id} ${row.starts} to ${row.ends}`);
  }
  if (found.length > 0) {
    throw new Error(`BLOKOVÁNO: the days ${isoDays.join(', ')} (and their neighbours) are not empty, found: ${[...new Set(found)].join('; ')}`);
  }
}
