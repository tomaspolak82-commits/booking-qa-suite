// US-10 AK13: the confirmation of a deletion that was asked in one tab is stale when the booking changed in another tab (edited, confirmed,
// cancelled, deleted): it deletes nothing, the form says the booking changed, and only a new question and a new confirmation delete.
// Test cases: docs/test-cases/US-10-smazani-rezervace.md (TC-10-26, TC-10-28).
// Two tabs of one logged-in browser: A (the page of the test) and B (a second page of the same context, which shares the owner's cookie).
// Every click waits for the answer of its own request (pages/us10-delete-detail-page.ts); the table is read after it.
import { DELETE_FOR_GOOD_TEXT, NOTE_NEW, NOTE_ORIGINAL, STALE_TEXT } from '../../data/us10-delete';
import { overviewTexts } from '../../data/overview';
import { Us10DeleteDetailPage } from '../../pages/us10-delete-detail-page';
import { expect, test } from '../../support/us10-delete-fixtures';
import { startDeleteDay, writeBooking } from '../../support/us10-delete-start';

// TC-10-26
// US-10/AK13: Když se rezervace mezi otázkou na smazání a potvrzením změní (např. majitelka ji ve druhé záložce upraví), pak zastaralé potvrzení rezervaci nesmaže bez nové kontroly. (zdroj: M-11, M-11/AK1)
test(
  'a confirmation of the deletion made stale by an edit in a second tab deletes nothing and asks again',
  { tag: ['@US-10', '@US-10/AK13', '@M-11/AK1', '@TC-10-26'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, testBookings, deleteData }) => {
    // Arrange: day D, a pending booking R with the note "QA poznamka puvodni"; the owner has two tabs A and B
    const { service, day } = await startDeleteDay({ signIn: page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const r = await writeBooking({ testBookings, deleteData }, { service, isoDay: day.iso, from: '10:00', to: '11:00', status: 'pending', location: 'studio', note: NOTE_ORIGINAL });
    const tabB = await page.context().newPage();
    const detailA = new Us10DeleteDetailPage(page);
    const detailB = new Us10DeleteDetailPage(tabB);

    // Step 1: tab A, "Smazat rezervaci": the warning and "Smazat natrvalo" are there
    await detailA.open(r.id);
    const asked = await detailA.askToDelete();
    expect(asked.state?.status).toBe('confirm');
    await expect(detailA.deleteWarning).toBeVisible();
    await expect(detailA.deleteForGoodButton).toBeVisible();

    // Step 2: tab B, the note is changed and saved; the detail shows the new note
    await detailB.open(r.id);
    const edited = await detailB.editNote(NOTE_NEW);
    expect(edited.status).toBe(200);
    expect(edited.state?.status).toBe('saved');
    await expect(detailB.detail).toContainText(NOTE_NEW);

    // Step 3: the table holds the new note in version 2 and a single record of the edit
    const afterEdit = await deleteData.row(r.id);
    expect(afterEdit?.note).toBe(NOTE_NEW);
    expect(afterEdit?.version).toBe(2);
    expect((await deleteData.auditOf(r.id)).map((record) => record.action)).toEqual(['booking.updated']);

    // Step 4: tab A, "Smazat natrvalo" (the stale confirmation): the answer is STALE
    const stale = await detailA.deleteForGood();
    expect(stale.status).toBe(200);
    expect(stale.redirect).toBeUndefined();
    expect(stale.state).toMatchObject({ status: 'error', code: 'STALE' });

    // Step 5: the form says the booking changed; the table is as after step 3; tab A offers "Smazat rezervaci" and not "Smazat natrvalo"
    await expect(detailA.deleteAlertWith(STALE_TEXT)).toBeVisible();
    const afterStale = await deleteData.row(r.id);
    expect(afterStale?.note).toBe(NOTE_NEW);
    expect(afterStale?.version).toBe(2);
    expect((await deleteData.auditOf(r.id)).map((record) => record.action)).toEqual(['booking.updated']);
    await expect(detailA.deleteButton).toBeVisible();
    await expect(detailA.deleteForGoodButton, `tab A does not offer "${DELETE_FOR_GOOD_TEXT}" any more`).toHaveCount(0);

    // Step 6: tab A, the question again and the confirmation; the owner goes to the overview
    const askedAgain = await detailA.askToDelete();
    expect(askedAgain.status).toBe(200);
    expect(askedAgain.state?.status).toBe('confirm');
    const deleted = await detailA.deleteForGood();
    expect(deleted.status).toBe(200);
    expect(deleted.redirect).toBe('/sprava');
    await expect(page).toHaveURL('/sprava');

    // Step 7: R is gone; its records are the edit and exactly one deletion
    expect(await deleteData.row(r.id)).toBeUndefined();
    expect((await deleteData.auditOf(r.id)).map((record) => record.action)).toEqual(['booking.updated', 'booking.deleted']);
  },
);

// TC-10-28
// US-10/AK13: Když se rezervace mezi otázkou na smazání a potvrzením změní (např. majitelka ji ve druhé záložce upraví), pak zastaralé potvrzení rezervaci nesmaže bez nové kontroly. (zdroj: M-11, M-11/AK1)
// Tady tři kola: ve druhé záložce se rezervace potvrdí, zruší a smaže.
// Each round has its own booking at its own time (10:00, 12:00, 14:00), so the test case's cleaning between the rounds is not needed: a
// confirmed booking of the first round does not stand in the way of the next one; all rows are removed at the end by the fixtures.
test(
  'a confirmation of the deletion made stale by a confirmation, a cancellation or a deletion in a second tab deletes nothing',
  { tag: ['@US-10', '@US-10/AK13', '@M-11/AK1', '@TC-10-28'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, testBookings, deleteData }) => {
    // Arrange: day D, three pending bookings, one for each round; the owner has two tabs A and B
    const { service, day } = await startDeleteDay({ signIn: page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const first = await writeBooking({ testBookings, deleteData }, { service, isoDay: day.iso, from: '10:00', to: '11:00', status: 'pending', location: 'studio' });
    const second = await writeBooking({ testBookings, deleteData }, { service, isoDay: day.iso, from: '12:00', to: '13:00', status: 'pending', location: 'studio' });
    const third = await writeBooking({ testBookings, deleteData }, { service, isoDay: day.iso, from: '14:00', to: '15:00', status: 'pending', location: 'studio' });
    // The confirmation of the first round makes a card of the card file from its phone; the cleanup removes it
    deleteData.trackCardPhone(first.phone);
    const tabB = await page.context().newPage();
    const detailA = new Us10DeleteDetailPage(page);
    const detailB = new Us10DeleteDetailPage(tabB);

    // Round 1, steps 1 to 5: A asks; B confirms the booking; A's stale confirmation is refused and the booking stays confirmed
    await detailA.open(first.id);
    expect((await detailA.askToDelete()).state?.status).toBe('confirm');
    await expect(detailA.deleteForGoodButton).toBeVisible();
    await detailB.open(first.id);
    const confirmed = await detailB.confirm(first.name);
    expect(confirmed.state?.status).toBe('saved');
    await expect(detailB.status).toHaveText(overviewTexts.status.confirmed);
    const confirmedRow = await deleteData.row(first.id);
    expect(confirmedRow?.status).toBe('confirmed');
    expect(confirmedRow?.version).toBe(2);
    expect((await deleteData.auditOf(first.id)).map((record) => record.action)).toEqual(['booking.confirmed']);
    const staleAfterConfirm = await detailA.deleteForGood();
    expect(staleAfterConfirm.status).toBe(200);
    expect(staleAfterConfirm.state).toMatchObject({ status: 'error', code: 'STALE' });
    await expect(detailA.deleteAlertWith(STALE_TEXT)).toBeVisible();
    const confirmedAfter = await deleteData.row(first.id);
    expect(confirmedAfter?.status).toBe('confirmed');
    expect(confirmedAfter?.version).toBe(2);
    expect((await deleteData.auditOf(first.id)).map((record) => record.action)).toEqual(['booking.confirmed']);

    // Round 2, steps 1 to 5: A asks; B cancels with "Ruším já"; A's stale confirmation is refused and the booking stays cancelled
    await detailA.open(second.id);
    expect((await detailA.askToDelete()).state?.status).toBe('confirm');
    await expect(detailA.deleteForGoodButton).toBeVisible();
    await detailB.open(second.id);
    const cancelled = await detailB.cancelByOwner();
    expect(cancelled.state?.status).toBe('saved');
    await expect(detailB.status).toHaveText(overviewTexts.status.cancelled);
    const cancelledRow = await deleteData.row(second.id);
    expect(cancelledRow?.status).toBe('cancelled');
    expect(cancelledRow?.cancelledBy).toBe('owner');
    expect(cancelledRow?.version).toBe(2);
    expect((await deleteData.auditOf(second.id)).map((record) => record.action)).toEqual(['booking.cancelled']);
    const staleAfterCancel = await detailA.deleteForGood();
    expect(staleAfterCancel.status).toBe(200);
    expect(staleAfterCancel.state).toMatchObject({ status: 'error', code: 'STALE' });
    await expect(detailA.deleteAlertWith(STALE_TEXT)).toBeVisible();
    const cancelledAfter = await deleteData.row(second.id);
    expect(cancelledAfter?.status).toBe('cancelled');
    expect(cancelledAfter?.cancelledBy).toBe('owner');
    expect(cancelledAfter?.version).toBe(2);
    expect((await deleteData.auditOf(second.id)).map((record) => record.action)).toEqual(['booking.cancelled']);

    // Round 3, steps 1 to 5: A asks; B deletes the booking with the two clicks; A's confirmation finds no booking and writes no second record
    await detailA.open(third.id);
    expect((await detailA.askToDelete()).state?.status).toBe('confirm');
    await expect(detailA.deleteForGoodButton).toBeVisible();
    await detailB.open(third.id);
    expect((await detailB.askToDelete()).state?.status).toBe('confirm');
    const deletedInB = await detailB.deleteForGood();
    expect(deletedInB.redirect).toBe('/sprava');
    await expect(tabB).toHaveURL('/sprava');
    expect(await deleteData.row(third.id)).toBeUndefined();
    expect((await deleteData.auditOf(third.id)).map((record) => record.action)).toEqual(['booking.deleted']);
    const afterDeletion = await detailA.deleteForGood();
    expect(afterDeletion.status).toBe(200);
    expect(afterDeletion.state).toMatchObject({ status: 'error', code: 'BOOKING_NOT_FOUND' });
    expect(await deleteData.row(third.id)).toBeUndefined();
    expect((await deleteData.auditOf(third.id)).map((record) => record.action)).toEqual(['booking.deleted']);
  },
);
