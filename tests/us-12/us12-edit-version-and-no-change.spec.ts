// US-12 AK31, AK32 and AK33: an edit in which nothing changed writes no audit record and keeps the version; an edit sent from a form opened before the
// booking changed (or was cancelled) overwrites nothing and the page shows the current state; a move of a booking by 30 minutes does not clash with
// the booking itself.
// Test cases: docs/test-cases/US-12-uprava-existujici-rezervace.md (TC-12-36, TC-12-37, TC-12-38, TC-12-39, TC-12-67).
// The page is read only after the answer of the sending (the form keeps the message of the last sending until a new answer comes).
import { VIOLATION } from '../../data/us12';
import { AUDIT_UPDATED, EDIT_CODE, EDIT_TEXT, NOTE, STATE, TIME, VIOLATION_TEXT } from '../../data/us12-edit';
import { Us12EditForm } from '../../pages/us12-edit-form';
import { Us12Detail } from '../../pages/us12-manual-form';
import { Tk06BookingActions } from '../../pages/tk06-booking-actions';
import { clientAddressOf } from '../../support/audit';
import { pragueInstant } from '../../support/dates';
import { uniquePhone } from '../../support/phones';
import { ActionCopy } from '../../support/us12-copies';
import { addBooking, cancelledByOf, MINUTE_MS } from '../../support/us12-edit-start';
import { expect, test } from '../../support/us12-edit-fixtures';
import { startOwnerDay, withCountryCode } from '../../support/us12-start';

// TC-12-36
// US-12/AK31: Když majitelka uloží úpravu rezervace, v níž nic nezměnila, pak se nezapíše auditní záznam. (zdroj: M-3/AK6)
test(
  'saving an edit in which nothing changed, also the same phone written another way, writes no audit record and keeps the version',
  { tag: ['@US-12', '@US-12/AK31', '@M-3/AK6', '@TC-12-36'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12, extraHTTPHeaders }) => {
    // Arrange: R at the studio on day D from 10:00 to 11:00 with the note "QA poznamka" and a phone in the form "NNN NNN NNN"
    const { day, service } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const booking = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: TIME.ten, to: TIME.eleven, note: 'QA poznamka' });
    const before = await us12.booking(booking.id);
    const form = new Us12EditForm(page);

    // Act: step 1, "Uložit změny" without any change (the request the browser sends is kept)
    await form.open(booking.id);
    const sending = await form.saveWithRequest();

    // Assert: the application takes it as saved; the booking is exactly as it was and no audit record exists
    expect(sending.reply.status).toBe(200);
    expect(sending.reply.state?.status).toBe(STATE.saved);
    expect(await us12.booking(booking.id)).toEqual(before);
    expect(await us12.auditOf(booking.id)).toEqual([]);

    // Act: step 2, a copy of that request with the same phone written as "+420" and nine digits
    const copy = (await ActionCopy.of(sending.request, clientAddressOf(extraHTTPHeaders))).withFields({ phone: withCountryCode(booking.phone) });
    const copyReply = await copy.send(page.context().request);

    // Assert: saved again, the booking is still exactly as it was and there is no audit record
    expect(copyReply.status).toBe(200);
    expect(copyReply.state?.status).toBe(STATE.saved);
    expect(await us12.booking(booking.id)).toEqual(before);
    expect(before).toMatchObject({ version: 1, customerPhone: booking.phone });
    expect(await us12.auditOf(booking.id)).toEqual([]);
  },
);

// TC-12-37
// US-12/AK32: Když majitelka uloží úpravu z formuláře otevřeného před tím, než se rezervace změnila, pak se nic nepřepíše a aplikace ukáže aktuální stav rezervace. (zdroj: M-3/AK8)
test(
  'an edit sent from a form opened before the booking changed overwrites nothing and the form shows the current state',
  { tag: ['@US-12', '@US-12/AK32', '@M-3/AK8', '@TC-12-37', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: R at the studio on day D from 10:00 to 11:00 with phone P and the note "QA poznamka puvodni"; two tabs of the same browser
    const { day, service } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const booking = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: TIME.ten, to: TIME.eleven, note: NOTE.original });
    const otherPhone = uniquePhone();
    us12.track(booking.name, otherPhone);
    const tabB = await page.context().newPage();
    const formA = new Us12EditForm(page);
    const formB = new Us12EditForm(tabB);

    // Act: step 1, tab A opens the detail
    await formA.open(booking.id);
    await expect(formA.phoneField).toHaveValue(booking.phone);
    await expect(formA.noteField).toHaveValue(NOTE.original);

    // Act: step 2, tab B changes the phone to P2 and saves
    await formB.open(booking.id);
    await formB.fillPhone(otherPhone);
    const fromB = await formB.save();

    // Assert: saved; R has the phone P2, version 2, one audit record
    expect(fromB.state?.status).toBe(STATE.saved);
    const afterB = await us12.booking(booking.id);
    expect(afterB).toMatchObject({ customerPhone: otherPhone, note: NOTE.original, version: 2 });
    expect(await us12.auditOf(booking.id)).toHaveLength(1);

    // Act: step 3, tab A (still with version 1) changes the note and saves
    await formA.fillNote(NOTE.fromTabA);
    const stale = await formA.save();

    // Assert: refused as out of date, nothing overwritten (the booking is as after step 2)
    expect(stale.status).toBe(200);
    expect(stale.state?.status).toBe(STATE.error);
    expect(stale.state?.code).toBe(EDIT_CODE.stale);
    await expect(formA.alertWith(EDIT_TEXT.stale)).toBeVisible();
    expect(await us12.booking(booking.id)).toEqual(afterB);
    expect(await us12.auditOf(booking.id)).toHaveLength(1);

    // Assert: the form of tab A shows the current state, the phone P2 and the original note (not the one sent)
    await expect(formA.phoneField).toHaveValue(otherPhone);
    await expect(formA.noteField).toHaveValue(NOTE.original);

    // Act: step 4, the note is changed again in the form that carries the new version
    await formA.fillNote(NOTE.fromTabA);
    const saved = await formA.save();

    // Assert: saved; the phone P2 and the note from tab A, version 3, two audit records
    expect(saved.status).toBe(200);
    expect(saved.state?.status).toBe(STATE.saved);
    expect(await us12.booking(booking.id)).toMatchObject({ customerPhone: otherPhone, note: NOTE.fromTabA, version: 3 });
    expect(await us12.auditOf(booking.id)).toHaveLength(2);
  },
);

// TC-12-38
// US-12/AK32: Když majitelka uloží úpravu z formuláře otevřeného před tím, než se rezervace změnila, pak se nic nepřepíše a aplikace ukáže aktuální stav rezervace. (zdroj: M-3/AK8)
test(
  'confirming the old warning from an out of date form is refused before the rules are looked at',
  { tag: ['@US-12', '@US-12/AK32', '@M-3/AK8', '@TC-12-38'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: a pending R at the studio on day D from 10:00 to 11:00 with phone P; two tabs of the same browser
    const { day, service } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const booking = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: TIME.ten, to: TIME.eleven });
    const otherPhone = uniquePhone();
    us12.track(booking.name, otherPhone);
    const tabB = await page.context().newPage();
    const formA = new Us12EditForm(page);
    const formB = new Us12EditForm(tabB);

    // Act: step 1, tab A moves R to 09:15 and gets the warning about the grid
    await formA.open(booking.id);
    await formA.fillTime('09:15');
    const warned = await formA.save();
    expect(warned.state?.status).toBe(STATE.confirm);
    expect(warned.state?.violations).toEqual([VIOLATION.notOnGrid]);
    const fingerprint = warned.state?.fingerprint ?? '';
    expect(fingerprint).not.toBe('');
    await expect(formA.warningItems).toHaveText([VIOLATION_TEXT.NOT_ON_GRID]);

    // Act: step 2, tab B changes the phone to P2 and saves
    await formB.open(booking.id);
    await formB.fillPhone(otherPhone);
    const fromB = await formB.save();

    // Assert: saved; R has the phone P2, version 2, one audit record
    expect(fromB.state?.status).toBe(STATE.saved);
    const afterB = await us12.booking(booking.id);
    expect(afterB).toMatchObject({ customerPhone: otherPhone, version: 2 });
    expect(await us12.auditOf(booking.id)).toHaveLength(1);

    // Act: step 3, tab A clicks "Přesto uložit" of the old warning
    const confirmed = await formA.saveAnywayWithRequest();

    // Assert: the sending carried the old fingerprint and the old version, and the answer is the refusal as out of date: neither a new warning nor a save
    expect(confirmed.sent.fieldValue('confirm')).toBe(fingerprint);
    expect(confirmed.sent.fieldValue('version')).toBe('1');
    expect(confirmed.reply.status).toBe(200);
    expect(confirmed.reply.state?.status).toBe(STATE.error);
    expect(confirmed.reply.state?.code).toBe(EDIT_CODE.stale);
    await expect(formA.alertWith(EDIT_TEXT.stale)).toBeVisible();
    await expect(formA.warning).toHaveCount(0);
    await expect(formA.saveAnywayButton).toHaveCount(0);
    expect(await us12.booking(booking.id)).toEqual(afterB);
    expect(await us12.auditOf(booking.id)).toHaveLength(1);

    // Assert: the form of tab A shows the current state, the time 10:00 and the phone P2
    await expect(formA.timeField).toHaveValue(TIME.ten);
    await expect(formA.phoneField).toHaveValue(otherPhone);
  },
);

// TC-12-39
// US-12/AK33: Když majitelka posune rezervaci 10:00–11:00 o 30 minut na 10:30, pak se uloží bez chyby překryvu, protože rezervace nekoliduje sama se sebou. (zdroj: M-3/AK9)
test(
  'moving a booking at the client by 30 minutes is saved without an overlap error and without a warning about the pause',
  { tag: ['@US-12', '@US-12/AK33', '@M-3/AK9', '@TC-12-39', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: R at the client's home (with an address) on day D from 10:00 to 11:00, service A, the pause of the travel 30 minutes, nothing else on the day
    const { day, service } = await startOwnerDay(
      { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 },
      { rules: { travelPauseMinutes: 30 } },
    );
    const booking = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: TIME.ten, to: TIME.eleven, location: 'client_home' });
    const form = new Us12EditForm(page);

    // Act: step 1, only the time, to 10:30
    await form.open(booking.id);
    await form.fillTime('10:30');
    const reply = await form.save();

    // Assert: saved at once; no error of an overlap and no warning
    expect(reply.status).toBe(200);
    expect(reply.state?.status).toBe(STATE.saved);
    expect(reply.state?.code).toBeUndefined();
    expect(reply.state?.violations).toBeUndefined();
    await expect(form.savedMessage).toBeVisible();
    await expect(form.anyAlert).toHaveCount(0);

    // Assert: R is from 10:30 to 11:30, version 2, one audit record with the old and the new start
    const row = await us12.booking(booking.id);
    expect(row.version).toBe(2);
    expect(row.startsAtMs).toBe(pragueInstant(day.iso, '10:30').getTime());
    expect(row.endsAtMs).toBe(row.startsAtMs + 60 * MINUTE_MS);
    const audit = await us12.auditOf(booking.id);
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({ ...AUDIT_UPDATED, entityId: booking.id });
    expect(audit[0].before).toEqual({ startsAt: pragueInstant(day.iso, TIME.ten).toISOString() });
    expect(audit[0].after).toEqual({ startsAt: pragueInstant(day.iso, '10:30').toISOString() });
  },
);

// TC-12-67
// US-12/AK32: Když majitelka uloží úpravu z formuláře otevřeného před tím, než se rezervace změnila, pak se nic nepřepíše a aplikace ukáže aktuální stav rezervace. (zdroj: M-3/AK8)
test(
  'an edit from an old form of a booking cancelled in another tab is refused and the detail shows it cancelled',
  { tag: ['@US-12', '@US-12/AK32', '@M-3/AK8', '@TC-12-67'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: R at the studio on day D from 10:00 to 11:00 with the note "QA poznamka puvodni"; two tabs of the same browser
    const { day, service } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const booking = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: TIME.ten, to: TIME.eleven, note: NOTE.original });
    const tabB = await page.context().newPage();
    const formA = new Us12EditForm(page);

    // Act: step 1, tab A opens the detail
    await formA.open(booking.id);
    await expect(formA.noteField).toHaveValue(NOTE.original);

    // Act: step 2, tab B cancels R with the reason "Ruším já"
    const actionsB = new Tk06BookingActions(tabB);
    await actionsB.open(booking.id);
    const cancelled = await actionsB.cancelByOwner();
    expect((await cancelled.state())?.status).toBe(STATE.saved);

    // Assert: R is cancelled by the owner
    const afterCancel = await us12.booking(booking.id);
    expect(afterCancel.status).toBe('cancelled');
    expect(await cancelledByOf(db, booking.id)).toBe('owner');

    // Act: step 3, tab A changes the note and saves
    await formA.fillNote(NOTE.fromTabA);
    const refused = await formA.save();

    // Assert: refused because R is cancelled (this has priority over "out of date"); nothing written, no audit record of an edit
    expect(refused.status).toBe(200);
    expect(refused.state?.status).toBe(STATE.error);
    expect(refused.state?.code).toBe(EDIT_CODE.alreadyCancelled);
    expect(await us12.booking(booking.id)).toEqual(afterCancel);
    expect(afterCancel.note).toBe(NOTE.original);
    expect((await us12.auditOf(booking.id)).filter((entry) => entry.action === AUDIT_UPDATED.action)).toEqual([]);

    // Assert: the page shows the cancelled booking (its detail, the sentence of a cancelled booking in place of the forms)
    const detail = new Us12Detail(page);
    await expect(detail.status).toHaveText(EDIT_TEXT.statusCancelled);
    await expect(formA.cancelledNote(EDIT_TEXT.cancelledNote)).toBeVisible();
  },
);
