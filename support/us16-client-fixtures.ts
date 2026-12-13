// Cleanup of protection rows produced by TC-16-09, including when a later assertion fails.
import type { Request } from '@playwright/test';
import { SubmittedForm, isSubmission } from '../pages/booking-submission';
import { clientAddressOf } from './audit';
import { BotCheckRows } from './bot-check';
import { expect, test as base } from './us16-fixtures';

export { expect };

export const test = base.extend<{ clientProtection: BotCheckRows }>({
  clientProtection: async ({ db, page, testBookings, extraHTTPHeaders }, use) => {
    void testBookings;
    const rows = new BotCheckRows(db);
    rows.trackAddress(clientAddressOf(extraHTTPHeaders));
    const track = (request: Request): void => {
      if (!isSubmission(request)) return;
      const solution = new SubmittedForm(request.postDataBuffer()?.toString('utf8') ?? '').fieldValue('altcha');
      if (solution) rows.trackChallengeOf(solution);
    };
    page.on('request', track);
    try {
      await use(rows);
    } finally {
      page.off('request', track);
      await rows.removeAll();
    }
  },
});
