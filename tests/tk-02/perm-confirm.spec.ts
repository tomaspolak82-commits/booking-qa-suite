// TK-02 AK2: a confirmation of a pending booking sent without a login changes nothing, is answered by a refusal and writes no audit row and no card.
// Test cases: docs/test-cases/TK-02-opravneni-spravy.md (TC-02-63 from the detail of a booking, TC-02-64 from the overview).
// The owner confirms a sample booking in the browser, the request is captured and its copies are sent from outside the browser (support/tk02-http.ts):
// without a cookie to the target C, with the valid session to the control K.
import { ADMIN_TEXTS } from '../../data/tk02';
import { controlProblems, NAVIGATION_MARKERS, refusalProblems } from '../../support/tk02-perm-checks';
import { PermEnv } from '../../support/tk02-perm-env';
import { confirmFromBar, confirmFromDetail } from '../../support/tk02-perm-ops-bookings';
import { expect, test } from '../../support/tk02-perm-fixtures';

// TC-02-63
// TK-02/AK2: Když se bez platného přihlášení pošle potvrzení čekající rezervace, pak server vrátí chybu nebo přihlašovací formulář, rezervace zůstane ve stavu `čeká na potvrzení` a nevznikne žádný auditní záznam. (zdroj: Z-2/AK1)
test(
  'a confirmation from the detail of a booking sent without a login is refused and changes nothing',
  { tag: ['@TK-02', '@TK-02/AK2', '@Z-2/AK1', '@TC-02-63', '@core'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    // Arrange: the sample, the target C and the control K, all pending; no card exists for C
    const env = await PermEnv.start({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 1);
    await env.signIn();
    const op = await confirmFromDetail(env);
    const before = await op.readTarget();
    expect(before).toContain('"status": "pending"');
    expect(before).toContain('cards: 0/0');

    // Act and assert: the copy for C without a cookie: an error about the login, the same row of C, no audit row, no card, no name or phone in the answer
    expect(await refusalProblems(env, [op], null)).toEqual([]);
    expect(await op.readTarget()).toBe(before);

    // Control: the same request with the valid session confirms K, so the refusal was caused by the missing login
    expect(await controlProblems(env, [op])).toEqual([]);
    expect(await op.readControl()).toContain('"status": "confirmed"');
  },
);

// TC-02-64
// TK-02/AK2: Když se bez platného přihlášení pošle potvrzení čekající rezervace, pak server vrátí chybu nebo přihlašovací formulář, rezervace zůstane ve stavu `čeká na potvrzení` a nevznikne žádný auditní záznam. (zdroj: Z-2/AK1)
test(
  'a confirmation from the overview sent without a login changes nothing and the redrawn page holds no data of the bookings',
  { tag: ['@TK-02', '@TK-02/AK2', '@Z-2/AK1', '@TC-02-64'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    // Arrange: the sample, C and K, all pending
    const env = await PermEnv.start({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 1);
    await env.signIn();
    const op = await confirmFromBar(env);
    const before = await op.readTarget();
    expect(before).toContain('"status": "pending"');

    // The sample answer is the redrawn overview of the owner (heading, navigation and the button "Odhlásit"); without it the later check proves nothing
    const sample = op.sampleAnswer ?? '';
    expect(sample.includes(ADMIN_TEXTS.pageHeading), `BLOKOVÁNO: the answer to the sample confirmation has no heading "${ADMIN_TEXTS.pageHeading}"`).toBe(true);
    expect(sample.includes(ADMIN_TEXTS.logout), `BLOKOVÁNO: the answer to the sample confirmation has no "${ADMIN_TEXTS.logout}"`).toBe(true);
    expect(NAVIGATION_MARKERS.some((marker) => sample.includes(marker)), 'BLOKOVÁNO: the answer to the sample confirmation has no navigation').toBe(true);

    // Act and assert: the copy for C without a cookie: the redrawn page without the administration and without an empty answer, C unchanged, no audit, no card
    expect(await refusalProblems(env, [op], null)).toEqual([]);
    expect(await op.readTarget()).toBe(before);

    // Control: the same request with the valid session confirms K
    expect(await controlProblems(env, [op])).toEqual([]);
    expect(await op.readControl()).toContain('"status": "confirmed"');
  },
);
