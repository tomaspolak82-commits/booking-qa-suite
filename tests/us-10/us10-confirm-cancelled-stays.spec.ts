// US-10 AK8, AK9 and AK16: a cancelled booking cannot be confirmed, edited or cancelled again, also from an out-of-date page, also when
// the old page carries the same version number. Test cases: docs/test-cases/US-10-potvrzeni-a-zruseni.md (TC-10-14 to TC-10-17, TC-10-32).
// The answer of the server is read from the answer of the click (the form that showed the message disappears from the cancelled booking),
// the page is judged by the state of the booking.
import { codes, OFFER_STUDIO, us10Texts } from '../../data/us10-confirm';
import { Us10ConfirmClientOffer } from '../../pages/us10-confirm-client-offer';
import { Us10ConfirmDetail } from '../../pages/us10-confirm-detail';
import { Us10ConfirmOverview } from '../../pages/us10-confirm-overview';
import { newClientContext, secondClientAddress } from '../../support/second-client';
import { expect, test } from '../../support/us10-confirm-fixtures';
import { startUs10 } from '../../support/us10-confirm-start';

// TC-10-14
// US-10/AK8: Když je rezervace zrušená, pak ji nejde potvrdit. (zdroj: M-3/AK5)
test(
  'confirming a cancelled booking from an out-of-date detail is refused as not pending and changes nothing',
  { tag: ['@US-10', '@US-10/AK8', '@M-3/AK5', '@TC-10-14'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData }) => {
    // Arrange: a pending booking R; tab A shows its detail with the button "Potvrdit" and stays there
    const { service, day } = await startUs10({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const booking = await confirmData.addBooking({ service, isoDay: day, from: '10:00', to: '11:00', status: 'pending' });
    const tabA = new Us10ConfirmDetail(page);
    await tabA.open(booking.id);
    await expect(tabA.confirmButton(booking.name)).toBeVisible();

    // Step 2: in tab B the owner cancels R with "Ruším já"
    const tabB = new Us10ConfirmDetail(await page.context().newPage());
    await tabB.open(booking.id);
    expect((await tabB.cancel('owner')).status).toBe(200);
    await expect(tabB.status).toHaveText(us10Texts.status.cancelled);

    // Step 3: the state after the cancellation
    const afterCancel = await confirmData.snapshot(booking.id);
    expect(afterCancel.row).toMatchObject({ status: 'cancelled', cancelledBy: 'owner', version: 2 });
    expect(afterCancel.audit.map((entry) => entry.action)).toEqual(['booking.cancelled']);

    // Steps 4 and 5: the old tab A clicks "Potvrdit": refused as not pending, and the tab shows the real state
    const answer = await tabA.confirm(booking.name);
    expect(answer.status).toBe(200);
    expect(await answer.state()).toEqual({ status: 'error', code: codes.notPending });
    await expect(tabA.status).toHaveText(us10Texts.status.cancelled);
    await expect(tabA.cancelledNote).toBeVisible();
    await expect(tabA.confirmButton(booking.name)).toHaveCount(0);

    // Assert: step 6, the same as after step 3, and no record of a confirmation
    expect(await confirmData.snapshot(booking.id)).toEqual(afterCancel);
  },
);

// TC-10-15
// US-10/AK8: Když je rezervace zrušená, pak ji nejde potvrdit. (zdroj: M-3/AK5)
// Přehled potvrzuje bez čísla verze, takže o odmítnutí rozhoduje jen stav rezervace.
test(
  'a cancelled booking has no button "Potvrdit" in the overview and a late confirmation from an old page changes nothing',
  { tag: ['@US-10', '@US-10/AK8', '@M-3/AK5', '@TC-10-15'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, testBookings, confirmData }) => {
    // Arrange: a pending booking P (10:00 to 11:00) and a booking C written as cancelled by the owner (14:00 to 15:00)
    const { service, day } = await startUs10({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const pending = await confirmData.addBooking({ service, isoDay: day, from: '10:00', to: '11:00', status: 'pending' });
    const cancelled = await confirmData.addBooking({ service, isoDay: day, from: '14:00', to: '15:00', status: 'cancelled' });

    // Step 1: tab A shows the overview of the day with P in the bar and the button "Potvrdit" in the row of P
    const tabA = new Us10ConfirmOverview(page);
    await tabA.openDay(day);
    await expect(tabA.pendingRow(pending.name)).toBeVisible();
    await expect(tabA.confirmInDay(pending.name)).toBeVisible();

    // Step 2: P is cancelled straight in the table (the version stays 1, so only the state can refuse the confirmation)
    await testBookings.cancelByOwner(pending.id);

    // Step 3: tab B shows P and C as "zrušená", without the button "Potvrdit" and outside the bar
    const tabB = new Us10ConfirmOverview(await page.context().newPage());
    await tabB.openDay(day);
    for (const booking of [pending, cancelled]) {
      await expect(tabB.dayStatus(day, booking.name)).toHaveText(us10Texts.status.cancelled);
      await expect(tabB.confirmInDay(booking.name)).toHaveCount(0);
      await expect(tabB.pendingRow(booking.name)).toHaveCount(0);
    }

    // Step 4: the detail of C has no confirmation, no edit form and says that a cancelled booking cannot be confirmed or edited
    const detail = new Us10ConfirmDetail(await page.context().newPage());
    await detail.open(cancelled.id);
    await expect(detail.confirmButton(cancelled.name)).toHaveCount(0);
    await expect(detail.editForm).toHaveCount(0);
    await expect(detail.cancelledNote).toBeVisible();

    // Steps 5 and 6: the old tab A confirms P; the answer is HTTP 200 and the tab shows P as "zrušená"
    const late = await tabA.confirmInDayRow(pending.name);
    expect(late.status).toBe(200);
    await expect(tabA.dayStatus(day, pending.name)).toHaveText(us10Texts.status.cancelled);

    // Assert: both bookings are cancelled by the owner in version 1 and neither has a record of a confirmation
    for (const booking of [pending, cancelled]) {
      const after = await confirmData.snapshot(booking.id);
      expect(after.row).toMatchObject({ status: 'cancelled', cancelledBy: 'owner', version: 1 });
      expect(after.audit).toEqual([]);
    }
  },
);

// TC-10-16
// US-10/AK9: Když je rezervace zrušená, pak ji nejde upravit. (zdroj: M-3/AK5)
test(
  'editing the note of a cancelled booking from an out-of-date detail is refused and the note stays',
  { tag: ['@US-10', '@US-10/AK9', '@M-3/AK5', '@TC-10-16'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData }) => {
    // Arrange: a pending booking R with the note "QA poznamka puvodni"; tab A shows the edit form with it
    const { service, day } = await startUs10({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const booking = await confirmData.addBooking({ service, isoDay: day, from: '10:00', to: '11:00', status: 'pending', note: us10Texts.notePrevious });
    const tabA = new Us10ConfirmDetail(page);
    await tabA.open(booking.id);
    await expect(tabA.noteField).toHaveValue(us10Texts.notePrevious);

    // Steps 2 and 3: in tab B the owner cancels R; after a reload the edit form and "Uložit změny" are gone
    const tabB = new Us10ConfirmDetail(await page.context().newPage());
    await tabB.open(booking.id);
    expect((await tabB.cancel('owner')).status).toBe(200);
    await tabB.open(booking.id);
    await expect(tabB.status).toHaveText(us10Texts.status.cancelled);
    await expect(tabB.editForm).toHaveCount(0);
    await expect(tabB.saveChangesButton).toHaveCount(0);

    // Steps 4 and 5: tab A changes the note and saves: refused as already cancelled, the tab shows "zrušená"
    await tabA.changeNote(us10Texts.noteNew);
    const answer = await tabA.saveChanges();
    expect(answer.status).toBe(200);
    expect(await answer.state()).toEqual({ status: 'error', code: codes.alreadyCancelled });
    await expect(tabA.status).toHaveText(us10Texts.status.cancelled);

    // Assert: the note is the old one, the booking is cancelled in version 2 and the only record is the cancellation
    const after = await confirmData.snapshot(booking.id);
    expect(after.row).toMatchObject({ note: us10Texts.notePrevious, status: 'cancelled', version: 2 });
    expect(after.audit.map((entry) => entry.action)).toEqual(['booking.cancelled']);
  },
);

// TC-10-17
// US-10/AK9: Když je rezervace zrušená, pak ji nejde upravit. (zdroj: M-3/AK5)
// Přesun zrušené rezervace na jiný čas se odmítne a čas zůstane volný.
test(
  'moving a cancelled booking to another time from an out-of-date detail is refused and both times stay free',
  { tag: ['@US-10', '@US-10/AK9', '@M-3/AK5', '@TC-10-17'] },
  async ({ page, browser, db, ownerPassword, testOwner, serverClock, testServices, testSettings, testBookings, confirmData }) => {
    // Arrange: a pending booking R, 10:00 to 11:00; tab A shows the edit form with the time 10:00
    const { service, day } = await startUs10({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const booking = await confirmData.addBooking({ service, isoDay: day, from: '10:00', to: '11:00', status: 'pending' });
    const tabA = new Us10ConfirmDetail(page);
    await tabA.open(booking.id);
    await expect(tabA.timeField).toHaveValue('10:00');

    // Step 2: in tab B the owner cancels R with "Na přání klienta"
    const tabB = new Us10ConfirmDetail(await page.context().newPage());
    await tabB.open(booking.id);
    expect((await tabB.cancel('client')).status).toBe(200);

    // Steps 3 and 4: tab A moves R to 12:00 and saves: refused as already cancelled, the tab shows "zrušená"
    await tabA.changeTime('12:00');
    const answer = await tabA.saveChanges();
    expect(answer.status).toBe(200);
    expect(await answer.state()).toEqual({ status: 'error', code: codes.alreadyCancelled });
    await expect(tabA.status).toHaveText(us10Texts.status.cancelled);

    // Step 5, the table: R still starts at 10:00 (the stored start decides, not only the offer), cancelled by the client, nothing
    // starts at 12:00 and there is no record of an update
    const after = await confirmData.snapshot(booking.id);
    expect(after.row).toMatchObject({ status: 'cancelled', cancelledBy: 'client', startsAtTime: '10:00', endsAtTime: '11:00' });
    expect(await testBookings.countOpenStartingAt(day, '12:00')).toBe(0);
    expect(after.audit.map((entry) => entry.action)).toEqual(['booking.cancelled']);

    // Step 5, the client: the offer has both 10:00 (cancelled) and 12:00 (never taken)
    const clientContext = await newClientContext(browser, secondClientAddress());
    try {
      const times = await new Us10ConfirmClientOffer(await clientContext.newPage()).timesFor(OFFER_STUDIO, service.name, day);
      expect(times).toEqual(expect.arrayContaining(['10:00', '12:00']));
    } finally {
      await clientContext.close();
    }
  },
);

// TC-10-32
// US-10/AK8, US-10/AK9, US-10/AK16: Když je rezervace zrušená, pak ji nejde potvrdit, upravit ani znovu zrušit. (zdroj: M-3/AK5)
// Stará stránka nese stejné číslo verze, takže o odmítnutí rozhoduje jen to, že je rezervace zrušená.
test(
  'a cancelled booking cannot be confirmed, edited or cancelled again even when the old pages carry the same version',
  { tag: ['@US-10', '@US-10/AK8', '@US-10/AK9', '@US-10/AK16', '@M-3/AK5', '@TC-10-32', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, testBookings, confirmData }) => {
    // Arrange: a pending booking R with the note "QA poznamka puvodni"; three tabs on its detail: A (Potvrdit), B (Upravit), C (Zrušit)
    const { service, day } = await startUs10({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const booking = await confirmData.addBooking({ service, isoDay: day, from: '10:00', to: '11:00', status: 'pending', note: us10Texts.notePrevious });
    const tabA = new Us10ConfirmDetail(page);
    const tabB = new Us10ConfirmDetail(await page.context().newPage());
    const tabC = new Us10ConfirmDetail(await page.context().newPage());
    for (const tab of [tabA, tabB, tabC]) await tab.open(booking.id);
    await expect(tabA.confirmButton(booking.name)).toBeVisible();
    await expect(tabB.editForm).toBeVisible();
    await expect(tabC.cancelForm).toBeVisible();

    // Step 2: R is cancelled straight in the table, which keeps the version 1 of the old pages (otherwise the preparation failed)
    await testBookings.cancelByOwner(booking.id);
    await confirmData.requireVersion(booking.id, 1);
    const cancelled = await confirmData.snapshot(booking.id);

    // Step 3: tab A confirms: refused as not pending
    const confirmAnswer = await tabA.confirm(booking.name);
    expect(confirmAnswer.status).toBe(200);
    expect(await confirmAnswer.state()).toEqual({ status: 'error', code: codes.notPending });
    await expect(tabA.status).toHaveText(us10Texts.status.cancelled);
    expect(await confirmData.snapshot(booking.id)).toEqual(cancelled);

    // Step 4: tab B changes the note: refused as already cancelled
    await tabB.changeNote(us10Texts.noteNew);
    const editAnswer = await tabB.saveChanges();
    expect(editAnswer.status).toBe(200);
    expect(await editAnswer.state()).toEqual({ status: 'error', code: codes.alreadyCancelled });
    await expect(tabB.status).toHaveText(us10Texts.status.cancelled);
    expect(await confirmData.snapshot(booking.id)).toEqual(cancelled);

    // Step 5: tab C cancels with "Ruším já": refused as already cancelled
    const cancelAnswer = await tabC.cancel('owner');
    expect(cancelAnswer.status).toBe(200);
    expect(await cancelAnswer.state()).toEqual({ status: 'error', code: codes.alreadyCancelled });
    await expect(tabC.status).toHaveText(us10Texts.status.cancelled);

    // Assert: after every step the booking is cancelled by the owner in version 1, the note is the old one and there is no audit record
    const after = await confirmData.snapshot(booking.id);
    expect(after).toEqual(cancelled);
    expect(after.row).toMatchObject({ status: 'cancelled', cancelledBy: 'owner', version: 1, note: us10Texts.notePrevious });
    expect(after.audit).toEqual([]);
  },
);
