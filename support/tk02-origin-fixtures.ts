// Protection-row cleanup for public matrix copies, registered before either browser or API submission.
import type { Request } from '@playwright/test';
import { SubmittedForm, isSubmission } from '../pages/booking-submission';
import { clientAddressOf } from './audit';
import { BotCheckRows } from './bot-check';
import { expect, test as base } from './tk02-perm-fixtures';

export { expect };

export const test = base.extend<{ originRows: BotCheckRows }>({
  originRows: async ({ db, page, records, extraHTTPHeaders }, use) => {
    void records;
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
