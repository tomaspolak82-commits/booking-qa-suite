// Fixtures of the batch "Ochrana formulářů" of TK-02 on top of support/fixtures.ts (the same `test` and `expect`):
// - records: the rows the test writes (services, bookings, cards, notes, sessions) and the cleanup of everything the application wrote
//   for it, by the address of the test (support/tk02-records.ts); torn down also when the test fails;
// - tdb: whole rows of the database as text, to compare "before" and "after";
// - globals: the schedule, the rules and the contact as they were; put back after the test;
// - botRows: tracks ALTCHA challenges sent from the browser or explicit copies and deletes them after the test.
import type { Request } from '@playwright/test';
import { SubmittedForm, isSubmission } from '../pages/booking-submission';
import { clientAddressOf } from './audit';
import { BotCheckRows } from './bot-check';
import { expect, test as base } from './fixtures';
import { GlobalsGuard } from './tk02-forms-globals';
import { Tk02Db, Tk02Records } from './tk02-records';

export { expect };

type FormsFixtures = { records: Tk02Records; tdb: Tk02Db; globals: GlobalsGuard; botRows: BotCheckRows };

export const test = base.extend<FormsFixtures>({
  records: async ({ db, extraHTTPHeaders }, use) => {
    const records = new Tk02Records(db, clientAddressOf(extraHTTPHeaders));
    await use(records);
    await records.cleanUp();
  },

  tdb: async ({ db }, use) => {
    await use(new Tk02Db(db));
  },

  globals: async ({ db }, use) => {
    const guard = new GlobalsGuard(db);
    await guard.remember();
    await use(guard);
    await guard.restore();
  },

  botRows: async ({ db, page, extraHTTPHeaders }, use) => {
    const rows = new BotCheckRows(db);
    rows.trackAddress(clientAddressOf(extraHTTPHeaders));
    const track = (request: Request): void => {
      if (!isSubmission(request)) return;
      const altcha = new SubmittedForm(request.postDataBuffer()?.toString('utf8') ?? '').fieldValue('altcha');
      if (altcha) rows.trackChallengeOf(altcha);
    };
    page.on('request', track);
    try { await use(rows); } finally {
      page.off('request', track);
      await rows.removeAll();
    }
  },
});
