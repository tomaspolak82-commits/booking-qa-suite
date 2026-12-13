// US-12 AK18 to AK20: the owner edits an existing booking and breaks a rule that she may break (a closed day, the working hours, the pause
// between two massages); nothing is saved at first, the form warns, and "Přesto uložit" saves. A move that ends exactly at closing time or leaves
// exactly the set pause is saved at once; a longer service or a new place alone starts the same check.
// Test cases: docs/test-cases/US-12-uprava-existujici-rezervace.md (TC-12-25, TC-12-26, TC-12-27).
// The page is read only after the answer of the sending (the form keeps the message of the last sending until a new answer comes).
import { PLACE, VIOLATION } from '../../data/us12';
import { ADDRESS, AUDIT_UPDATED, STATE, TIME, VIOLATION_TEXT } from '../../data/us12-edit';
import { Us12EditForm } from '../../pages/us12-edit-form';
import { openDayAfter, pragueInstant } from '../../support/dates';
import { addBooking, closeSaturday, firstSaturdayFromDayAfterTomorrow, MINUTE_MS, prepareDays } from '../../support/us12-edit-start';
import { expect, test } from '../../support/us12-edit-fixtures';
import { createService, SERVICE_B, startOwnerDay } from '../../support/us12-start';

// TC-12-25
// US-12/AK18: Když majitelka při úpravě přesune rezervaci na zavřený den (např. sobotu), pak aplikace upozorní na porušené pravidlo (zavřený den) a uloží úpravu až po potvrzení. (zdroj: R-07/AK1)
test(
  'moving an existing booking to a closed Saturday warns about the closed day only and saves after "Přesto uložit"',
  { tag: ['@US-12', '@US-12/AK18', '@R-07/AK1', '@TC-12-25'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: day S is the first Saturday from the day after tomorrow and the test closes it; R is on day D from 10:00 to 11:00
    const { day, service } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const saturday = firstSaturdayFromDayAfterTomorrow();
    await closeSaturday({ db, rules }, saturday);
    const booking = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: TIME.ten, to: TIME.eleven });
    const before = await us12.booking(booking.id);
    const form = new Us12EditForm(page);

    // Act: step 1, day S and the same time
    await form.open(booking.id);
    await form.fillDay(saturday.iso);
    const first = await form.save();

    // Assert: a warning about the closed day (and nothing else), nothing saved, no audit record
    expect(first.status).toBe(200);
    expect(first.state?.status).toBe(STATE.confirm);
    expect(first.state?.violations).toEqual([VIOLATION.dayClosed]);
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.DAY_CLOSED]);
    expect(await us12.booking(booking.id)).toEqual(before);
    expect(await us12.auditOf(booking.id)).toEqual([]);

    // Act: step 2
    const second = await form.saveAnyway();

    // Assert: R is on day S from 10:00 to 11:00, version 2, one audit record
    expect(second.state?.status).toBe(STATE.saved);
    const row = await us12.booking(booking.id);
    expect(row.version).toBe(2);
    expect(row.startsAtMs).toBe(pragueInstant(saturday.iso, TIME.ten).getTime());
    expect(row.endsAtMs).toBe(pragueInstant(saturday.iso, TIME.eleven).getTime());
    expect(await us12.auditOf(booking.id)).toHaveLength(1);
  },
);

// TC-12-26
// US-12/AK19: Když majitelka při úpravě přesune rezervaci zčásti mimo pracovní dobu (60minutová služba od 16:30 při pracovní době do 17:00), pak aplikace upozorní na porušené pravidlo (pracovní doba) a uloží úpravu až po potvrzení. (zdroj: R-07/AK1)
test(
  'moving an existing booking to 16:30 warns about the working hours, 16:00 is saved at once, a longer service starts the check too',
  { tag: ['@US-12', '@US-12/AK19', '@R-07/AK1', '@TC-12-26'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: days D, D2 and D3 are open from 9:00 to 17:00 (grid 30 minutes); service A takes 60 minutes, service B 90 minutes
    const { day, service } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const day2 = openDayAfter(day);
    const day3 = openDayAfter(day2);
    await prepareDays({ db, rules }, [day2, day3]);
    const serviceB = await createService({ testServices }, 'QA Uprava sluzba B', SERVICE_B);
    const first = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: TIME.ten, to: TIME.eleven });
    const second = await addBooking({ testBookings, us12 }, { service, isoDay: day2.iso, from: TIME.ten, to: TIME.eleven });
    const third = await addBooking({ testBookings, us12 }, { service, isoDay: day3.iso, from: '16:00', to: '17:00' });
    const form = new Us12EditForm(page);
    const beforeFirst = await us12.booking(first.id);

    // Act: step 1, R to 16:30 (60 minutes would end at 17:30)
    await form.open(first.id);
    await form.fillTime('16:30');
    const warned = await form.save();

    // Assert: a warning about the working hours (and nothing else), nothing saved
    expect(warned.status).toBe(200);
    expect(warned.state?.status).toBe(STATE.confirm);
    expect(warned.state?.violations).toEqual([VIOLATION.outsideHours]);
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.OUTSIDE_HOURS]);
    expect(await us12.booking(first.id)).toEqual(beforeFirst);
    expect(await us12.auditOf(first.id)).toEqual([]);

    // Act: step 2
    const confirmed = await form.saveAnyway();

    // Assert: R is from 16:30 to 17:30, version 2, one audit record
    expect(confirmed.state?.status).toBe(STATE.saved);
    const rowFirst = await us12.booking(first.id);
    expect(rowFirst.version).toBe(2);
    expect(rowFirst.startsAtMs).toBe(pragueInstant(day.iso, '16:30').getTime());
    expect(rowFirst.endsAtMs).toBe(pragueInstant(day.iso, '16:30').getTime() + 60 * MINUTE_MS);
    expect(await us12.auditOf(first.id)).toHaveLength(1);

    // Act: step 3, R2 to 16:00 (ends exactly at closing time)
    await form.open(second.id);
    await form.fillTime('16:00');
    const saved = await form.save();

    // Assert: saved at once without a warning; R2 is from 16:00 to 17:00, version 2, one audit record
    expect(saved.state?.status).toBe(STATE.saved);
    await expect(form.warning).toHaveCount(0);
    const rowSecond = await us12.booking(second.id);
    expect(rowSecond.version).toBe(2);
    expect(rowSecond.startsAtMs).toBe(pragueInstant(day2.iso, '16:00').getTime());
    expect(rowSecond.endsAtMs).toBe(pragueInstant(day2.iso, '17:00').getTime());
    expect(await us12.auditOf(second.id)).toHaveLength(1);

    // Act: step 4, R3 only changes the service to B (it would end at 17:30)
    const beforeThird = await us12.booking(third.id);
    await form.open(third.id);
    await expect(form.serviceOption(serviceB.name)).toHaveCount(1);
    await form.selectService(serviceB.id);
    const longer = await form.save();

    // Assert: a warning about the working hours, nothing saved (service A, 60 minutes, end 17:00, version 1, no audit record)
    expect(longer.state?.status).toBe(STATE.confirm);
    expect(longer.state?.violations).toEqual([VIOLATION.outsideHours]);
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.OUTSIDE_HOURS]);
    expect(await us12.booking(third.id)).toEqual(beforeThird);
    expect(beforeThird).toMatchObject({ serviceId: service.id, durationMinutes: 60, version: 1 });
    expect(beforeThird.endsAtMs).toBe(pragueInstant(day3.iso, '17:00').getTime());
    expect(await us12.auditOf(third.id)).toEqual([]);

    // Act: step 5
    const longerSaved = await form.saveAnyway();

    // Assert: R3 has service B, 90 minutes, ends at 17:30, version 2, one audit record with the change of the service
    expect(longerSaved.state?.status).toBe(STATE.saved);
    const rowThird = await us12.booking(third.id);
    expect(rowThird).toMatchObject({ serviceId: serviceB.id, serviceName: serviceB.name, durationMinutes: 90, priceCzk: 1200, version: 2 });
    expect(rowThird.endsAtMs).toBe(pragueInstant(day3.iso, '17:30').getTime());
    const audit = await us12.auditOf(third.id);
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({ ...AUDIT_UPDATED, entityId: third.id });
    expect(audit[0].before).toEqual({ serviceId: service.id, serviceName: service.name, serviceDurationMinutes: '60', servicePriceCzk: '800' });
    expect(audit[0].after).toEqual({ serviceId: serviceB.id, serviceName: serviceB.name, serviceDurationMinutes: '90', servicePriceCzk: '1200' });
  },
);

// TC-12-27
// US-12/AK20: Když majitelka při úpravě zkrátí pauzu mezi rezervacemi pod nastavenou hodnotu (masáž u klienta 10:00–11:00 a upravená u klienta od 11:15 při pauze na přesun 30 minut), pak aplikace upozorní na porušené pravidlo (pauza) a uloží úpravu až po potvrzení. (zdroj: R-07/AK1)
test(
  'moving an existing booking to 11:15 after a massage at the client warns about the pause, 11:30 is saved at once, a new place starts the check too',
  { tag: ['@US-12', '@US-12/AK20', '@R-07/AK1', '@TC-12-27'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: the grid is 15 minutes (so 11:15 lies on it and only the pause is broken), the pause of the travel is 30 minutes, at home 0
    const { day, service } = await startOwnerDay(
      { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 },
      { rules: { slotIntervalMinutes: 15, travelPauseMinutes: 30, homePauseMinutes: 0 } },
    );
    const day2 = openDayAfter(day);
    const day3 = openDayAfter(day2);
    await prepareDays({ db, rules }, [day2, day3]);
    // Day D: P confirmed at the client 10:00 to 11:00 and R at the client 14:00 to 15:00; day D2 the same (P2, R2)
    await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: TIME.ten, to: TIME.eleven, status: 'confirmed', location: 'client_home' });
    const first = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: '14:00', to: '15:00', location: 'client_home' });
    await addBooking({ testBookings, us12 }, { service, isoDay: day2.iso, from: TIME.ten, to: TIME.eleven, status: 'confirmed', location: 'client_home' });
    const second = await addBooking({ testBookings, us12 }, { service, isoDay: day2.iso, from: '14:00', to: '15:00', location: 'client_home' });
    // Day D3: R3 at the studio 10:00 to 11:00 and Y confirmed at the studio 11:00 to 12:00
    const third = await addBooking({ testBookings, us12 }, { service, isoDay: day3.iso, from: TIME.ten, to: TIME.eleven });
    await addBooking({ testBookings, us12 }, { service, isoDay: day3.iso, from: TIME.eleven, to: '12:00', status: 'confirmed' });
    const form = new Us12EditForm(page);
    const beforeFirst = await us12.booking(first.id);

    // Act: step 1, R to 11:15 (15 minutes after P)
    await form.open(first.id);
    await form.fillTime('11:15');
    const warned = await form.save();

    // Assert: a warning about the pause (and nothing else), nothing saved
    expect(warned.status).toBe(200);
    expect(warned.state?.status).toBe(STATE.confirm);
    expect(warned.state?.violations).toEqual([VIOLATION.pause]);
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.PAUSE]);
    expect(await us12.booking(first.id)).toEqual(beforeFirst);
    expect(await us12.auditOf(first.id)).toEqual([]);

    // Act: step 2
    const confirmed = await form.saveAnyway();

    // Assert: R is from 11:15 to 12:15, version 2, one audit record
    expect(confirmed.state?.status).toBe(STATE.saved);
    const rowFirst = await us12.booking(first.id);
    expect(rowFirst.version).toBe(2);
    expect(rowFirst.startsAtMs).toBe(pragueInstant(day.iso, '11:15').getTime());
    expect(rowFirst.endsAtMs).toBe(pragueInstant(day.iso, '12:15').getTime());
    expect(await us12.auditOf(first.id)).toHaveLength(1);

    // Act: step 3, R2 to 11:30 (exactly 30 minutes after P2)
    await form.open(second.id);
    await form.fillTime('11:30');
    const saved = await form.save();

    // Assert: saved at once without a warning; R2 is from 11:30 to 12:30, version 2, one audit record
    expect(saved.state?.status).toBe(STATE.saved);
    await expect(form.warning).toHaveCount(0);
    const rowSecond = await us12.booking(second.id);
    expect(rowSecond.version).toBe(2);
    expect(rowSecond.startsAtMs).toBe(pragueInstant(day2.iso, '11:30').getTime());
    expect(rowSecond.endsAtMs).toBe(pragueInstant(day2.iso, '12:30').getTime());
    expect(await us12.auditOf(second.id)).toHaveLength(1);

    // Act: step 4, R3 only changes the place to the client's home with an address (right after Y at the studio)
    const beforeThird = await us12.booking(third.id);
    await form.open(third.id);
    await form.choosePlace('u klienta');
    await form.fillAddress(ADDRESS.edited);
    const place = await form.save();

    // Assert: a warning about the pause only, nothing saved (at the studio, no address, version 1, no audit record)
    expect(place.state?.status).toBe(STATE.confirm);
    expect(place.state?.violations).toEqual([VIOLATION.pause]);
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.PAUSE]);
    expect(await us12.booking(third.id)).toEqual(beforeThird);
    expect(beforeThird).toMatchObject({ location: PLACE.studio, customerAddress: null, version: 1 });
    expect(await us12.auditOf(third.id)).toEqual([]);

    // Act: step 5
    const placeSaved = await form.saveAnyway();

    // Assert: R3 is at the client's home with the address, the time is the same, version 2, one audit record with the change of the place
    expect(placeSaved.state?.status).toBe(STATE.saved);
    const rowThird = await us12.booking(third.id);
    expect(rowThird).toMatchObject({ location: PLACE.clientHome, customerAddress: ADDRESS.edited, version: 2 });
    expect(rowThird.startsAtMs).toBe(beforeThird.startsAtMs);
    expect(rowThird.endsAtMs).toBe(beforeThird.endsAtMs);
    const audit = await us12.auditOf(third.id);
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({ ...AUDIT_UPDATED, entityId: third.id });
    expect(audit[0].before).toEqual({ location: PLACE.studio });
    expect(audit[0].after).toEqual({ location: PLACE.clientHome, changedPersonal: 'customerAddress' });
  },
);
