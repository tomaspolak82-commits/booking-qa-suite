// US-06 AK1: with the limit 2 and two future bookings (pending or confirmed) on one phone, a third booking for a free time is
// refused; the same time passes with another phone, so it was the limit that refused it.
// Test cases: docs/test-cases/US-06-limit-na-telefon.md (TC-06-01, TC-06-02, TC-06-19, TC-06-03, TC-06-17).
import { CLIENT_HOME_PLACE, VALID_ADDRESS } from '../../data/booking-data';
import { otherNumberThan, phoneLimitAlertText } from '../../data/phone-limit';
import { BookingAttempt } from '../../pages/booking-attempt';
import { expect, test } from '../../support/fixtures';
import { uniquePhone } from '../../support/phones';
import {
  expectRefusedByLimit,
  expectSavedAnswer,
  insertBooking,
  occupyPhone,
  prepareLimitDay,
  rowsByNames,
  rowsByPhone,
  trackedName,
} from '../../support/phone-limit';
import { uniqueName } from '../../support/services';

// TC-06-01
// US-06/AK1: Když je limit 2 a na stejný telefon už jsou dvě budoucí rezervace (čekající nebo potvrzené), pak třetí budoucí rezervace na volný čas neprojde. (zdroj: R-06, R-06/AK1)
test(
  'a third booking on a phone with two pending future bookings is refused, and the same time passes with another phone',
  { tag: ['@US-06', '@US-06/AK1', '@R-06/AK1', '@TC-06-01'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    // Arrange: limit 2, day D, two future pending bookings on phone P (own data only)
    const { service, dayD, ownerPhone } = await prepareLimitDay({ db, serverClock, testServices, testSettings, testContact });
    const phone = uniquePhone();
    const control = otherNumberThan(phone);
    const prepared = await occupyPhone(db, testBookings, {
      service,
      isoDay: dayD.iso,
      phone,
      slots: [
        { from: '09:00', to: '10:00', status: 'pending' },
        { from: '10:00', to: '11:00', status: 'pending' },
      ],
    });
    const before = await rowsByPhone(db, phone);
    expect(before.map((row) => row.status)).toEqual(['pending', 'pending']);

    // Act: the third booking from the form, at the first offered time T
    const client = new BookingAttempt(page);
    const refusedName = trackedName(testBookings);
    const refused = await client.send({ place: 'U nás', serviceName: service.name, isoDay: dayD.iso, name: refusedName, phone });

    // Assert: refused by the limit, nothing stored for the client, the two bookings of the preparation unchanged
    expect(refused.status).toBe(200);
    expectRefusedByLimit(refused.answer, 'the third booking');
    await expect(client.booking.errorAlert).toHaveText(phoneLimitAlertText(ownerPhone));
    await expect(client.booking.confirmation).toBeHidden();
    expect(await rowsByNames(db, [refusedName])).toEqual([]);
    const after = await rowsByPhone(db, phone);
    expect(after.map((row) => row.id).sort()).toEqual([...prepared].sort());
    expect(after.map((row) => row.status)).toEqual(['pending', 'pending']);

    // The time T was free: the same time with another phone is saved (the refusal came from the limit)
    const controlName = trackedName(testBookings);
    const saved = await client.send({ place: 'U nás', serviceName: service.name, isoDay: dayD.iso, time: refused.time, name: controlName, phone: control });
    expectSavedAnswer(saved.answer, { service: service.name, name: controlName, phone: control }, 'the control booking');
    await expect(client.booking.confirmation).toBeVisible();
    const rows = await rowsByNames(db, [controlName]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ customerPhone: control, status: 'pending', startsOnDay: dayD.iso, startsAtTime: refused.time });
  },
);

// TC-06-02
// US-06/AK1: Když je limit 2 a na stejný telefon už jsou dvě budoucí rezervace (čekající nebo potvrzené), pak třetí budoucí rezervace na volný čas neprojde. (zdroj: R-06, R-06/AK1)
// Tady čekající a potvrzená rezervace: počítají se oba stavy.
test(
  'a third booking on a phone with a pending and a confirmed future booking is refused, and the same time passes with another phone',
  { tag: ['@US-06', '@US-06/AK1', '@R-06/AK1', '@TC-06-02', '@core'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const { service, dayD, ownerPhone } = await prepareLimitDay({ db, serverClock, testServices, testSettings, testContact });
    const phone = uniquePhone();
    const control = otherNumberThan(phone);
    const prepared = await occupyPhone(db, testBookings, {
      service,
      isoDay: dayD.iso,
      phone,
      slots: [
        { from: '09:00', to: '10:00', status: 'pending' },
        { from: '10:00', to: '11:00', status: 'confirmed' },
      ],
    });
    const before = await rowsByPhone(db, phone);
    expect(before.map((row) => row.status)).toEqual(['pending', 'confirmed']);

    const client = new BookingAttempt(page);
    const refusedName = trackedName(testBookings);
    const refused = await client.send({ place: 'U nás', serviceName: service.name, isoDay: dayD.iso, name: refusedName, phone });

    expect(refused.status).toBe(200);
    expectRefusedByLimit(refused.answer, 'the third booking');
    await expect(client.booking.errorAlert).toHaveText(phoneLimitAlertText(ownerPhone));
    await expect(client.booking.confirmation).toBeHidden();
    expect(await rowsByNames(db, [refusedName])).toEqual([]);
    const after = await rowsByPhone(db, phone);
    expect(after.map((row) => row.id).sort()).toEqual([...prepared].sort());
    expect(after.map((row) => row.status)).toEqual(['pending', 'confirmed']);

    const controlName = trackedName(testBookings);
    const saved = await client.send({ place: 'U nás', serviceName: service.name, isoDay: dayD.iso, time: refused.time, name: controlName, phone: control });
    expectSavedAnswer(saved.answer, { service: service.name, name: controlName, phone: control }, 'the control booking');
    const rows = await rowsByNames(db, [controlName]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ customerPhone: control, status: 'pending', startsOnDay: dayD.iso, startsAtTime: refused.time });
  },
);

// TC-06-19
// US-06/AK1: Když je limit 2 a na stejný telefon už jsou dvě budoucí rezervace (čekající nebo potvrzené), pak třetí budoucí rezervace na volný čas neprojde. (zdroj: R-06, R-06/AK1)
// Tady dvě potvrzené rezervace: chybu, která by započítala nejvýš jednu potvrzenou, zachytí jen tento případ.
test(
  'a third booking on a phone with two confirmed future bookings is refused, and the same time passes with another phone',
  { tag: ['@US-06', '@US-06/AK1', '@R-06/AK1', '@TC-06-19'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const { service, dayD, ownerPhone } = await prepareLimitDay({ db, serverClock, testServices, testSettings, testContact });
    const phone = uniquePhone();
    const control = otherNumberThan(phone);
    const prepared = await occupyPhone(db, testBookings, {
      service,
      isoDay: dayD.iso,
      phone,
      slots: [
        { from: '09:00', to: '10:00', status: 'confirmed' },
        { from: '10:00', to: '11:00', status: 'confirmed' },
      ],
    });
    const before = await rowsByPhone(db, phone);
    expect(before.map((row) => row.status)).toEqual(['confirmed', 'confirmed']);

    const client = new BookingAttempt(page);
    const refusedName = trackedName(testBookings);
    const refused = await client.send({ place: 'U nás', serviceName: service.name, isoDay: dayD.iso, name: refusedName, phone });

    expect(refused.status).toBe(200);
    expectRefusedByLimit(refused.answer, 'the third booking');
    await expect(client.booking.errorAlert).toHaveText(phoneLimitAlertText(ownerPhone));
    await expect(client.booking.confirmation).toBeHidden();
    expect(await rowsByNames(db, [refusedName])).toEqual([]);
    const after = await rowsByPhone(db, phone);
    expect(after.map((row) => row.id).sort()).toEqual([...prepared].sort());
    expect(after.map((row) => row.status)).toEqual(['confirmed', 'confirmed']);

    const controlName = trackedName(testBookings);
    const saved = await client.send({ place: 'U nás', serviceName: service.name, isoDay: dayD.iso, time: refused.time, name: controlName, phone: control });
    expectSavedAnswer(saved.answer, { service: service.name, name: controlName, phone: control }, 'the control booking');
    const rows = await rowsByNames(db, [controlName]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ customerPhone: control, status: 'pending', startsOnDay: dayD.iso, startsAtTime: refused.time });
  },
);

// TC-06-03
// US-06/AK1: Když je limit 2 a na stejný telefon už jsou dvě budoucí rezervace (čekající nebo potvrzené), pak třetí budoucí rezervace na volný čas neprojde. (zdroj: R-06, R-06/AK1)
// Tady hranice mezi druhou a třetí: obě první vzniknou odesláním formuláře.
test(
  'two bookings sent through the form are saved on one phone and the third is refused',
  { tag: ['@US-06', '@US-06/AK1', '@R-06/AK1', '@TC-06-03'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const { service, dayD, ownerPhone } = await prepareLimitDay({ db, serverClock, testServices, testSettings, testContact });
    const phone = uniquePhone();
    const control = otherNumberThan(phone);
    const names = [trackedName(testBookings), trackedName(testBookings), trackedName(testBookings), trackedName(testBookings)];
    const client = new BookingAttempt(page);
    const offer = { place: 'U nás', serviceName: service.name, isoDay: dayD.iso } as const;

    // Steps 1 and 2: the first booking is saved
    const first = await client.send({ ...offer, name: names[0], phone });
    expectSavedAnswer(first.answer, { service: service.name, name: names[0], phone }, 'the first booking');
    const afterFirst = await rowsByPhone(db, phone);
    expect(afterFirst).toHaveLength(1);

    // Steps 3 and 4: the second booking is saved, at another time
    const second = await client.send({ ...offer, name: names[1], phone });
    expectSavedAnswer(second.answer, { service: service.name, name: names[1], phone }, 'the second booking');
    const afterSecond = await rowsByPhone(db, phone);
    expect(afterSecond).toHaveLength(2);
    expect(afterSecond.map((row) => row.status)).toEqual(['pending', 'pending']);
    expect(afterSecond.map((row) => row.customerName).sort()).toEqual([names[0], names[1]].sort());
    expect(new Set(afterSecond.map((row) => row.startsAtTime)).size).toBe(2);

    // Steps 5 and 6: the third booking is refused, nothing is stored for it, the two stay
    const third = await client.send({ ...offer, name: names[2], phone });
    expect(third.status).toBe(200);
    expectRefusedByLimit(third.answer, 'the third booking');
    await expect(client.booking.errorAlert).toHaveText(phoneLimitAlertText(ownerPhone));
    await expect(client.booking.confirmation).toBeHidden();
    expect(await rowsByPhone(db, phone)).toHaveLength(2);
    expect(await rowsByNames(db, [names[2]])).toEqual([]);

    // Steps 7 and 8: the time of the third (T3) was free, another phone gets it
    const fourth = await client.send({ ...offer, time: third.time, name: names[3], phone: control });
    expectSavedAnswer(fourth.answer, { service: service.name, name: names[3], phone: control }, 'the control booking');
    const rows = await rowsByNames(db, [names[3]]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ customerPhone: control, status: 'pending', startsOnDay: dayD.iso, startsAtTime: third.time });
  },
);

// TC-06-17
// US-06/AK1: Když je limit 2 a na stejný telefon už jsou dvě budoucí rezervace (čekající nebo potvrzené), pak třetí budoucí rezervace na volný čas neprojde. (zdroj: R-06, R-06/AK1)
// Tady limit platí společně pro obě místa: jedna rezervace u nás a jedna u klienta doma, nová se zkouší na obou místech.
test(
  'the limit counts one phone across both places: a booking at the studio and one at the client home use up the two',
  { tag: ['@US-06', '@US-06/AK1', '@R-06/AK1', '@TC-06-17'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const { service, dayD, dayE, ownerPhone } = await prepareLimitDay({ db, serverClock, testServices, testSettings, testContact }, { secondDay: true });
    const phone = uniquePhone();
    const control = otherNumberThan(phone);
    // One at the studio on day D, one at the client home on day E (each place is tried on its own day, so the control booking of
    // the first place does not take the time or the pause of the second)
    const studioId = await insertBooking(db, testBookings, {
      service,
      isoDay: dayD.iso,
      from: '09:00',
      to: '10:00',
      status: 'pending',
      location: 'studio',
      customerName: uniqueName('QA Cizi'),
      customerPhone: phone,
    });
    const homeId = await insertBooking(db, testBookings, {
      service,
      isoDay: dayE.iso,
      from: '11:00',
      to: '12:00',
      status: 'pending',
      location: 'client_home',
      address: VALID_ADDRESS,
      customerName: uniqueName('QA Cizi'),
      customerPhone: phone,
    });
    const names = [trackedName(testBookings), trackedName(testBookings), trackedName(testBookings), trackedName(testBookings)];
    const client = new BookingAttempt(page);

    // Step 1: at the studio on day D the limit refuses
    const atStudio = await client.send({ place: 'U nás', serviceName: service.name, isoDay: dayD.iso, name: names[0], phone });
    expect(atStudio.status).toBe(200);
    expectRefusedByLimit(atStudio.answer, 'the booking at the studio');
    await expect(client.booking.errorAlert).toHaveText(phoneLimitAlertText(ownerPhone));

    // Step 2: at the client home on day E the limit refuses as well
    const atHome = await client.send({ place: CLIENT_HOME_PLACE, serviceName: service.name, isoDay: dayE.iso, name: names[1], phone, address: VALID_ADDRESS });
    expect(atHome.status).toBe(200);
    expectRefusedByLimit(atHome.answer, 'the booking at the client home');
    await expect(client.booking.errorAlert).toHaveText(phoneLimitAlertText(ownerPhone));

    // Step 3: only the two bookings of the preparation exist, nothing under the two names
    const onPhone = await rowsByPhone(db, phone);
    expect(onPhone.map((row) => row.id).sort()).toEqual([studioId, homeId].sort());
    expect(await rowsByNames(db, [names[0], names[1]])).toEqual([]);

    // Steps 4 to 6: both times were free, another phone gets each of them
    const controlStudio = await client.send({ place: 'U nás', serviceName: service.name, isoDay: dayD.iso, time: atStudio.time, name: names[2], phone: control });
    expectSavedAnswer(controlStudio.answer, { service: service.name, name: names[2], phone: control }, 'the control booking at the studio');
    const controlHome = await client.send({
      place: CLIENT_HOME_PLACE,
      serviceName: service.name,
      isoDay: dayE.iso,
      time: atHome.time,
      name: names[3],
      phone: control,
      address: VALID_ADDRESS,
    });
    expectSavedAnswer(controlHome.answer, { service: service.name, name: names[3], phone: control }, 'the control booking at the client home');
    const studioRows = await rowsByNames(db, [names[2]]);
    const homeRows = await rowsByNames(db, [names[3]]);
    expect(studioRows).toHaveLength(1);
    expect(studioRows[0]).toMatchObject({ customerPhone: control, location: 'studio', startsOnDay: dayD.iso, startsAtTime: atStudio.time, status: 'pending' });
    expect(homeRows).toHaveLength(1);
    expect(homeRows[0]).toMatchObject({
      customerPhone: control,
      location: 'client_home',
      startsOnDay: dayE.iso,
      startsAtTime: atHome.time,
      customerAddress: VALID_ADDRESS,
      status: 'pending',
    });
  },
);
