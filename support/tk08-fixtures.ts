// Fixtures of the batch TK-08 on top of support/fixtures.ts (the same `test` and `expect`, with one more fixture):
// - testClientCards: a card of the card file written straight into the table as a precondition (TC-08-66, TC-08-69), because
//   the sets of helpers have no way to create one without confirming a booking. The card has no booking, so it can be deleted
//   by its id after the test, also when the test fails.
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { expect, test as base } from './fixtures';

export { expect };

export class TestClientCards {
  private readonly ids: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // `phone` must be in the stored form "777 123 456" (the table checks it); `name` 1 to 100 characters without spaces at the edges.
  async create(name: string, phone: string): Promise<string> {
    const id = randomUUID();
    this.ids.push(id);
    await this.db.query('insert into clients (id, name, phone) values ($1, $2, $3)', [id, name, phone]);
    return id;
  }

  async removeCreated(): Promise<void> {
    if (this.ids.length === 0) return;
    await this.db.query('delete from clients where id = any($1::uuid[])', [this.ids]);
    this.ids.length = 0;
  }
}

export const test = base.extend<{ testClientCards: TestClientCards }>({
  testClientCards: async ({ db }, use) => {
    const cards = new TestClientCards(db);
    await use(cards);
    await cards.removeCreated();
  },
});
