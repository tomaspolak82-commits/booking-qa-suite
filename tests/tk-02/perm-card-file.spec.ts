// TK-02 AK11: the card file cannot be changed without a login: changing a card, adding, changing and deleting a note and deleting a client are refused,
// give no data (no number of notes, no fingerprint) and change nothing. Test cases: docs/test-cases/TK-02-opravneni-spravy.md (TC-02-78).
// The owner works on a sample card in the browser, the request is captured and its copies are sent from outside the browser (support/tk02-http.ts): without a
// cookie to the target card, with the valid session to the control card.
import { controlProblems, refusalProblems } from '../../support/tk02-perm-checks';
import { withValidFingerprint } from '../../support/tk02-perm-op';
import { startGroup } from '../../support/tk02-perm-suites';
import { expect, test } from '../../support/tk02-perm-fixtures';

// TC-02-78
// TK-02/AK11: Když se bez přihlášení zavolá výpis klientů, karta klienta, úprava karty, přidání, úprava nebo smazání poznámky nebo smazání klienta, pak server nevrátí žádná data a nic nezmění. (zdroj: M-6/AK7)
test(
  'changing a card, adding, changing and deleting a note and deleting a client without a login are refused, give no data and change nothing',
  { tag: ['@TK-02', '@TK-02/AK11', '@M-6/AK7', '@TC-02-78', '@core'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    // Arrange: cards with notes of the test (a card to change, a card to delete and their sample and control cards)
    const { env, ops } = await startGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'clients');
    expect(ops).toHaveLength(6);
    const [deleteAsks, deleteDeletes] = ops.slice(4);
    const deleteWithFingerprint = await withValidFingerprint(env, deleteAsks, deleteDeletes);

    // Act and assert: six requests without a cookie, each answered by an error about the login without the number of notes and without a fingerprint;
    // the cards and the notes are as they were, the audit has no new row
    expect(await refusalProblems(env, ops, null)).toEqual([]);

    // The confirmation of the deletion with a fingerprint that the valid session got for this very card is refused too
    expect(await refusalProblems(env, [deleteWithFingerprint], null)).toEqual([]);
    expect(await deleteWithFingerprint.readTarget(), 'the card to delete still exists').not.toContain('none notes');

    // Control: the same requests with the valid session work on the other cards
    expect(await controlProblems(env, ops)).toEqual([]);
  },
);
