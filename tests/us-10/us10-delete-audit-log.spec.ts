// US-10 AK14: after a booking is deleted, the audit log writes "smazaná rezervace" instead of the client's name at all the records of that
// booking (edit, cancellation, deletion), without a link; a booking that still exists keeps its name as a link.
// Test case: docs/test-cases/US-10-smazani-rezervace.md (TC-10-29).
// The reading of the audit log as such belongs to US-18 and the content of the records without personal data to TK-06; here only the mark
// of the deleted booking is checked. The owner works in the page of the test; the pages of the log are opened by their address.
import { CANCELLED_ACTION_TEXT, DELETED_ACTION_TEXT, UPDATED_ACTION_TEXT } from '../../data/us10-delete';
import { DELETED_BOOKING_TEXT } from '../../data/us18';
import { AuditLogPage } from '../../pages/audit-log-page';
import { Us10DeleteDetailPage } from '../../pages/us10-delete-detail-page';
import { uniqueName } from '../../support/services';
import { phoneForms } from '../../support/tk06-audit';
import { expect, test } from '../../support/us10-delete-fixtures';
import { startDeleteDay, writeBooking } from '../../support/us10-delete-start';

// TC-10-29
// US-10/AK14: Když majitelka otevře výpis auditu po smazání rezervace, pak je u záznamů smazané rezervace místo jména napsáno „smazaná rezervace“. (zdroj: M-11/AK1)
test(
  'the audit log names a deleted booking "smazaná rezervace" at all its records and a living booking by its name',
  { tag: ['@US-10', '@US-10/AK14', '@M-11/AK1', '@TC-10-29'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, testBookings, deleteData }) => {
    // Arrange: day D, two pending bookings at the studio with unique names: R (10:00, will be deleted) and L (13:00, stays)
    const { service, day } = await startDeleteDay({ signIn: page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const r = await writeBooking({ testBookings, deleteData }, { service, isoDay: day.iso, from: '10:00', to: '11:00', status: 'pending', location: 'studio' });
    const l = await writeBooking({ testBookings, deleteData }, { service, isoDay: day.iso, from: '13:00', to: '14:00', status: 'pending', location: 'studio' });
    const newNoteOfR = uniqueName('QA Nova Poznamka');
    const newNoteOfL = uniqueName('QA Nova Poznamka');
    const detail = new Us10DeleteDetailPage(page);
    const auditLog = new AuditLogPage(page);

    // Step 1: the notes of R and L are changed, then R is cancelled
    await detail.open(r.id);
    expect((await detail.editNote(newNoteOfR)).state?.status).toBe('saved');
    await detail.open(l.id);
    expect((await detail.editNote(newNoteOfL)).state?.status).toBe('saved');
    await detail.open(r.id);
    expect((await detail.cancelByOwner()).state?.status).toBe('saved');
    await expect(detail.status).toHaveText('zrušená');

    // Step 2: the log of R holds two records (the edit and the cancellation); each names the client as a link to the detail
    expect(await auditLog.open(`?rezervace=${r.id}`)).toBe(200);
    await expect(auditLog.rows).toHaveCount(2);
    await expect(auditLog.nameLinkIn(auditLog.rowWith(UPDATED_ACTION_TEXT))).toHaveText(r.name);
    await expect(auditLog.nameLinkIn(auditLog.rowWith(CANCELLED_ACTION_TEXT))).toHaveText(r.name);
    await expect(auditLog.rowOfBooking(r.id)).toHaveCount(2);

    // Step 3: the log of L holds the edit with the name as a link
    expect(await auditLog.open(`?rezervace=${l.id}`)).toBe(200);
    await expect(auditLog.rows).toHaveCount(1);
    await expect(auditLog.nameLinkIn(auditLog.rowWith(UPDATED_ACTION_TEXT))).toHaveText(l.name);

    // Step 4: R is deleted with the two clicks; the owner goes to the overview
    await detail.open(r.id);
    expect((await detail.askToDelete()).state?.status).toBe('confirm');
    const deleted = await detail.deleteForGood();
    expect(deleted.status).toBe(200);
    expect(deleted.redirect).toBe('/sprava');
    await expect(page).toHaveURL('/sprava');

    // Step 5: the log of R holds three records, each marked "smazaná rezervace" and without a link; the name, phone and notes of R are nowhere on the page
    expect(await auditLog.open(`?rezervace=${r.id}`)).toBe(200);
    await expect(auditLog.rows).toHaveCount(3);
    for (const action of [UPDATED_ACTION_TEXT, CANCELLED_ACTION_TEXT, DELETED_ACTION_TEXT]) {
      const row = auditLog.rowWith(action);
      await expect(row, action).toHaveCount(1);
      await expect(auditLog.cell(row, 'Co'), action).toContainText(DELETED_BOOKING_TEXT);
      await expect(auditLog.nameLinkIn(row), action).toHaveCount(0);
    }
    await expect(auditLog.rowOfBooking(r.id)).toHaveCount(0);
    for (const personal of [r.name, ...phoneForms(r.phone), r.note, newNoteOfR]) {
      await expect(auditLog.wholePage, `the page does not hold "${personal}"`).not.toContainText(personal);
    }

    // Step 6: the log of L still names the client as a link
    expect(await auditLog.open(`?rezervace=${l.id}`)).toBe(200);
    await expect(auditLog.rows).toHaveCount(1);
    await expect(auditLog.nameLinkIn(auditLog.rowWith(UPDATED_ACTION_TEXT))).toHaveText(l.name);

    // Database: R has three records in this order and no row any more
    expect((await deleteData.auditOf(r.id)).map((record) => record.action)).toEqual(['booking.updated', 'booking.cancelled', 'booking.deleted']);
    expect(await deleteData.row(r.id)).toBeUndefined();
  },
);
