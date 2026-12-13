// US-12 AK22: the owner's edit of the phone does not check the limit of bookings per phone (2 future bookings through the web), and an edit
// that changes only personal data (phone, note) checks no rule of the time, even for a booking that breaks the rules today.
// Test cases: docs/test-cases/US-12-uprava-existujici-rezervace.md (TC-12-28, TC-12-29).
// The page is read only after the answer of the sending (the form keeps the message of the last sending until a new answer comes).
import { PLACE } from '../../data/us12';
import { AUDIT_UPDATED, NOTE, STATE, TIME } from '../../data/us12-edit';
import { Us12EditForm } from '../../pages/us12-edit-form';
import { openDayAfter, pragueInstant } from '../../support/dates';
import { uniquePhone } from '../../support/phones';
import { addBooking, closeSaturday, firstSaturdayFromDayAfterTomorrow, prepareDays } from '../../support/us12-edit-start';
import { expect, test } from '../../support/us12-edit-fixtures';
import { startOwnerDay, withCountryCode } from '../../support/us12-start';

// TC-12-28
// US-12/AK22: Když majitelka upraví telefon existující rezervace na číslo, které už vyčerpalo limit rezervací přes web (2 budoucí rezervace), pak se změna uloží, protože operace majitelky limit nekontrolují. (zdroj: R-06/AK5)
test(
  'changing the phone of a booking to a number that used up the limit of web bookings is saved',
  { tag: ['@US-12', '@US-12/AK22', '@R-06/AK5', '@TC-12-28'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: the limit per phone is 2 (read back from the table); phone P1 has two future web bookings on day D2; R has another phone P0
    const { day, service } = await startOwnerDay(
      { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 },
      { rules: { maxBookingsPerPhone: 2 } },
    );
    const day2 = openDayAfter(day);
    await prepareDays({ db, rules }, [day2]);
    expect((await rules.rules()).maxBookingsPerPhone).toBe(2);
    const sharedPhone = uniquePhone();
    await addBooking({ testBookings, us12 }, { service, isoDay: day2.iso, from: TIME.ten, to: TIME.eleven, phone: sharedPhone });
    await addBooking({ testBookings, us12 }, { service, isoDay: day2.iso, from: '13:00', to: '14:00', phone: sharedPhone, status: 'confirmed' });
    const booking = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: TIME.ten, to: TIME.eleven });
    const before = await us12.booking(booking.id);
    expect(await us12.openWebBookingsOfPhone(sharedPhone)).toBe(2);
    const form = new Us12EditForm(page);

    // Act: step 1, the phone of R to P1 written as "+420" and nine digits
    await form.open(booking.id);
    await form.fillPhone(withCountryCode(sharedPhone));
    const reply = await form.save();

    // Assert: saved at once, no limit error and no warning
    expect(reply.status).toBe(200);
    expect(reply.state?.status).toBe(STATE.saved);
    expect(reply.state?.code).toBeUndefined();
    expect(reply.state?.violations).toBeUndefined();
    await expect(form.savedMessage).toBeVisible();
    await expect(form.anyAlert).toHaveCount(0);

    // Assert: R has the phone P1 in the stored form, the time is the same, version 2, one audit record with the name of the field only
    const row = await us12.booking(booking.id);
    expect(row.customerPhone).toBe(sharedPhone);
    expect(row.startsAtMs).toBe(before.startsAtMs);
    expect(row.endsAtMs).toBe(before.endsAtMs);
    expect(row.version).toBe(2);
    const audit = await us12.auditOf(booking.id);
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({ ...AUDIT_UPDATED, entityId: booking.id });
    expect(audit[0].before).toEqual({});
    expect(audit[0].after).toEqual({ changedPersonal: 'customerPhone' });
    expect(await us12.openWebBookingsOfPhone(sharedPhone)).toBe(3);
  },
);

// TC-12-29
// US-12/AK22: Když majitelka upraví telefon existující rezervace na číslo, které už vyčerpalo limit rezervací přes web (2 budoucí rezervace), pak se změna uloží, protože operace majitelky limit nekontrolují. (zdroj: R-06/AK5)
// The behaviour is from the code (api.ts:345-346), the specification says nothing about a booking that breaks the rules today.
test(
  'changing only the phone or only the note of a booking on a closed day outside the grid is saved at once without a warning',
  { tag: ['@US-12', '@US-12/AK22', '@R-06/AK5', '@TC-12-29'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: day S is the first Saturday from the day after tomorrow, closed on purpose; R is confirmed at the studio on day S from 10:15 to 11:15
    const { service } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const saturday = firstSaturdayFromDayAfterTomorrow();
    await closeSaturday({ db, rules }, saturday);
    const booking = await addBooking({ testBookings, us12 }, { service, isoDay: saturday.iso, from: '10:15', to: '11:15', status: 'confirmed' });
    const newPhone = uniquePhone();
    us12.track(booking.name, newPhone);
    const before = await us12.booking(booking.id);
    const form = new Us12EditForm(page);

    // Act: step 1, only the phone
    await form.open(booking.id);
    await form.fillPhone(newPhone);
    const phoneReply = await form.save();

    // Assert: saved at once, no warning about the closed day or the grid; new phone, same time, version 2, one audit record
    expect(phoneReply.status).toBe(200);
    expect(phoneReply.state?.status).toBe(STATE.saved);
    expect(phoneReply.state?.violations).toBeUndefined();
    await expect(form.savedMessage).toBeVisible();
    await expect(form.warning).toHaveCount(0);
    const afterPhone = await us12.booking(booking.id);
    expect(afterPhone).toMatchObject({ customerPhone: newPhone, version: 2, location: PLACE.studio });
    expect(afterPhone.startsAtMs).toBe(pragueInstant(saturday.iso, '10:15').getTime());
    expect(afterPhone.endsAtMs).toBe(before.endsAtMs);
    const auditAfterPhone = await us12.auditOf(booking.id);
    expect(auditAfterPhone).toHaveLength(1);
    expect(auditAfterPhone[0].after).toEqual({ changedPersonal: 'customerPhone' });

    // Act: step 2, only the note
    await expect(form.phoneField).toHaveValue(newPhone);
    await form.fillNote(NOTE.changed);
    const noteReply = await form.save();

    // Assert: saved at once, new note, same time, version 3, a second audit record with the name of the field only
    expect(noteReply.status).toBe(200);
    expect(noteReply.state?.status).toBe(STATE.saved);
    expect(noteReply.state?.violations).toBeUndefined();
    await expect(form.warning).toHaveCount(0);
    const afterNote = await us12.booking(booking.id);
    expect(afterNote).toMatchObject({ note: NOTE.changed, version: 3 });
    expect(afterNote.startsAtMs).toBe(before.startsAtMs);
    expect(afterNote.endsAtMs).toBe(before.endsAtMs);
    const auditAfterNote = await us12.auditOf(booking.id);
    expect(auditAfterNote).toHaveLength(2);
    expect(auditAfterNote[1].before).toEqual({});
    expect(auditAfterNote[1].after).toEqual({ changedPersonal: 'note' });
  },
);
