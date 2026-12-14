// TK-02 AK8: a booking written by hand sent without a login is refused and neither a booking, an audit row nor a card is made.
// Test cases: docs/test-cases/TK-02-opravneni-spravy.md (TC-02-75). The owner writes a booking in the browser (a time of the grid, and a time outside the grid after
// the warning "Přesto uložit"), the requests are captured and their copies are sent from outside the browser (support/tk02-http.ts): without a cookie for the
// target client N (every copy has a form code that was never used), with the valid session for the control client K.
import { controlProblems, refusalProblems } from '../../support/tk02-perm-checks';
import { PermEnv } from '../../support/tk02-perm-env';
import { manualBooking } from '../../support/tk02-perm-ops-bookings';
import { expect, test } from '../../support/tk02-perm-fixtures';

// TC-02-75
// TK-02/AK8: Když se bez přihlášení pošle ruční zápis rezervace, pak server vrátí chybu a žádná rezervace ani auditní záznam nevznikne. (zdroj: Z-2)
test(
  'writing a booking by hand without a login is refused, at the first sending and at the second one after the warning, and nothing is made',
  { tag: ['@TK-02', '@TK-02/AK8', '@Z-2', '@TC-02-75', '@core'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    // Arrange: an own service and two own open days; three invented clients V (sample), K (control) and N (target) with their own names and phones
    const env = await PermEnv.start({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 2);
    await env.signIn();
    const [saved, outside] = await manualBooking(env);
    for (const op of [saved, outside]) {
      expect(await op.readTarget(), `${op.name}: nothing exists for the target client`).toContain('bookings: 0, cards: 0/0');
    }

    // Act and assert: both copies for N without a cookie: an error about the login, no redirect, no key with cards, fingerprint or violations;
    // no booking of N, no new row "booking.created", no card of N
    expect(await refusalProblems(env, [saved, outside], null)).toEqual([]);

    // Control: the same requests with the valid session write the bookings of K and K2 and send the browser to their detail
    expect(await controlProblems(env, [saved, outside])).toEqual([]);
    for (const op of [saved, outside]) {
      expect(await op.readControl(), `${op.name}: the booking of the control client exists`).toContain('bookings: 1');
    }
  },
);
