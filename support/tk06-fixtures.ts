// Fixtures of the batches TK-06 on top of support/fixtures.ts (the same `test` and `expect`, with more fixtures):
// - auditTrail: the audit log as it was when the test started; the rows the test made are removed afterwards, also when it fails;
// - entityFailure: a rule that makes the audit write of one entity fail; removed afterwards, also when the test fails;
// - cards: cards of the card file (written by the test or made by the application), removed afterwards after their bookings;
// - managedServices: reads services, removes the ones the owner made (support/managed-services.ts);
// - settingsGuard: schedule, rules and contact phone as they were, put back afterwards (support/us15-settings.ts);
// - the options the judges of the run give (docs/decisions.md, 2026-12-12): the technical log and the side database.
import { expect, test as base } from './fixtures';
import { EntityAuditFailure, AuditTrail } from './tk06-audit';
import { Tk06Cards } from './tk06-cards';
import { ManagedServices } from './managed-services';
import { SettingsGuard } from './us15-settings';

export { expect };

type Tk06Fixtures = {
  auditTrail: AuditTrail;
  entityFailure: EntityAuditFailure;
  cards: Tk06Cards;
  managedServices: ManagedServices;
  settingsGuard: SettingsGuard;
};

type Tk06Options = {
  serverLogUrl: string;
  sideDatabaseUrl: string;
  sideDatabaseServiceUrl: string;
};

export const test = base.extend<Tk06Fixtures, Tk06Options>({
  serverLogUrl: ['', { option: true, scope: 'worker' }],
  sideDatabaseUrl: ['', { option: true, scope: 'worker' }],
  sideDatabaseServiceUrl: ['', { option: true, scope: 'worker' }],

  auditTrail: async ({ db }, use) => {
    const trail = await AuditTrail.start(db);
    await use(trail);
    await trail.removeSinceStart();
  },

  entityFailure: async ({ db }, use) => {
    const failure = new EntityAuditFailure(db);
    await use(failure);
    await failure.disarm();
  },

  cards: async ({ db }, use) => {
    const cards = new Tk06Cards(db);
    await use(cards);
    await cards.removeAll();
  },

  managedServices: async ({ db }, use) => {
    const managed = new ManagedServices(db);
    await use(managed);
    await managed.removeAll();
  },

  settingsGuard: async ({ db }, use) => {
    const guard = await SettingsGuard.remember(db);
    await use(guard);
    await guard.restore();
  },
});
