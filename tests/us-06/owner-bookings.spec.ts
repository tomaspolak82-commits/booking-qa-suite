// US-06 AK6: bookings written by the owner do not count to the limit per phone, not even after she edits them.
// Test cases: docs/test-cases/US-06-limit-na-telefon.md (TC-06-13, TC-06-14, TC-06-18).
import { otherNumberThan, phoneLimitAlertText } from '../../data/phone-limit';
import { BookingAttempt } from '../../pages/booking-attempt';
import { OwnerBookings } from '../../pages/owner-bookings';
import { expect, test } from '../../support/phone-limit-fixtures';
import { uniquePhone } from '../../support/phones';
import { expectRefusedByLimit, expectSavedAnswer, insertBooking, occupyPhone, prepareLimitDay, rowById, rowsByNames, rowsByPhone, trackedName } from '../../support/phone-limit';
import { uniqueName } from '../../support/services';

// TC-06-13
// US-06/AK6: Když jsou na telefon rezervace zapsané majitelkou, pak se do limitu nepočítají, ani když je majitelka později upraví. (zdroj: R-06/AK5)
// Tady rezervace majitelky zapsané přímo do databáze: klient přes web rezervuje dvakrát, třetí limit zastaví.
test(
  'two bookings written by the owner on a phone do not count: the client books twice and is stopped at the third',
  { tag: ['@US-06', '@US-06/AK6', '@R-06/AK5', '@TC-06-13'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    // Arrange: two future confirmed bookings of the owner (source owner) on phone P
    const { service, dayD, ownerPhone } = await prepareLimitDay({ db, serverClock, testServices, testSettings, testContact });
    const phone = uniquePhone();
    const control = otherNumberThan(phone);
    const ownerRows = await occupyPhone(db, testBookings, {
      service,
      isoDay: dayD.iso,
      phone,
      slots: [
        { from: '09:00', to: '10:00', status: 'confirmed', source: 'owner' },
        { from: '10:00', to: '11:00', status: 'confirmed', source: 'owner' },
      ],
    });
    const names = [trackedName(testBookings), trackedName(testBookings), trackedName(testBookings), trackedName(testBookings)];
    const client = new BookingAttempt(page);
    const offer = { place: 'U nás', serviceName: service.name, isoDay: dayD.iso } as const;

    // Step 1: the phone has two bookings of the owner
    const before = await rowsByPhone(db, phone);
    expect(before.map((row) => row.source)).toEqual(['owner', 'owner']);

    // Steps 2 and 3: the client books twice through the web
    const first = await client.send({ ...offer, name: names[0], phone });
    expectSavedAnswer(first.answer, { service: service.name, name: names[0], phone }, 'the first booking of the client');
    const second = await client.send({ ...offer, name: names[1], phone });
    expectSavedAnswer(second.answer, { service: service.name, name: names[1], phone }, 'the second booking of the client');

    // Steps 4 and 5: the third one is stopped by the limit, so only the two web bookings counted
    const third = await client.send({ ...offer, name: names[2], phone });
    expect(third.status).toBe(200);
    expectRefusedByLimit(third.answer, 'the third booking of the client');
    await expect(client.booking.errorAlert).toHaveText(phoneLimitAlertText(ownerPhone));
    const onPhone = await rowsByPhone(db, phone);
    expect(onPhone.filter((row) => row.source === 'owner').map((row) => row.id).sort()).toEqual([...ownerRows].sort());
    const web = onPhone.filter((row) => row.source === 'web');
    expect(web.map((row) => row.customerName).sort()).toEqual([names[0], names[1]].sort());
    expect(web.map((row) => row.status)).toEqual(['pending', 'pending']);
    expect(await rowsByNames(db, [names[2]])).toEqual([]);

    // Steps 6 and 7: the time T3 was free, another phone gets it
    const fourth = await client.send({ ...offer, time: third.time, name: names[3], phone: control });
    expectSavedAnswer(fourth.answer, { service: service.name, name: names[3], phone: control }, 'the control booking');
    const rows = await rowsByNames(db, [names[3]]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ customerPhone: control, status: 'pending', startsOnDay: dayD.iso, startsAtTime: third.time });
  },
);

// TC-06-14
// US-06/AK6: Když jsou na telefon rezervace zapsané majitelkou, pak se do limitu nepočítají, ani když je majitelka později upraví. (zdroj: R-06/AK5)
// Tady po úpravě majitelkou: u jedné změní poznámku, u druhé telefon na P.
test(
  'bookings of the owner still do not count after she edits them: one note changed, one phone changed to P',
  { tag: ['@US-06', '@US-06/AK6', '@R-06/AK5', '@TC-06-14'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testBookings, testSettings, testContact, ownerWritten }) => {
    // Arrange: R1 with phone P (9:00-10:00) and R2 with phone Q (10:00-11:00), both confirmed bookings of the owner
    const { service, dayD, ownerPhone } = await prepareLimitDay({ db, serverClock, testServices, testSettings, testContact });
    const phone = uniquePhone();
    const control = otherNumberThan(phone);
    // The editing may create or change a card of the card file for these phones; the fixture removes them afterwards
    const nameR1 = uniqueName('QA Cizi');
    const nameR2 = uniqueName('QA Cizi');
    ownerWritten.track(nameR1, phone);
    ownerWritten.track(nameR2, control);
    const idR1 = await insertBooking(db, testBookings, {
      service,
      isoDay: dayD.iso,
      from: '09:00',
      to: '10:00',
      status: 'confirmed',
      source: 'owner',
      customerName: nameR1,
      customerPhone: phone,
    });
    const idR2 = await insertBooking(db, testBookings, {
      service,
      isoDay: dayD.iso,
      from: '10:00',
      to: '11:00',
      status: 'confirmed',
      source: 'owner',
      customerName: nameR2,
      customerPhone: control,
    });
    const newNote = uniqueName('QA poznamka');
    const names = [trackedName(testBookings), trackedName(testBookings), trackedName(testBookings), trackedName(testBookings)];
    const owner = new OwnerBookings(page);

    // Step 1: the owner edits R1: the note
    testOwner.track(await owner.logIn(ownerPassword));
    await owner.openDetail(idR1);
    await owner.changeNote(newNote);
    const answerR1 = await owner.saveChanges();
    expect((await answerR1.state())?.status).toBe('saved');

    // Step 2: the owner edits R2: the phone from Q to P
    await owner.openDetail(idR2);
    await owner.changePhone(phone);
    const answerR2 = await owner.saveChanges();
    expect((await answerR2.state())?.status).toBe('saved');

    // Step 3: both rows are changed and still written by the owner
    const rowR1 = await rowById(db, idR1);
    const rowR2 = await rowById(db, idR2);
    expect(rowR1).toMatchObject({ note: newNote, source: 'owner', customerPhone: phone, status: 'confirmed' });
    expect(rowR2).toMatchObject({ customerPhone: phone, source: 'owner', status: 'confirmed' });

    // Steps 4 to 6: the client books twice through the web, the third is stopped by the limit
    const client = new BookingAttempt(page);
    const offer = { place: 'U nás', serviceName: service.name, isoDay: dayD.iso } as const;
    const first = await client.send({ ...offer, name: names[0], phone });
    expectSavedAnswer(first.answer, { service: service.name, name: names[0], phone }, 'the first booking of the client');
    const second = await client.send({ ...offer, name: names[1], phone });
    expectSavedAnswer(second.answer, { service: service.name, name: names[1], phone }, 'the second booking of the client');
    const third = await client.send({ ...offer, name: names[2], phone });
    expect(third.status).toBe(200);
    expectRefusedByLimit(third.answer, 'the third booking of the client');
    await expect(client.booking.errorAlert).toHaveText(phoneLimitAlertText(ownerPhone));

    // Step 7: two rows of the owner (R1, R2), two of the web and nothing for the third
    const onPhone = await rowsByPhone(db, phone);
    expect(onPhone.filter((row) => row.source === 'owner').map((row) => row.id).sort()).toEqual([idR1, idR2].sort());
    expect(onPhone.filter((row) => row.source === 'web').map((row) => row.customerName).sort()).toEqual([names[0], names[1]].sort());
    expect(await rowsByNames(db, [names[2]])).toEqual([]);

    // Steps 8 and 9: the time T3 was free, another phone gets it
    const fourth = await client.send({ ...offer, time: third.time, name: names[3], phone: control });
    expectSavedAnswer(fourth.answer, { service: service.name, name: names[3], phone: control }, 'the control booking');
    const rows = await rowsByNames(db, [names[3]]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ customerPhone: control, status: 'pending', startsOnDay: dayD.iso, startsAtTime: third.time });
  },
);

// TC-06-18
// US-06/AK6: Když jsou na telefon rezervace zapsané majitelkou, pak se do limitu nepočítají, ani když je majitelka později upraví. (zdroj: R-06/AK5)
// Tady skutečný ruční zápis majitelky (formulář „Zapsat rezervaci“): ověřuje, že nastaví source = 'owner'.
test(
  'bookings written by the owner through her form have source owner and do not count to the limit',
  { tag: ['@US-06', '@US-06/AK6', '@R-06/AK5', '@TC-06-18'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testBookings, testSettings, testContact, ownerWritten }) => {
    // Arrange: no booking on phone P; the owner is logged in
    const { service, dayD, ownerPhone } = await prepareLimitDay({ db, serverClock, testServices, testSettings, testContact });
    const phone = uniquePhone();
    const control = otherNumberThan(phone);
    const names = [trackedName(testBookings), trackedName(testBookings), trackedName(testBookings), trackedName(testBookings), trackedName(testBookings), trackedName(testBookings)];
    ownerWritten.track(names[0], phone);
    ownerWritten.track(names[1], phone);
    const owner = new OwnerBookings(page);
    testOwner.track(await owner.logIn(ownerPassword));

    // Step 1: the owner writes the first booking (studio, day D, 9:00)
    await owner.openManualForm();
    await owner.fillManualForm({ serviceName: service.name, place: 'u nás', isoDay: dayD.iso, time: '09:00', name: names[0], phone });
    const answerFirst = await owner.submitManualForm();
    const idFirst = await owner.waitForSavedBooking();
    expect(answerFirst.status).toBe(200);
    expect(answerFirst.redirectTarget()).toBe(`/sprava/rezervace/${idFirst}`);

    // Step 2: the second one (10:00). The card file already holds a client with this phone (M-6/AK6), so the form asks for the
    // client first; the owner chooses "Nový klient" (the card file is not under test here) and sends again.
    await owner.openManualForm();
    await owner.fillManualForm({ serviceName: service.name, place: 'u nás', isoDay: dayD.iso, time: '10:00', name: names[1], phone });
    const answerAsk = await owner.submitManualForm();
    await expect(owner.clientChoiceAlert).toBeVisible();
    // The first answer saves nothing: no redirect, the state asks the owner to confirm the choice of the client
    expect(answerAsk.redirectTarget()).toBeUndefined();
    expect((await answerAsk.state())?.status).toBe('confirm');
    await owner.chooseNewClient();
    const answerSecond = await owner.submitManualForm();
    const idSecond = await owner.waitForSavedBooking();
    expect(answerSecond.status).toBe(200);
    expect(answerSecond.redirectTarget()).toBe(`/sprava/rezervace/${idSecond}`);

    // Step 3: exactly two rows on the phone, both written by the owner and confirmed
    const written = await rowsByPhone(db, phone);
    expect(written.map((row) => row.id)).toEqual([idFirst, idSecond]);
    expect(written.map((row) => row.source)).toEqual(['owner', 'owner']);
    expect(written.map((row) => row.status)).toEqual(['confirmed', 'confirmed']);
    expect(written.map((row) => row.customerName)).toEqual([names[0], names[1]]);

    // Steps 4 to 6: the client books twice through the web, the third is stopped by the limit
    const client = new BookingAttempt(page);
    const offer = { place: 'U nás', serviceName: service.name, isoDay: dayD.iso } as const;
    const firstWeb = await client.send({ ...offer, name: names[2], phone });
    expectSavedAnswer(firstWeb.answer, { service: service.name, name: names[2], phone }, 'the first booking of the client');
    const secondWeb = await client.send({ ...offer, name: names[3], phone });
    expectSavedAnswer(secondWeb.answer, { service: service.name, name: names[3], phone }, 'the second booking of the client');
    const refused = await client.send({ ...offer, name: names[4], phone });
    expect(refused.status).toBe(200);
    expectRefusedByLimit(refused.answer, 'the third booking of the client');
    await expect(client.booking.errorAlert).toHaveText(phoneLimitAlertText(ownerPhone));

    // Step 7: two rows of the owner, two of the web and nothing for the third
    const onPhone = await rowsByPhone(db, phone);
    expect(onPhone.filter((row) => row.source === 'owner').map((row) => row.id).sort()).toEqual([idFirst, idSecond].sort());
    expect(onPhone.filter((row) => row.source === 'web').map((row) => row.customerName).sort()).toEqual([names[2], names[3]].sort());
    expect(await rowsByNames(db, [names[4]])).toEqual([]);

    // Steps 8 and 9: the time of the third was free, another phone gets it
    const control4 = await client.send({ ...offer, time: refused.time, name: names[5], phone: control });
    expectSavedAnswer(control4.answer, { service: service.name, name: names[5], phone: control }, 'the control booking');
    const rows = await rowsByNames(db, [names[5]]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ customerPhone: control, status: 'pending', startsOnDay: dayD.iso, startsAtTime: refused.time });
  },
);
