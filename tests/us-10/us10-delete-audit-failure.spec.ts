// US-10 AK12: when the audit record of the deletion cannot be written, the booking is not deleted; after the cause is removed the same
// booking is deleted.
// Test case: docs/test-cases/US-10-smazani-rezervace.md (TC-10-25).
// The failure is made with a rule of the test database for the action "booking.deleted" and the id of the booking (support/tk06-audit.ts,
// EntityAuditFailure; docs/decisions.md, "Vyvolání chyby zápisu auditu"). The test proves the rule works without the application: in a
// transaction that is always rolled back it inserts such a record and expects the error of the trigger. A rule that does not work is
// BLOKOVÁNO; a change of the booking after the refused click is a failure of the application.
import { ADMIN_UNEXPECTED_TEXT } from '../../data/tk06';
import { DELETED_AUDIT_ACTION } from '../../data/us10-delete';
import { Us10ClientOffer } from '../../pages/us10-delete-client-offer';
import { Us10DeleteDetailPage } from '../../pages/us10-delete-detail-page';
import { expect, test } from '../../support/us10-delete-fixtures';
import { startDeleteDay, writeBooking } from '../../support/us10-delete-start';

// TC-10-25
// US-10/AK12: Když při smazání rezervace selže zápis auditu, pak rezervace zůstane a nesmaže se. (zdroj: M-11/AK1)
test(
  'when the audit record of the deletion cannot be written the booking stays, and after the cause is removed it is deleted',
  { tag: ['@US-10', '@US-10/AK12', '@M-11/AK1', '@TC-10-25'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, serverClock, testServices, testSettings, testBookings, deleteData, entityFailure }) => {
    // Arrange: day D, a pending booking R at the studio 10:00 to 11:00
    const { service, day } = await startDeleteDay({ signIn: page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const booking = await writeBooking({ testBookings, deleteData }, { service, isoDay: day.iso, from: '10:00', to: '11:00', status: 'pending', location: 'studio' });
    const client = new Us10ClientOffer(clientPage);
    const detail = new Us10DeleteDetailPage(page);

    // Step 1: the rule that makes the record of the deletion of R fail (registered first, so it is removed after the test whatever happens);
    // the proof that it works, and the state of R and of its records before the click
    await entityFailure.arm(DELETED_AUDIT_ACTION, booking.id);
    await entityFailure.proveFires(DELETED_AUDIT_ACTION, booking.id);
    const snapshotBefore = await deleteData.snapshot(booking.id);
    expect(snapshotBefore, 'R is in the table').toBeDefined();
    const recordsBefore = await deleteData.auditOf(booking.id);
    expect(recordsBefore).toHaveLength(0);

    // Step 2: "Smazat rezervaci" (the first click writes no record, so the rule does not touch it) shows "Smazat natrvalo"
    await detail.open(booking.id);
    const asked = await detail.askToDelete();
    expect(asked.status).toBe(200);
    expect(asked.state?.status).toBe('confirm');
    await expect(detail.deleteForGoodButton).toBeVisible();

    // Step 3: "Smazat natrvalo": the server answers with the code UNEXPECTED and the form shows the message of the failure, the page stays
    const refused = await detail.deleteForGood();
    expect(refused.status).toBe(200);
    expect(refused.redirect).toBeUndefined();
    expect(refused.state).toMatchObject({ status: 'error', code: 'UNEXPECTED' });
    await expect(detail.deleteAlertWith(ADMIN_UNEXPECTED_TEXT)).toBeVisible();
    await expect(page).toHaveURL(`/sprava/rezervace/${booking.id}`);

    // Step 4: R and its records are exactly as before the click (pending, version 1, no record of a deletion); the offer does not hold 10:00
    expect(await deleteData.snapshot(booking.id)).toBe(snapshotBefore);
    const stored = await deleteData.row(booking.id);
    expect(stored?.status).toBe('pending');
    expect(stored?.version).toBe(1);
    expect(await deleteData.auditOf(booking.id)).toEqual(recordsBefore);
    expect(await client.timesFor('U nás', service.name, day.iso)).not.toContain('10:00');

    // Step 5: the cause is removed
    await entityFailure.disarm();

    // Step 6: the owner reloads the detail and deletes R with the two clicks; she goes to the overview
    await detail.open(booking.id);
    const askedAgain = await detail.askToDelete();
    expect(askedAgain.status).toBe(200);
    expect(askedAgain.state?.status).toBe('confirm');
    const deleted = await detail.deleteForGood();
    expect(deleted.status).toBe(200);
    expect(deleted.redirect).toBe('/sprava');
    await expect(page).toHaveURL('/sprava');

    // Step 7: R is gone and there is exactly one record of the deletion
    expect(await deleteData.row(booking.id)).toBeUndefined();
    expect((await deleteData.auditOf(booking.id)).map((record) => record.action)).toEqual([DELETED_AUDIT_ACTION]);
  },
);
