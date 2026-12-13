// Reads of the batch US-01 from the _test database: facts the tests compare with (nothing is written here).
import type pg from 'pg';

// The service a booking belongs to.
export async function bookingServiceIdOf(db: pg.Pool, bookingId: string): Promise<string> {
  const result = await db.query('select service_id from bookings where id = $1', [bookingId]);
  if (result.rows.length !== 1) throw new Error(`booking ${bookingId} not found`);
  return result.rows[0].service_id;
}

export async function serviceIsActive(db: pg.Pool, serviceId: string): Promise<boolean> {
  const result = await db.query('select active from services where id = $1', [serviceId]);
  if (result.rows.length !== 1) throw new Error(`service ${serviceId} not found`);
  return result.rows[0].active;
}

// The scenario of TC-01-12 assumes service A is the first of the list; another order of this database is BLOKOVÁNO, never an edit of the expectation.
export function requireFirstOffered(actualFirst: string, expectedFirst: string): void {
  if (actualFirst !== expectedFirst) {
    throw new Error(`BLOKOVÁNO: the first service of the list is "${actualFirst}", not "${expectedFirst}": the order of names of this database differs`);
  }
}

export async function activeServiceCount(db: pg.Pool): Promise<number> {
  const result = await db.query('select count(*)::int as n from services where active');
  return result.rows[0].n;
}
