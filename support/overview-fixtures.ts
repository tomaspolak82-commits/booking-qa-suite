// Fixtures of the batch US-09 on top of support/fixtures.ts (the same `test` and `expect`, with one more fixture):
// - confirmedCards: the cards of the card file that confirming a booking from the overview creates (a new client for a new name
//   and phone). A card cannot be deleted while a booking points to it (bookings.client_id, no cascade), so the fixture removes the
//   bookings of the test first and the cards after them; it is torn down before the fixtures it depends on, also when the test fails.
import type pg from 'pg';
import { expect, test as base } from './fixtures';

export { expect };

export class ConfirmedCards {
  private readonly names: string[] = [];
  private readonly phones: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // Call before the owner confirms a booking, so a failing test still cleans up. `storedPhone` is the phone as the booking keeps it.
  track(customerName: string, storedPhone: string): void {
    this.names.push(customerName);
    this.phones.push(storedPhone);
  }

  async removeAll(): Promise<void> {
    if (this.names.length > 0) await this.db.query('delete from bookings where customer_name = any($1::text[])', [this.names]);
    if (this.phones.length > 0) await this.db.query('delete from clients where phone = any($1::text[])', [this.phones]);
    this.names.length = 0;
    this.phones.length = 0;
  }
}

export const test = base.extend<{ confirmedCards: ConfirmedCards }>({
  confirmedCards: async ({ db, testBookings }, use) => {
    void testBookings;
    const cards = new ConfirmedCards(db);
    await use(cards);
    await cards.removeAll();
  },
});
