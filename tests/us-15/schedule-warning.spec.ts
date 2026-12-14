// US-15 AK26 and AK33 to AK35: a change of the working hours leaves the existing bookings as they are, lists the bookings that would lie
// outside the new hours (and saves only after the owner confirms), does not warn when nothing is affected, and does not miss a booking
// that came between the warning and the confirmation.
// Test cases: docs/test-cases/US-15-zmeny-a-rezervace.md (TC-15-80 to TC-15-89).
import type pg from 'pg';
import { TEST_SERVICE } from '../../data/booking-data';
import { SAVED_TEXT } from '../../data/us15';
import type { OwnerSettingsPage } from '../../pages/owner-settings-page';
import type { TestBookings } from '../../support/bookings';
import { firstOpenDayFromDayAfterTomorrow, pragueInstant } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { uniquePhone } from '../../support/phones';
import { type PreparedService, uniqueName } from '../../support/services';
import { fullBookingRows } from '../../support/us15-evidence';
import { expect, openSettingsAsOwner, test } from '../../support/us15-fixtures';
import { isoWeekdayOf, requireNoOpenFutureBookings, type SettingsGuard } from '../../support/us15-settings';

type OwnBooking = { id: string; name: string; phone: string; from: string; to: string };

// The weekday of the first open day from the day after tomorrow is open 09:00-17:00 and the days around it are empty.
async function prepareDay(db: pg.Pool, settingsGuard: SettingsGuard) {
  const dayD = firstOpenDayFromDayAfterTomorrow();
  await requireEmptyDays(db, [dayD.iso]);
  await settingsGuard.openWeekdayOf(dayD, '09:00', '17:00');
  return { dayD, weekday: isoWeekdayOf(dayD) };
}

// A booking of the test written straight into the table (a precondition): its own name and phone, at the studio.
async function addBooking(
  testBookings: TestBookings,
  service: PreparedService,
  isoDay: string,
  slot: { from: string; to: string; status: 'pending' | 'confirmed' | 'cancelled' },
): Promise<OwnBooking> {
  const name = uniqueName('QA Klient');
  const phone = uniquePhone();
  const id = await testBookings.insertOccupying({
    service,
    isoDay,
    from: slot.from,
    to: slot.to,
    status: slot.status,
    location: 'studio',
    address: null,
    customerName: name,
    customerPhone: phone,
  });
  return { id, name, phone, from: slot.from, to: slot.to };
}

// The warning lists this booking with its time, its name and its phone.
async function expectListed(settings: OwnerSettingsPage, booking: OwnBooking): Promise<void> {
  const line = settings.affectedItem(booking.name);
  await expect(line).toBeVisible();
  await expect(line).toContainText(booking.phone);
  await expect(line).toContainText(booking.from);
  await expect(line).toContainText(booking.to);
}

// The warning does not mention this booking: its name is nowhere in it.
async function expectNotListed(settings: OwnerSettingsPage, booking: OwnBooking): Promise<void> {
  await expect(settings.affected).not.toContainText(booking.name);
}

// TC-15-80
// US-15/AK26: Když majitelka změní pracovní dobu dne, pak existující rezervace zůstanou beze změny (čas, služba, stav). (zdroj: R-13)
test(
  'a change of the working hours of a day leaves the existing bookings as they are',
  { tag: ['@US-15', '@US-15/AK26', '@R-13', '@TC-15-80'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testBookings, settingsGuard }) => {
    // Arrange: nothing open anywhere else (otherwise BLOKOVÁNO), then a pending booking 10-11 and a confirmed one 13-14 on day D
    await requireNoOpenFutureBookings(db);
    const { dayD, weekday } = await prepareDay(db, settingsGuard);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const pending = await addBooking(testBookings, service, dayD.iso, { from: '10:00', to: '11:00', status: 'pending' });
    const confirmed = await addBooking(testBookings, service, dayD.iso, { from: '13:00', to: '14:00', status: 'confirmed' });
    const before = await fullBookingRows(db, [pending.id, confirmed.id]);
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Steps 2 and 3: the hours 09:30-16:30 hold both bookings
    await settings.fillDay(weekday, { from: '09:30', to: '16:30' });
    await settings.saveSchedule();

    // Assert: saved at once, no warning, the day has the new hours and the two rows are the same as before
    await expect(settings.scheduleStatus).toHaveText(SAVED_TEXT);
    await expect(settings.affected).toHaveCount(0);
    expect(await settingsGuard.weekday(weekday)).toEqual({ weekday, closed: false, opensAt: '09:30:00', closesAt: '16:30:00' });
    expect(await fullBookingRows(db, [pending.id, confirmed.id])).toEqual(before);
  },
);

// TC-15-81
// US-15/AK33: Když majitelka uloží rozvrh, po kterém by čekající nebo potvrzená rezervace, která ještě neskončila (i právě probíhající), ležela celá nebo zčásti mimo pracovní dobu nebo ve dni označeném jako zavřený, pak aplikace před uložením vypíše dotčené rezervace a uloží rozvrh až po potvrzení; rezervace zůstanou beze změny. (zdroj: M-10, M-10/AK1)
test(
  'bookings before the new start are listed, the schedule is saved only after the confirmation and the bookings stay',
  { tag: ['@US-15', '@US-15/AK33', '@M-10', '@M-10/AK1', '@TC-15-81', '@core'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testBookings, settingsGuard }) => {
    // Arrange: R1 pending 09:00-10:00 (outside), R2 confirmed 10:30-11:30 (partly outside), R3 pending 13:00-14:00 (inside)
    const { dayD, weekday } = await prepareDay(db, settingsGuard);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const r1 = await addBooking(testBookings, service, dayD.iso, { from: '09:00', to: '10:00', status: 'pending' });
    const r2 = await addBooking(testBookings, service, dayD.iso, { from: '10:30', to: '11:30', status: 'confirmed' });
    const r3 = await addBooking(testBookings, service, dayD.iso, { from: '13:00', to: '14:00', status: 'pending' });
    const before = await fullBookingRows(db, [r1.id, r2.id, r3.id]);
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Steps 1 and 2: the start 11:00 and "Uložit"
    await settings.fillDay(weekday, { from: '11:00' });
    await settings.saveSchedule();

    // Assert: the warning lists R1 and R2 (time, name, phone) and not R3; the day is still 09:00-17:00 (step 3)
    await expectListed(settings, r1);
    await expectListed(settings, r2);
    await expectNotListed(settings, r3);
    expect(await settingsGuard.weekday(weekday)).toEqual({ weekday, closed: false, opensAt: '09:00:00', closesAt: '17:00:00' });

    // Steps 4 and 5: "Přesto uložit": the day has 11:00-17:00 and the three bookings are unchanged
    await settings.saveScheduleAnyway();
    await expect(settings.scheduleStatus).toHaveText(SAVED_TEXT);
    expect(await settingsGuard.weekday(weekday)).toEqual({ weekday, closed: false, opensAt: '11:00:00', closesAt: '17:00:00' });
    expect(await fullBookingRows(db, [r1.id, r2.id, r3.id])).toEqual(before);
  },
);

// TC-15-82
// US-15/AK33: Když majitelka uloží rozvrh, po kterém by čekající nebo potvrzená rezervace, která ještě neskončila (i právě probíhající), ležela celá nebo zčásti mimo pracovní dobu nebo ve dni označeném jako zavřený, pak aplikace před uložením vypíše dotčené rezervace a uloží rozvrh až po potvrzení; rezervace zůstanou beze změny. (zdroj: M-10, M-10/AK1)
test(
  'bookings after the new end are listed and the schedule is not saved',
  { tag: ['@US-15', '@US-15/AK33', '@M-10', '@M-10/AK1', '@TC-15-82'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testBookings, settingsGuard }) => {
    // Arrange: R1 pending 15:30-16:30 (partly outside), R2 confirmed 16:30-17:00 (wholly outside), R3 pending 09:00-10:00 (inside).
    // The test case gives R2 as 16:00-17:00, which overlaps R1; the table refuses overlapping bookings (bookings_no_overlap),
    // so R2 starts where R1 ends. It is still wholly after the new end 16:00, which is what the case needs.
    const { dayD, weekday } = await prepareDay(db, settingsGuard);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const r1 = await addBooking(testBookings, service, dayD.iso, { from: '15:30', to: '16:30', status: 'pending' });
    const r2 = await addBooking(testBookings, service, dayD.iso, { from: '16:30', to: '17:00', status: 'confirmed' });
    const r3 = await addBooking(testBookings, service, dayD.iso, { from: '09:00', to: '10:00', status: 'pending' });
    const before = await fullBookingRows(db, [r1.id, r2.id, r3.id]);
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Steps 1 and 2: the end 16:00 and "Uložit"
    await settings.fillDay(weekday, { to: '16:00' });
    await settings.saveSchedule();

    // Assert: R1 and R2 are listed, R3 is not; the day and the bookings are as before
    await expectListed(settings, r1);
    await expectListed(settings, r2);
    await expectNotListed(settings, r3);
    expect(await settingsGuard.weekday(weekday)).toEqual({ weekday, closed: false, opensAt: '09:00:00', closesAt: '17:00:00' });
    expect(await fullBookingRows(db, [r1.id, r2.id, r3.id])).toEqual(before);
  },
);

// TC-15-83
// US-15/AK33: Když majitelka uloží rozvrh, po kterém by čekající nebo potvrzená rezervace, která ještě neskončila (i právě probíhající), ležela celá nebo zčásti mimo pracovní dobu nebo ve dni označeném jako zavřený, pak aplikace před uložením vypíše dotčené rezervace a uloží rozvrh až po potvrzení; rezervace zůstanou beze změny. (zdroj: M-10, M-10/AK1)
test(
  'closing a day with bookings lists them and the day is closed after the confirmation',
  { tag: ['@US-15', '@US-15/AK33', '@M-10', '@M-10/AK1', '@TC-15-83'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testBookings, settingsGuard }) => {
    // Arrange: R1 pending 10:00-11:00 and R2 confirmed 14:00-15:00 on day D
    const { dayD, weekday } = await prepareDay(db, settingsGuard);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const r1 = await addBooking(testBookings, service, dayD.iso, { from: '10:00', to: '11:00', status: 'pending' });
    const r2 = await addBooking(testBookings, service, dayD.iso, { from: '14:00', to: '15:00', status: 'confirmed' });
    const before = await fullBookingRows(db, [r1.id, r2.id]);
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Steps 1 and 2: "Zavřeno" and "Uložit"; both bookings are listed and the day is still open
    await settings.closedCheckbox(weekday).check();
    await settings.saveSchedule();
    await expectListed(settings, r1);
    await expectListed(settings, r2);
    expect((await settingsGuard.weekday(weekday)).closed).toBe(false);

    // Step 3: "Přesto uložit": the day is closed and the bookings are unchanged
    await settings.saveScheduleAnyway();
    await expect(settings.scheduleStatus).toHaveText(SAVED_TEXT);
    expect(await settingsGuard.weekday(weekday)).toEqual({ weekday, closed: true, opensAt: '09:00:00', closesAt: '17:00:00' });
    expect(await fullBookingRows(db, [r1.id, r2.id])).toEqual(before);
  },
);

// TC-15-84
// US-15/AK33: Když majitelka uloží rozvrh, po kterém by čekající nebo potvrzená rezervace, která ještě neskončila (i právě probíhající), ležela celá nebo zčásti mimo pracovní dobu nebo ve dni označeném jako zavřený, pak aplikace před uložením vypíše dotčené rezervace a uloží rozvrh až po potvrzení; rezervace zůstanou beze změny. (zdroj: M-10, M-10/AK1)
// Hraniční případ: rezervace, která právě probíhá.
test(
  'a booking that is in progress is listed too',
  { tag: ['@US-15', '@US-15/AK33', '@M-10', '@M-10/AK1', '@TC-15-84'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testBookings, serverClock, settingsGuard }) => {
    // Arrange: R confirmed 10:00-11:00 on day D
    const { dayD, weekday } = await prepareDay(db, settingsGuard);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const r = await addBooking(testBookings, service, dayD.iso, { from: '10:00', to: '11:00', status: 'confirmed' });
    const before = await fullBookingRows(db, [r.id]);
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Step 1: the clock of the application shows day D 10:30, R is in progress (set after the login)
    await serverClock.set(pragueInstant(dayD.iso, '10:30'));

    // Steps 2 and 3: the start 11:00 and "Uložit"
    await settings.fillDay(weekday, { from: '11:00' });
    await settings.saveSchedule();

    // Assert: R is listed, the day and R are as before
    await expectListed(settings, r);
    expect(await settingsGuard.weekday(weekday)).toEqual({ weekday, closed: false, opensAt: '09:00:00', closesAt: '17:00:00' });
    expect(await fullBookingRows(db, [r.id])).toEqual(before);
  },
);

// TC-15-85
// US-15/AK33: Když majitelka uloží rozvrh, po kterém by čekající nebo potvrzená rezervace, která ještě neskončila (i právě probíhající), ležela celá nebo zčásti mimo pracovní dobu nebo ve dni označeném jako zavřený, pak aplikace před uložením vypíše dotčené rezervace a uloží rozvrh až po potvrzení; rezervace zůstanou beze změny. (zdroj: M-10, M-10/AK1)
// Hraniční případ: rezervace přesně v nové pracovní době.
test(
  'a booking exactly within the new hours does not cause a warning',
  { tag: ['@US-15', '@US-15/AK33', '@M-10', '@M-10/AK1', '@TC-15-85'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testBookings, settingsGuard }) => {
    // Arrange: nothing open anywhere else (otherwise BLOKOVÁNO), R pending 10:00-11:00 on day D
    await requireNoOpenFutureBookings(db);
    const { dayD, weekday } = await prepareDay(db, settingsGuard);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const r = await addBooking(testBookings, service, dayD.iso, { from: '10:00', to: '11:00', status: 'pending' });
    const before = await fullBookingRows(db, [r.id]);
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Steps 1 and 2: the hours 10:00-11:00 and "Uložit"
    await settings.fillDay(weekday, { from: '10:00', to: '11:00' });
    await settings.saveSchedule();

    // Assert: "Uloženo." and no warning; the day has 10:00-11:00 and R is unchanged
    await expect(settings.scheduleStatus).toHaveText(SAVED_TEXT);
    await expect(settings.affected).toHaveCount(0);
    expect(await settingsGuard.weekday(weekday)).toEqual({ weekday, closed: false, opensAt: '10:00:00', closesAt: '11:00:00' });
    expect(await fullBookingRows(db, [r.id])).toEqual(before);
  },
);

// TC-15-86
// US-15/AK33: Když majitelka uloží rozvrh, po kterém by čekající nebo potvrzená rezervace, která ještě neskončila (i právě probíhající), ležela celá nebo zčásti mimo pracovní dobu nebo ve dni označeném jako zavřený, pak aplikace před uložením vypíše dotčené rezervace a uloží rozvrh až po potvrzení; rezervace zůstanou beze změny. (zdroj: M-10, M-10/AK1)
// Hraniční případ: rezervace o 5 minut mimo novou dobu. Kontrolní větev je TC-15-85.
test(
  'a booking five minutes outside the new hours causes a warning, at the start and at the end',
  { tag: ['@US-15', '@US-15/AK33', '@M-10', '@M-10/AK1', '@TC-15-86'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testBookings, settingsGuard }) => {
    // Arrange: R pending 10:00-11:00 on day D
    const { dayD, weekday } = await prepareDay(db, settingsGuard);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const r = await addBooking(testBookings, service, dayD.iso, { from: '10:00', to: '11:00', status: 'pending' });
    const before = await fullBookingRows(db, [r.id]);
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Steps 1 to 3: the start 10:05 (R begins five minutes before it)
    await settings.fillDay(weekday, { from: '10:05', to: '11:00' });
    await settings.saveSchedule();
    await expectListed(settings, r);
    expect(await settingsGuard.weekday(weekday)).toEqual({ weekday, closed: false, opensAt: '09:00:00', closesAt: '17:00:00' });

    // Steps 4 to 6: the hours 10:00-10:55 (R ends five minutes after it); "Uložit", not "Přesto uložit"
    await settings.fillDay(weekday, { from: '10:00', to: '10:55' });
    await settings.saveSchedule();
    await expectListed(settings, r);
    expect(await settingsGuard.weekday(weekday)).toEqual({ weekday, closed: false, opensAt: '09:00:00', closesAt: '17:00:00' });
    expect(await fullBookingRows(db, [r.id])).toEqual(before);
  },
);

// TC-15-87
// US-15/AK34: Když by po změně rozvrhu mimo pracovní dobu ležela jen rezervace, která už skončila, nebo zrušená rezervace, pak aplikace nevypíše žádné upozornění a rozvrh se uloží hned. (zdroj: M-10, M-10/AK1)
test(
  'a booking that has ended causes no warning and the schedule is saved at once',
  { tag: ['@US-15', '@US-15/AK34', '@M-10', '@M-10/AK1', '@TC-15-87'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testBookings, serverClock, settingsGuard }) => {
    // Arrange: nothing open anywhere else (otherwise BLOKOVÁNO), R confirmed 09:00-10:00 on day D
    await requireNoOpenFutureBookings(db);
    const { dayD, weekday } = await prepareDay(db, settingsGuard);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const r = await addBooking(testBookings, service, dayD.iso, { from: '09:00', to: '10:00', status: 'confirmed' });
    const before = await fullBookingRows(db, [r.id]);
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Step 1: the clock of the application shows day D 12:00, R has ended (set after the login)
    await serverClock.set(pragueInstant(dayD.iso, '12:00'));

    // Steps 2 and 3: the start 11:00 and "Uložit"
    await settings.fillDay(weekday, { from: '11:00' });
    await settings.saveSchedule();

    // Assert: "Uloženo." and no warning; the day has 11:00-17:00 and R is unchanged
    await expect(settings.scheduleStatus).toHaveText(SAVED_TEXT);
    await expect(settings.affected).toHaveCount(0);
    expect(await settingsGuard.weekday(weekday)).toEqual({ weekday, closed: false, opensAt: '11:00:00', closesAt: '17:00:00' });
    expect(await fullBookingRows(db, [r.id])).toEqual(before);
  },
);

// TC-15-88
// US-15/AK34: Když by po změně rozvrhu mimo pracovní dobu ležela jen rezervace, která už skončila, nebo zrušená rezervace, pak aplikace nevypíše žádné upozornění a rozvrh se uloží hned. (zdroj: M-10, M-10/AK1)
// Kontrolní větev je TC-15-81: stejná změna s čekající rezervací upozorní.
test(
  'a cancelled booking causes no warning and the schedule is saved at once',
  { tag: ['@US-15', '@US-15/AK34', '@M-10', '@M-10/AK1', '@TC-15-88'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testBookings, settingsGuard }) => {
    // Arrange: nothing open anywhere else (otherwise BLOKOVÁNO), R cancelled 09:00-10:00 on day D
    await requireNoOpenFutureBookings(db);
    const { dayD, weekday } = await prepareDay(db, settingsGuard);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const r = await addBooking(testBookings, service, dayD.iso, { from: '09:00', to: '10:00', status: 'cancelled' });
    const before = await fullBookingRows(db, [r.id]);
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Steps 1 and 2: the start 11:00 and "Uložit"
    await settings.fillDay(weekday, { from: '11:00' });
    await settings.saveSchedule();

    // Assert: "Uloženo." and no warning; the day has 11:00-17:00 and R is still cancelled and unchanged
    await expect(settings.scheduleStatus).toHaveText(SAVED_TEXT);
    await expect(settings.affected).toHaveCount(0);
    expect(await settingsGuard.weekday(weekday)).toEqual({ weekday, closed: false, opensAt: '11:00:00', closesAt: '17:00:00' });
    const after = await fullBookingRows(db, [r.id]);
    expect(after).toEqual(before);
    expect(after[0].status).toBe('cancelled');
  },
);

// TC-15-89
// US-15/AK35: Když se po zobrazení upozornění na rezervace mimo novou pracovní dobu a před potvrzením uložení objeví nová rezervace mimo tuto dobu, pak potvrzení kontrolu provede znovu, rozvrh se potichu neuloží a majitelka dostane aktualizované upozornění i s touto rezervací. (zdroj: M-10, M-10/AK1)
test(
  'a booking that appears between the warning and the confirmation is not missed: the confirmation shows a new warning with it',
  { tag: ['@US-15', '@US-15/AK35', '@M-10', '@M-10/AK1', '@TC-15-89'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testBookings, settingsGuard }) => {
    // Arrange: R1 pending 09:00-10:00 on day D
    const { dayD, weekday } = await prepareDay(db, settingsGuard);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const r1 = await addBooking(testBookings, service, dayD.iso, { from: '09:00', to: '10:00', status: 'pending' });
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Steps 1 and 2: the start 11:00 and "Uložit": the warning has R1
    await settings.fillDay(weekday, { from: '11:00' });
    await settings.saveSchedule();
    await expectListed(settings, r1);

    // Step 3: a new pending booking R2 10:00-10:30 (outside the new hours) is written to the database
    const r2 = await addBooking(testBookings, service, dayD.iso, { from: '10:00', to: '10:30', status: 'pending' });
    const before = await fullBookingRows(db, [r1.id, r2.id]);

    // Steps 4 and 5: "Přesto uložit": nothing is saved, the new warning has R2 as well as R1
    await settings.saveScheduleAnyway();
    await expectListed(settings, r2);
    await expectListed(settings, r1);
    await expect(settings.scheduleStatus).toHaveCount(0);
    expect(await settingsGuard.weekday(weekday)).toEqual({ weekday, closed: false, opensAt: '09:00:00', closesAt: '17:00:00' });

    // Steps 6 and 7: "Přesto uložit" again, now with the new confirmation: saved, both bookings unchanged
    await settings.saveScheduleAnyway();
    await expect(settings.scheduleStatus).toHaveText(SAVED_TEXT);
    expect(await settingsGuard.weekday(weekday)).toEqual({ weekday, closed: false, opensAt: '11:00:00', closesAt: '17:00:00' });
    expect(await fullBookingRows(db, [r1.id, r2.id])).toEqual(before);
  },
);
