// US-12 AK27: the owner writes or edits a time that does not exist in Prague (the night the clock moves to summer time) or exists twice (the night it
// moves back to winter time): the application refuses it at once, also after a confirmation, and offers no "Přesto uložit".
// Test cases: docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md (TC-12-57, TC-12-58, TC-12-62).
// The page is read only after the answer of the sending (the form keeps the message of the last sending until a new answer comes).
import { ADMIN_TEXT, CODE, VIOLATION } from '../../data/us12';
import { AUDIT_ACTION, NOTE, PLACE_LABEL } from '../../data/us12-warn';
import { WarnEditForm, WarnManualForm } from '../../pages/us12-warn-forms';
import { clientAddressOf } from '../../support/audit';
import { OwnerCopies } from '../../support/us12-capture';
import { ActionCopy } from '../../support/us12-copies';
import { expect, test } from '../../support/us12-fixtures';
import { startOnClockChange, utcMs } from '../../support/us12-warn-clock-change';
import { asksFor, fingerprintOf, lastSending, MOVED_TO_DETAIL, NOTHING, placeBooking, plusMinutes, refusedWith, savedOf, shapeOf } from '../../support/us12-warn-flow';
import { newWritten } from '../../support/us12-start';

const HOUR = 60;
// The times of the night of the change that the test sends as copies (the whole gap of the night, edges included).
const GAP_COPIES = ['02:00', '02:55'];

// TC-12-57
// US-12/AK27: Když majitelka zapíše čas, který v Praze neexistuje (v den přechodu na letní čas, poslední neděle v březnu, v 02:30) nebo se opakuje (v den přechodu na zimní čas, poslední neděle v říjnu, v 02:30), pak se rezervace neuloží ani po potvrzení upozornění. (zdroj: R-07/AK4)
test(
  'a time that does not exist on the night of the change to summer time is refused at once and also after a confirmation, a write and an edit',
  { tag: ['@US-12', '@US-12/AK27', '@R-07/AK4', '@TC-12-57', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12, extraHTTPHeaders }) => {
    // Arrange: day M is the last Sunday of March, open the whole day; the server shows 12:00 two days before; R is pending on D 10:00 to 11:00
    const env = { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 };
    const { change, next, start } = await startOnClockChange(env, 'spring');
    const booking = await placeBooking(testBookings, start.service, { isoDay: next.iso, from: '10:00', to: '11:00', status: 'pending', location: 'studio' });
    const bookingBefore = await us12.booking(booking.id);
    const form = new WarnManualForm(page);
    const edit = new WarnEditForm(page);
    const sendings = form.watchSendings();
    const address = clientAddressOf(extraHTTPHeaders);
    const api = page.context().request;
    const createdBefore = await us12.auditCount(AUDIT_ACTION.created);
    const first = newWritten(us12);

    // Act: step 1 (M 2:30 through the form; the original sending goes on, the copies are made from it)
    await form.open();
    await form.fill({ serviceName: start.service.name, place: PLACE_LABEL.studio, isoDay: change.iso, time: '02:30', ...first });
    const refused = await form.submit();

    // Assert: refused at once, with the text of the error and without a warning or "Přesto uložit"
    expect(shapeOf(refused)).toEqual(refusedWith(CODE.timeNotOffered));
    await expect(form.alertWith(ADMIN_TEXT.timeNotOffered)).toBeVisible();
    await expect(form.warning).toHaveCount(0);
    await expect(form.saveAnywayButton).toHaveCount(0);
    expect(await savedOf(us12, first)).toEqual(NOTHING);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore);

    // Act and assert: step 2 (the same request with 2:00 and with 2:55: the whole gap is refused)
    const copies = new OwnerCopies(await ActionCopy.of(lastSending(sendings), address), api, us12, first);
    for (const time of GAP_COPIES) {
      const client = copies.next();
      const reply = await copies.send(client, { time });
      expect(shapeOf(reply), time).toEqual(refusedWith(CODE.timeNotOffered));
      expect(await savedOf(us12, client), time).toEqual(NOTHING);
    }

    // Act: step 3 (M 3:05 exists, only the grid is broken: the warning)
    const third = newWritten(us12);
    await form.open();
    await form.fill({ serviceName: start.service.name, place: PLACE_LABEL.studio, isoDay: change.iso, time: '03:05', ...third });
    const warned = await form.submit();

    // Assert: warned about the grid only, nothing is saved
    expect(shapeOf(warned)).toEqual(asksFor(VIOLATION.notOnGrid));
    expect(await savedOf(us12, third)).toEqual(NOTHING);

    // Act: step 4 (the click on "Přesto uložit" is stopped in the browser and sent as a copy with the time 2:30)
    const confirmRequest = await ActionCopy.of(await form.cancelSaveAnyway(), address);
    expect(confirmRequest.fieldValue('confirm')).toBe(fingerprintOf(warned));
    const refusedConfirm = await confirmRequest.withFields({ time: '02:30' }).send(api);

    // Assert: refused for the time that does not exist, nothing is saved
    expect(shapeOf(refusedConfirm)).toEqual(refusedWith(CODE.timeNotOffered));
    expect(await savedOf(us12, third)).toEqual(NOTHING);

    // Act: steps 5 and 6 (1:00 and 3:00, the times around the gap)
    const before = newWritten(us12);
    await form.open();
    await form.fill({ serviceName: start.service.name, place: PLACE_LABEL.studio, isoDay: change.iso, time: '01:00', ...before });
    const savedBefore = await form.submit();
    await form.waitForSavedBooking();
    const after = newWritten(us12);
    await form.open();
    await form.fill({ serviceName: start.service.name, place: PLACE_LABEL.studio, isoDay: change.iso, time: '03:00', ...after });
    const savedAfter = await form.submit();
    await form.waitForSavedBooking();

    // Assert: both saved at once; the instants are 00:00Z and 01:00Z, which makes 1:00 winter time and 3:00 summer time
    expect(shapeOf(savedBefore)).toEqual(MOVED_TO_DETAIL);
    expect(shapeOf(savedAfter)).toEqual(MOVED_TO_DETAIL);
    const rowBefore = await us12.onlyBookingNamed(before.name);
    expect(rowBefore.startsAtMs).toBe(utcMs(change.iso, '00:00'));
    expect(rowBefore.endsAtMs).toBe(plusMinutes(utcMs(change.iso, '00:00'), HOUR));
    const rowAfter = await us12.onlyBookingNamed(after.name);
    expect(rowAfter.startsAtMs).toBe(utcMs(change.iso, '01:00'));
    expect(rowAfter.endsAtMs).toBe(plusMinutes(utcMs(change.iso, '01:00'), HOUR));
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore + 2);

    // Act: step 7 (R is moved through the form to M 4:05: the warning about the grid)
    await edit.open(booking.id);
    await edit.changeDay(change.iso);
    await edit.changeTime('04:05');
    const warnedEdit = await edit.submit();

    // Assert: warned about the grid only, R is untouched
    expect(shapeOf(warnedEdit)).toEqual(asksFor(VIOLATION.notOnGrid));
    expect(await us12.booking(booking.id)).toEqual(bookingBefore);

    // Act: step 8 (the confirmation is stopped and sent as a copy with the time 2:30)
    const confirmEdit = await ActionCopy.of(await edit.cancelSaveAnyway(), address);
    expect(confirmEdit.fieldValue('confirm')).toBe(fingerprintOf(warnedEdit));
    const refusedEdit = await confirmEdit.withFields({ time: '02:30' }).send(api);

    // Assert: refused, R stays on D from 10:00 to 11:00, version 1, no audit record
    expect(shapeOf(refusedEdit)).toEqual(refusedWith(CODE.timeNotOffered));
    expect(await us12.booking(booking.id)).toEqual(bookingBefore);
    expect(await us12.auditOf(booking.id)).toEqual([]);
  },
);

// TC-12-58
// US-12/AK27: Když majitelka zapíše čas, který v Praze neexistuje (v den přechodu na letní čas, poslední neděle v březnu, v 02:30) nebo se opakuje (v den přechodu na zimní čas, poslední neděle v říjnu, v 02:30), pak se rezervace neuloží ani po potvrzení upozornění. (zdroj: R-07/AK4)
test(
  'a time that exists twice on the night of the change to winter time is refused at once and also after a confirmation, a write and an edit',
  { tag: ['@US-12', '@US-12/AK27', '@R-07/AK4', '@TC-12-58'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12, extraHTTPHeaders }) => {
    // Arrange: day O is the last Sunday of October, open the whole day; the server shows 12:00 two days before; R is pending on D 10:00 to 11:00
    const env = { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 };
    const { change, next, start } = await startOnClockChange(env, 'autumn');
    const booking = await placeBooking(testBookings, start.service, { isoDay: next.iso, from: '10:00', to: '11:00', status: 'pending', location: 'studio' });
    const bookingBefore = await us12.booking(booking.id);
    const form = new WarnManualForm(page);
    const edit = new WarnEditForm(page);
    const sendings = form.watchSendings();
    const address = clientAddressOf(extraHTTPHeaders);
    const api = page.context().request;
    const createdBefore = await us12.auditCount(AUDIT_ACTION.created);
    const first = newWritten(us12);

    // Act: step 1 (O 2:30 through the form)
    await form.open();
    await form.fill({ serviceName: start.service.name, place: PLACE_LABEL.studio, isoDay: change.iso, time: '02:30', ...first });
    const refused = await form.submit();

    // Assert: refused at once, with the text of the error and without "Přesto uložit"
    expect(shapeOf(refused)).toEqual(refusedWith(CODE.timeNotOffered));
    await expect(form.alertWith(ADMIN_TEXT.timeNotOffered)).toBeVisible();
    await expect(form.saveAnywayButton).toHaveCount(0);
    expect(await savedOf(us12, first)).toEqual(NOTHING);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore);

    // Act and assert: step 2 (copies with 2:00 and 2:55)
    const copies = new OwnerCopies(await ActionCopy.of(lastSending(sendings), address), api, us12, first);
    for (const time of GAP_COPIES) {
      const client = copies.next();
      const reply = await copies.send(client, { time });
      expect(shapeOf(reply), time).toEqual(refusedWith(CODE.timeNotOffered));
      expect(await savedOf(us12, client), time).toEqual(NOTHING);
    }

    // Act: steps 3 and 4 (O 3:05: the warning about the grid; the confirmation is stopped and sent with the time 2:30)
    const third = newWritten(us12);
    await form.open();
    await form.fill({ serviceName: start.service.name, place: PLACE_LABEL.studio, isoDay: change.iso, time: '03:05', ...third });
    const warned = await form.submit();
    expect(shapeOf(warned)).toEqual(asksFor(VIOLATION.notOnGrid));
    const confirmRequest = await ActionCopy.of(await form.cancelSaveAnyway(), address);
    expect(confirmRequest.fieldValue('confirm')).toBe(fingerprintOf(warned));
    const refusedConfirm = await confirmRequest.withFields({ time: '02:30' }).send(api);

    // Assert: refused for the time that exists twice, nothing is saved
    expect(shapeOf(refusedConfirm)).toEqual(refusedWith(CODE.timeNotOffered));
    expect(await savedOf(us12, third)).toEqual(NOTHING);

    // Act: step 5 (R is moved to O 2:30 through the form)
    await edit.open(booking.id);
    await edit.changeDay(change.iso);
    await edit.changeTime('02:30');
    const refusedEdit = await edit.submit();

    // Assert: refused at once, without "Přesto uložit"; R is untouched
    expect(shapeOf(refusedEdit)).toEqual(refusedWith(CODE.timeNotOffered));
    await expect(edit.alertWith(ADMIN_TEXT.timeNotOffered)).toBeVisible();
    await expect(edit.saveAnywayButton).toHaveCount(0);
    expect(await us12.booking(booking.id)).toEqual(bookingBefore);

    // Act: steps 6 and 7 (R is moved to O 4:05: the warning about the grid; the confirmation is stopped and sent with the time 2:30)
    await edit.open(booking.id);
    await edit.changeDay(change.iso);
    await edit.changeTime('04:05');
    const warnedEdit = await edit.submit();
    expect(shapeOf(warnedEdit)).toEqual(asksFor(VIOLATION.notOnGrid));
    const confirmEdit = await ActionCopy.of(await edit.cancelSaveAnyway(), address);
    expect(confirmEdit.fieldValue('confirm')).toBe(fingerprintOf(warnedEdit));
    const refusedEditConfirm = await confirmEdit.withFields({ time: '02:30' }).send(api);

    // Assert: refused, R stays on D from 10:00 to 11:00, version 1, no audit record
    expect(shapeOf(refusedEditConfirm)).toEqual(refusedWith(CODE.timeNotOffered));
    expect(await us12.booking(booking.id)).toEqual(bookingBefore);
    expect(await us12.auditOf(booking.id)).toEqual([]);

    // Act: step 8 (O 3:00 exists once, after the repeated hour)
    const last = newWritten(us12);
    await form.open();
    await form.fill({ serviceName: start.service.name, place: PLACE_LABEL.studio, isoDay: change.iso, time: '03:00', ...last });
    const savedLast = await form.submit();
    await form.waitForSavedBooking();

    // Assert: saved at once; 3:00 winter time is 02:00Z
    expect(shapeOf(savedLast)).toEqual(MOVED_TO_DETAIL);
    const row = await us12.onlyBookingNamed(last.name);
    expect(row.startsAtMs).toBe(utcMs(change.iso, '02:00'));
    expect(row.endsAtMs).toBe(plusMinutes(utcMs(change.iso, '02:00'), HOUR));
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore + 1);
  },
);

// TC-12-62
// US-12/AK27: Když majitelka zapíše čas, který v Praze neexistuje (v den přechodu na letní čas, poslední neděle v březnu, v 02:30) nebo se opakuje (v den přechodu na zimní čas, poslední neděle v říjnu, v 02:30), pak se rezervace neuloží ani po potvrzení upozornění. (zdroj: R-07/AK4)
test(
  'an edit that sends a time that does not exist together with a new note saves neither',
  { tag: ['@US-12', '@US-12/AK27', '@R-07/AK4', '@TC-12-62'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: day M is the last Sunday of March, open the whole day; R is pending at the studio on M at 3:30 (01:30Z) with a note
    const env = { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 };
    const { change, start } = await startOnClockChange(env, 'spring');
    const booking = await placeBooking(testBookings, start.service, { isoDay: change.iso, from: '03:30', to: '04:30', status: 'pending', location: 'studio', note: NOTE.original });
    const bookingBefore = await us12.booking(booking.id);
    expect(bookingBefore.startsAtMs).toBe(utcMs(change.iso, '01:30'));
    const edit = new WarnEditForm(page);

    // Act: steps 1 and 2 (the time 2:30 and a new note in one edit)
    await edit.open(booking.id);
    await edit.changeTime('02:30');
    await edit.changeNote(NOTE.changed);
    const refused = await edit.submit();

    // Assert: refused at once as a time that does not exist, without "Přesto uložit"
    expect(shapeOf(refused)).toEqual(refusedWith(CODE.timeNotOffered));
    await expect(edit.alertWith(ADMIN_TEXT.timeNotOffered)).toBeVisible();
    await expect(edit.saveAnywayButton).toHaveCount(0);

    // Assert: R is as it was: 3:30 (01:30Z), the old note, version 1, no record of an edit
    const row = await us12.booking(booking.id);
    expect(row).toEqual(bookingBefore);
    expect(row.note).toBe(NOTE.original);
    expect((await us12.auditOf(booking.id)).filter((entry) => entry.action === AUDIT_ACTION.updated)).toEqual([]);
  },
);
