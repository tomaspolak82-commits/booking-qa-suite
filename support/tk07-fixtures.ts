// Fixtures and data preparation of the batches TK-07 (accessibility, responsiveness) on top of support/fixtures.ts (same `test` and `expect`).
// - tk07Cards: cards of the card file that a test caused (the owner confirms a booking with "Nový klient", or the test writes one).
//   They are removed after the test, also when it fails: the bookings that point to them first, then the notes, then the cards.
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { TEST_SERVICE } from '../data/booking-data';
import { firstOpenDayFromDayAfterTomorrow, openDayAfter, type CalendarDay } from './dates';
import { requireEmptyDays } from './empty-days';
import { expect, test as base } from './fixtures';
import { uniquePhone } from './phones';
import { uniqueName, type PreparedService, type TestServices } from './services';
import type { TestBookings } from './bookings';

export { expect };

export class Tk07Cards {
  private readonly names: string[] = [];
  private readonly ids: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // A card the application will write for this customer name (confirming with "Nový klient", the manual form).
  trackName(name: string): void {
    this.names.push(name);
  }

  // A card written straight into the table; the phone must be in the stored form "777 123 456".
  async create(name: string, phone: string): Promise<string> {
    const id = randomUUID();
    this.ids.push(id);
    await this.db.query('insert into clients (id, name, phone) values ($1, $2, $3)', [id, name, phone]);
    return id;
  }

  // The ID of the card with this name; a missing or a doubled card stops the test.
  async idOf(name: string): Promise<string> {
    const result = await this.db.query('select id from clients where name = $1', [name]);
    if (result.rows.length !== 1) throw new Error(`expected one card named "${name}", found ${result.rows.length}`);
    return result.rows[0].id;
  }

  // The name and the phone of a card as the database holds them.
  async row(id: string): Promise<{ name: string; phone: string }> {
    const result = await this.db.query('select name, phone from clients where id = $1', [id]);
    if (result.rows.length !== 1) throw new Error(`the card ${id} is not in the database`);
    return { name: result.rows[0].name, phone: result.rows[0].phone };
  }

  async removeAll(): Promise<void> {
    const found = await this.db.query('select id from clients where name = any($1::text[]) or id = any($2::uuid[])', [this.names, this.ids]);
    const ids = found.rows.map((row) => row.id);
    if (ids.length > 0) {
      await this.db.query('delete from bookings where client_id = any($1::uuid[])', [ids]);
      await this.db.query('delete from client_notes where client_id = any($1::uuid[])', [ids]);
      await this.db.query('delete from clients where id = any($1::uuid[])', [ids]);
    }
    this.names.length = 0;
    this.ids.length = 0;
  }
}

export const test = base.extend<{ tk07Cards: Tk07Cards }>({
  tk07Cards: async ({ db, testBookings, testServices }, use) => {
    void testBookings;
    void testServices;
    const cards = new Tk07Cards(db);
    await use(cards);
    await cards.removeAll();
  },
});

type Fixtures = { db: pg.Pool; testServices: TestServices; testBookings: TestBookings };

export type ClientDay = { service: PreparedService; day: CalendarDay };

// The service and the day D of a test that needs the booking form with free times: an own active service and the first open day from the day
// after tomorrow, with nothing of anybody else on it or next to it (BLOKOVÁNO otherwise).
export async function prepareClientDay(fixtures: Pick<Fixtures, 'db' | 'testServices'>): Promise<ClientDay> {
  const day = firstOpenDayFromDayAfterTomorrow();
  await requireEmptyDays(fixtures.db, [day.iso]);
  const service = await fixtures.testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
  return { service, day };
}

// The same with the next open day D2 after D (TC-07-68).
export async function prepareTwoClientDays(fixtures: Pick<Fixtures, 'db' | 'testServices'>): Promise<ClientDay & { day2: CalendarDay }> {
  const day = firstOpenDayFromDayAfterTomorrow();
  const day2 = openDayAfter(day);
  await requireEmptyDays(fixtures.db, [day.iso, day2.iso]);
  const service = await fixtures.testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
  return { service, day, day2 };
}

export type OwnerData = {
  service: PreparedService;
  day: CalendarDay;
  // The pending booking A and the pending booking B (B is confirmed by the owner when a test needs a card and an audit record).
  pending: { id: string; name: string; phone: string };
  second: { id: string; name: string; phone: string };
};

// Two pending bookings of the test on D (09:00 and 10:00, 60 minutes each, at the studio). Free times remain on D.
export async function prepareOwnerData(fixtures: Fixtures, options: { emptyDay?: boolean; longName?: string } = {}): Promise<OwnerData> {
  const day = firstOpenDayFromDayAfterTomorrow();
  if (options.emptyDay) await requireEmptyDays(fixtures.db, [day.iso]);
  const service = await fixtures.testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
  const write = async (from: string, to: string, name: string) => {
    const phone = uniquePhone();
    const id = await fixtures.testBookings.insertOccupying({
      service,
      isoDay: day.iso,
      from,
      to,
      status: 'pending',
      location: 'studio',
      address: null,
      customerName: name,
      customerPhone: phone,
    });
    return { id, name, phone };
  };
  const pending = await write('09:00', '10:00', options.longName ?? uniqueName('QA Cekajici'));
  // 13:00, not right after the first: the pause between two bookings would make a saved change ask for a confirmation.
  const second = await write('13:00', '14:00', uniqueName('QA Druha'));
  return { service, day, pending, second };
}

// Three bookings of the test on D: pending 09:00, confirmed 10:00, cancelled 11:00 (by the owner), 60 minutes each, at the studio.
export async function writeThreeStates(
  data: { service: PreparedService; day: CalendarDay },
  testBookings: TestBookings,
): Promise<{ pending: string; confirmed: string; cancelled: string }> {
  const names = { pending: uniqueName('QA Cekajici'), confirmed: uniqueName('QA Potvrzena'), cancelled: uniqueName('QA Zrusena') };
  const base = { service: data.service, isoDay: data.day.iso, location: 'studio' as const, address: null };
  const row = (from: string, to: string, status: 'pending' | 'confirmed' | 'cancelled', customerName: string) =>
    testBookings.insertOccupying({ ...base, from, to, status, customerName, customerPhone: uniquePhone() });
  await row('09:00', '10:00', 'pending', names.pending);
  await row('10:00', '11:00', 'confirmed', names.confirmed);
  await row('11:00', '12:00', 'cancelled', names.cancelled);
  return names;
}

// The length of a service as the database holds it.
export async function storedDuration(db: pg.Pool, serviceId: string): Promise<number> {
  const result = await db.query('select duration_minutes from services where id = $1', [serviceId]);
  if (result.rows.length !== 1) throw new Error(`service ${serviceId} not found`);
  return result.rows[0].duration_minutes;
}
