// Fixtures of the batches US-17 on top of support/fixtures.ts (the same `test` and `expect`, with two more fixtures):
// - clientCards: cards, notes and bookings of the card file written by the test (support/client-cards.ts). A booking with a card cannot
//   outlive the card (bookings.client_id, no cascade), so the fixture removes bookings, notes and cards in this order; it depends on
//   testServices and testBookings, so it is torn down before them, also when the test fails.
// - clientAuditFailure: a rule that makes the audit write of one action about one card fail (qa.audit_fail_rules, installed by the test
//   run, scripts/lib/test-db.mjs). The rules the test armed are removed afterwards, also when it fails.
import type pg from 'pg';
import { TestClientCards } from './client-cards';
import { ClientRowLock } from './client-race';
import { expect, test as base } from './fixtures';

export { expect };

export class ClientAuditFailure {
  private readonly armed: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // The next audit row of `action` about the entity `entityId` (the id of the card) fails to be written.
  async arm(action: string, entityId: string): Promise<void> {
    // Registered before the insert, so a rule that got in is removed even when the insert reports an error.
    this.armed.push(entityId);
    await this.db.query('insert into qa.audit_fail_rules (action, entity_id) values ($1, $2)', [action, entityId]);
  }

  async disarm(): Promise<void> {
    if (this.armed.length === 0) return;
    await this.db.query('delete from qa.audit_fail_rules where entity_id = any($1::text[])', [this.armed]);
    this.armed.length = 0;
  }
}

export const test = base.extend<{ clientCards: TestClientCards; clientAuditFailure: ClientAuditFailure; clientRowLock: ClientRowLock }>({
  // The lock of a client's row for a race (support/client-race.ts). It depends on clientCards, so it is torn down first: the lock is
  // released before the cleanup deletes the clients, also when the test fails.
  clientRowLock: async ({ db, clientCards }, use) => {
    void clientCards;
    const lock = new ClientRowLock(db);
    await use(lock);
    await lock.release();
  },

  clientCards: async ({ db, testServices, testBookings }, use) => {
    void testServices;
    void testBookings;
    const cards = new TestClientCards(db);
    await use(cards);
    await cards.removeAll();
  },

  clientAuditFailure: async ({ db }, use) => {
    const failure = new ClientAuditFailure(db);
    await use(failure);
    await failure.disarm();
  },
});
