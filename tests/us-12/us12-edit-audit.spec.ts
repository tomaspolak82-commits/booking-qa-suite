// US-12 AK28: an edit of a booking from its detail is written to the audit log (who, what changed in the time and the place, the names of the
// personal fields and never their values); an edit that cannot write its audit record is not saved; an edit of a booking the owner wrote herself is
// saved like any other and both records are in the audit log.
// Test cases: docs/test-cases/US-12-uprava-existujici-rezervace.md (TC-12-30, TC-12-31, TC-12-64, TC-12-65).
// The page is read only after the answer of the sending (the form keeps the message of the last sending until a new answer comes).
import { ADMIN_TEXT, CODE, DETAIL_TEXT, PLACE } from '../../data/us12';
import { ADDRESS, AUDIT_UPDATED, NOTE, STATE, TIME } from '../../data/us12-edit';
import { Us12Detail } from '../../pages/us12-manual-form';
import { Us12EditForm } from '../../pages/us12-edit-form';
import { pragueInstant } from '../../support/dates';
import { uniqueName } from '../../support/services';
import { uniquePhone } from '../../support/phones';
import { addBooking, updatesOf } from '../../support/us12-edit-start';
import { expect, test } from '../../support/us12-edit-fixtures';
import { detailPath, newWritten, startOwnerDay } from '../../support/us12-start';

// TC-12-30
// US-12/AK28: Když majitelka upraví rezervaci z detailu a uloží ji, pak se úprava zapíše do auditního logu. (zdroj: M-3/AK3)
test(
  'an edit of the time, place, name, phone, address and note is audited with the names of the personal fields and none of their values',
  { tag: ['@US-12', '@US-12/AK28', '@M-3/AK3', '@TC-12-30', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: R at the studio on day D from 10:00 to 11:00 with a name, a phone and a note; the new values are unique
    const { day, service } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const booking = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: TIME.ten, to: TIME.eleven, note: NOTE.original });
    const newName = uniqueName('QA Uprava nove');
    const newPhone = uniquePhone();
    us12.track(newName, newPhone);
    const form = new Us12EditForm(page);

    // Act: step 1, every field is changed; the new time 11:00 is on the grid and next to nothing, so nothing is broken
    await form.open(booking.id);
    await form.choosePlace('u klienta');
    await form.fillTime(TIME.eleven);
    await form.fillName(newName);
    await form.fillPhone(newPhone);
    await form.fillAddress(ADDRESS.edited);
    await form.fillNote(NOTE.changed);
    const reply = await form.save();

    // Assert: saved at once
    expect(reply.status).toBe(200);
    expect(reply.state?.status).toBe(STATE.saved);

    // Assert: the booking in the table
    const row = await us12.booking(booking.id);
    expect(row).toMatchObject({
      location: PLACE.clientHome,
      customerName: newName,
      customerPhone: newPhone,
      customerAddress: ADDRESS.edited,
      note: NOTE.changed,
      version: 2,
    });
    expect(row.startsAtMs).toBe(pragueInstant(day.iso, TIME.eleven).getTime());
    expect(row.endsAtMs).toBe(pragueInstant(day.iso, '12:00').getTime());

    // Assert: exactly one new audit record of the owner, with the time and the place and the names of the personal fields
    const audit = await us12.auditOf(booking.id);
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({ ...AUDIT_UPDATED, entityId: booking.id });
    expect(audit[0].before).toEqual({ location: PLACE.studio, startsAt: pragueInstant(day.iso, TIME.ten).toISOString() });
    expect(audit[0].after).toEqual({
      location: PLACE.clientHome,
      startsAt: pragueInstant(day.iso, TIME.eleven).toISOString(),
      changedPersonal: 'customerName,customerPhone,customerAddress,note',
    });

    // Assert: no value of a personal field is anywhere in the record (the phone is looked for in both of its writings)
    const text = JSON.stringify(audit[0]).toLowerCase();
    for (const value of [newName, newPhone, newPhone.replaceAll(' ', ''), ADDRESS.edited, NOTE.changed, booking.name, NOTE.original]) {
      expect(text).not.toContain(value.toLowerCase());
    }

    // Assert: the detail shows the new values
    const detail = new Us12Detail(page);
    await expect(detail.detail).toContainText(newName);
    await expect(detail.detail).toContainText(newPhone);
    await expect(detail.detail).toContainText(ADDRESS.edited);
    await expect(detail.detail).toContainText(NOTE.changed);
    await expect(detail.detail).toContainText(DETAIL_TEXT.atClient);
  },
);

// TC-12-31
// US-12/AK28: Když majitelka upraví rezervaci z detailu a uloží ji, pak se úprava zapíše do auditního logu. (zdroj: M-3/AK3)
test(
  'an edit of the note alone is audited with an empty "before" and the name of the field, without the text of the note',
  { tag: ['@US-12', '@US-12/AK28', '@M-3/AK3', '@TC-12-31'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: R at the studio on day D from 10:00 to 11:00 with the note "QA poznamka puvodni"
    const { day, service } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const booking = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: TIME.ten, to: TIME.eleven, note: NOTE.original });
    const before = await us12.booking(booking.id);
    const form = new Us12EditForm(page);

    // Act: step 1
    await form.open(booking.id);
    await form.fillNote(NOTE.changed);
    const reply = await form.save();

    // Assert: saved; the new note, the same time, version 2
    expect(reply.state?.status).toBe(STATE.saved);
    const row = await us12.booking(booking.id);
    expect(row).toMatchObject({ note: NOTE.changed, version: 2 });
    expect(row.startsAtMs).toBe(before.startsAtMs);
    expect(row.endsAtMs).toBe(before.endsAtMs);

    // Assert: one audit record of the owner with nothing before and only the name of the field after; no text of the note in it
    const audit = await us12.auditOf(booking.id);
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({ ...AUDIT_UPDATED, entityId: booking.id });
    expect(audit[0].before).toEqual({});
    expect(audit[0].after).toEqual({ changedPersonal: 'note' });
    const text = JSON.stringify(audit[0]).toLowerCase();
    expect(text).not.toContain(NOTE.changed.toLowerCase());
    expect(text).not.toContain(NOTE.original.toLowerCase());
  },
);

// TC-12-64
// US-12/AK28: Když majitelka upraví rezervaci z detailu a uloží ji, pak se úprava zapíše do auditního logu. (zdroj: M-3/AK3)
test(
  'an edit whose audit record cannot be written is not saved and the same edit is saved after the cause is removed',
  { tag: ['@US-12', '@US-12/AK28', '@M-3/AK3', '@TC-12-64'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12, entityAuditFailure }) => {
    // Arrange: R at the studio on day D from 10:00 to 11:00 with the note "QA poznamka puvodni"
    const { day, service } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const booking = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: TIME.ten, to: TIME.eleven, note: NOTE.original });
    const before = await us12.booking(booking.id);
    const form = new Us12EditForm(page);

    // Act: step 1, the write of the audit record of an edit of R is made to fail (the rule is proven independently of the application)
    await entityAuditFailure.arm(AUDIT_UPDATED.action, booking.id);
    await entityAuditFailure.proveFires(AUDIT_UPDATED.action, booking.id);

    // Act: step 2
    await form.open(booking.id);
    await form.fillNote(NOTE.changed);
    const failed = await form.save();

    // Assert: the general error, nothing saved (the booking is as it was, version 1, no audit record)
    expect(failed.status).toBe(200);
    expect(failed.state?.status).toBe(STATE.error);
    expect(failed.state?.code).toBe(CODE.unexpected);
    await expect(form.alertWith(ADMIN_TEXT.unexpected)).toBeVisible();
    expect(await us12.booking(booking.id)).toEqual(before);
    expect(before).toMatchObject({ note: NOTE.original, version: 1 });
    expect(await updatesOf(us12, booking.id)).toEqual([]);

    // Act: steps 3 and 4, the cause is removed and the same form is sent again (it holds the values sent)
    await entityAuditFailure.disarm();
    await expect(form.noteField).toHaveValue(NOTE.changed);
    const saved = await form.save();

    // Assert: saved; the new note, version 2, one audit record
    expect(saved.status).toBe(200);
    expect(saved.state?.status).toBe(STATE.saved);
    const row = await us12.booking(booking.id);
    expect(row).toMatchObject({ note: NOTE.changed, version: 2 });
    const audit = await us12.auditOf(booking.id);
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({ ...AUDIT_UPDATED, entityId: booking.id });
  },
);

// TC-12-65
// US-12/AK28: Když majitelka upraví rezervaci z detailu a uloží ji, pak se úprava zapíše do auditního logu. (zdroj: M-3/AK3)
test(
  'an edit of a booking the owner wrote herself is saved and the audit log holds the record of its creation and of the edit',
  { tag: ['@US-12', '@US-12/AK28', '@M-3/AK3', '@TC-12-65'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 }) => {
    // Arrange: the owner writes M through the form "Zapsat rezervaci" (source "majitelka", a card of the file, a record of its creation)
    const { day, service, form: manual } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const written = newWritten(us12);
    await manual.open();
    await manual.fill({ serviceName: service.name, place: 'u nás', isoDay: day.iso, time: TIME.ten, ...written });
    const created = await manual.submit();
    const bookingId = await manual.waitForSavedBooking();
    expect(created.redirect).toBe(detailPath(bookingId));
    const afterCreate = await us12.booking(bookingId);
    expect(afterCreate).toMatchObject({ status: 'confirmed', source: 'owner', version: 1 });
    expect(afterCreate.clientId).not.toBeNull();

    // Act: step 2, on the detail of M the note is changed
    const form = new Us12EditForm(page);
    await expect(form.form).toBeVisible();
    await form.fillNote(NOTE.changed);
    const reply = await form.save();

    // Assert: saved
    expect(reply.status).toBe(200);
    expect(reply.state?.status).toBe(STATE.saved);

    // Assert: M is still confirmed, written by the owner, of the same card; the new note, version 2
    const row = await us12.booking(bookingId);
    expect(row).toMatchObject({ status: 'confirmed', source: 'owner', clientId: afterCreate.clientId, note: NOTE.changed, version: 2 });

    // Assert: two audit records of M in this order, the creation and the edit
    const audit = await us12.auditOf(bookingId);
    expect(audit.map((entry) => entry.action)).toEqual(['booking.created', AUDIT_UPDATED.action]);
    expect(audit[0].actor).toBe(AUDIT_UPDATED.actor);
    expect(audit[1].actor).toBe(AUDIT_UPDATED.actor);
    expect(audit[1].before).toEqual({});
    expect(audit[1].after).toEqual({ changedPersonal: 'note' });
  },
);
