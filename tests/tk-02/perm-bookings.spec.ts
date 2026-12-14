// TK-02 AK4: cancelling, editing, deleting, assigning a client, cancelling days and deleting the bookings of days sent without a login are refused and the
// bookings stay as they were. Test cases: docs/test-cases/TK-02-opravneni-spravy.md (TC-02-68, TC-02-69, TC-02-70).
// The owner works on a sample record in the browser, the request is captured and its copies are sent from outside the browser (support/tk02-http.ts):
// without a cookie to the target, with the valid session to the control record.
import { controlProblems, refusalProblems } from '../../support/tk02-perm-checks';
import { PermEnv } from '../../support/tk02-perm-env';
import { assignClient, cancelBooking, deleteBooking, updateBooking } from '../../support/tk02-perm-ops-bookings';
import { cancelRange, deleteRange } from '../../support/tk02-perm-ops-days';
import { withValidFingerprint } from '../../support/tk02-perm-op';
import { expect, test } from '../../support/tk02-perm-fixtures';

// TC-02-68
// TK-02/AK4: Když se bez přihlášení pošle zrušení, úprava, smazání, přiřazení klienta, hromadné zrušení dnů nebo hromadné smazání rezervací, pak každá z operací vrátí chybu a rezervace v databázi zůstanou beze změny. (zdroj: R-10/AK1)
test(
  'cancelling, editing and deleting a booking without a login (both steps of the deletion) are refused and the bookings stay as they were',
  { tag: ['@TK-02', '@TK-02/AK4', '@R-10/AK1', '@TC-02-68', '@core'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    // Arrange: three confirmed bookings of the test for the three operations, each with a sample and a control booking
    const env = await PermEnv.start({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 3);
    await env.signIn();
    const cancel = await cancelBooking(env);
    const update = await updateBooking(env);
    const [deleteFirst, deleteSecond] = await deleteBooking(env);
    const ops = [cancel, update, deleteFirst, deleteSecond];

    // Act and assert: four requests without a cookie, each answered by an error about the login; the row, its version and the audit do not change
    expect(await refusalProblems(env, ops, null)).toEqual([]);
    for (const op of ops) expect(await op.readTarget(), `${op.name}: the target is still a confirmed booking`).toContain('"status": "confirmed"');

    // Control: the same requests with the valid session cancel, edit and (after the question) delete the control bookings
    expect(await controlProblems(env, ops)).toEqual([]);
  },
);

// TC-02-69
// TK-02/AK4: Když se bez přihlášení pošle zrušení, úprava, smazání, přiřazení klienta, hromadné zrušení dnů nebo hromadné smazání rezervací, pak každá z operací vrátí chybu a rezervace v databázi zůstanou beze změny. (zdroj: R-10/AK1)
test(
  'assigning a client, cancelling days and deleting the bookings of days without a login are refused and answer neither with a list nor with a fingerprint',
  { tag: ['@TK-02', '@TK-02/AK4', '@R-10/AK1', '@TC-02-69', '@core'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    // Arrange: a confirmed booking with a card to assign, and own days with pending, confirmed and cancelled bookings
    const env = await PermEnv.start({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 7);
    await env.signIn();
    const assign = await assignClient(env);
    const [cancelFirst, cancelSecond] = await cancelRange(env);
    const [deleteFirst, deleteSecond] = await deleteRange(env);
    const ops = [assign, cancelFirst, cancelSecond, deleteFirst, deleteSecond];

    // Act and assert: five requests without a cookie, each answered by an error about the login, without the names, phones, list of bookings and fingerprint
    expect(await refusalProblems(env, ops, null)).toEqual([]);

    // Control: with the valid session the first steps list only the bookings of the test (two of the days to cancel, one of the days to delete), the second
    // steps cancel and delete them, the card is assigned
    expect(await controlProblems(env, ops)).toEqual([]);
  },
);

// TC-02-70
// TK-02/AK4: Když se bez přihlášení pošle zrušení, úprava, smazání, přiřazení klienta, hromadné zrušení dnů nebo hromadné smazání rezervací, pak každá z operací vrátí chybu a rezervace v databázi zůstanou beze změny. (zdroj: R-10/AK1)
test(
  'deleting a booking and the bookings of a day without a login is refused even with a valid fingerprint of the question',
  { tag: ['@TK-02', '@TK-02/AK4', '@R-10/AK1', '@TC-02-70'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    // Arrange: a booking C and a day with a cancelled booking DR; the valid session asks the first step for them and the fingerprint is kept
    const env = await PermEnv.start({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 4);
    await env.signIn();
    const [bookingFirst, bookingSecond] = await deleteBooking(env);
    const [rangeFirst, rangeSecond] = await deleteRange(env);
    const bookingWithFingerprint = await withValidFingerprint(env, bookingFirst, bookingSecond);
    const rangeWithFingerprint = await withValidFingerprint(env, rangeFirst, rangeSecond);

    // Act and assert: both confirmations without a cookie are refused; C and DR stay, no row "booking.deleted"
    const deletedBefore = await tk02.auditCount('booking.deleted');
    expect(await refusalProblems(env, [bookingWithFingerprint, rangeWithFingerprint], null)).toEqual([]);
    expect(await tk02.auditCount('booking.deleted')).toBe(deletedBefore);
    expect(await bookingWithFingerprint.readTarget()).toContain('"status": "confirmed"');
    expect(await rangeWithFingerprint.readTarget()).toContain('"status": "cancelled"');

    // Control: with the valid session the confirmation deletes the control records
    expect(await controlProblems(env, [bookingWithFingerprint, rangeWithFingerprint])).toEqual([]);
  },
);
