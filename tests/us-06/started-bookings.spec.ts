// US-06 AK3: a booking that already started (it is running or over) does not count to the limit per phone; one that starts later does.
// The server's clock moves from the minute before the start of booking A to the minute after it; the data stays as it is.
// Test cases: docs/test-cases/US-06-limit-na-telefon.md (TC-06-06, TC-06-07).
import { phoneLimitAlertText } from '../../data/phone-limit';
import { BookingAttempt } from '../../pages/booking-attempt';
import { expect, test } from '../../support/fixtures';
import { pragueInstant } from '../../support/dates';
import { uniquePhone } from '../../support/phones';
import {
  expectRefusedByLimit,
  expectSavedAnswer,
  insertBooking,
  prepareLimitDay,
  requireFirstSendInTime,
  rowById,
  rowsByNames,
  rowsByPhone,
  trackedName,
} from '../../support/phone-limit';
import { uniqueName } from '../../support/services';

// TC-06-06
// US-06/AK3: Když je dřívější rezervace minulá nebo právě probíhá (její začátek není později než okamžik odeslání), pak se do limitu nepočítá. (zdroj: R-06/AK1)
// Tady rezervace, která právě probíhá.
test(
  'a booking that is running does not count to the limit: refused a minute before it starts, saved a minute after',
  { tag: ['@US-06', '@US-06/AK3', '@R-06/AK1', '@TC-06-06'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    // Arrange: A on day D 9:00-10:00 and B on day E 9:00-10:00, both pending, on phone P; the client books on day E
    const { service, dayD, dayE, ownerPhone } = await prepareLimitDay({ db, serverClock, testServices, testSettings, testContact }, { secondDay: true });
    const phone = uniquePhone();
    const idA = await insertBooking(db, testBookings, { service, isoDay: dayD.iso, from: '09:00', to: '10:00', status: 'pending', customerName: uniqueName('QA Cizi'), customerPhone: phone });
    const idB = await insertBooking(db, testBookings, { service, isoDay: dayE.iso, from: '09:00', to: '10:00', status: 'pending', customerName: uniqueName('QA Cizi'), customerPhone: phone });
    const rowA = await rowById(db, idA);
    const rowB = await rowById(db, idB);
    const firstName = trackedName(testBookings);
    const secondName = trackedName(testBookings);
    const client = new BookingAttempt(page);

    // Steps 1 to 3: a minute before A starts it counts, so the booking is refused
    const startedAt = Date.now();
    await serverClock.set(pragueInstant(dayD.iso, '08:59'));
    const refused = await client.send({ place: 'U nás', serviceName: service.name, isoDay: dayE.iso, name: firstName, phone });

    // Step 4: the guard of the clock, then the evidence of the first send
    requireFirstSendInTime(refused, startedAt);
    expectRefusedByLimit(refused.answer, 'the booking a minute before A starts');
    await expect(client.booking.errorAlert).toHaveText(phoneLimitAlertText(ownerPhone));
    expect(await rowsByNames(db, [firstName])).toEqual([]);

    // Steps 5 to 7: a minute after A started it is running and does not count, only B does, so the same time T passes
    await serverClock.set(pragueInstant(dayD.iso, '09:01'));
    const saved = await client.send({ place: 'U nás', serviceName: service.name, isoDay: dayE.iso, time: refused.time, name: secondName, phone });
    expect(saved.status).toBe(200);
    expectSavedAnswer(saved.answer, { service: service.name, name: secondName, phone }, 'the booking a minute after A starts');
    const own = await rowsByNames(db, [secondName]);
    expect(own).toHaveLength(1);
    expect(own[0]).toMatchObject({ status: 'pending', customerPhone: phone, startsOnDay: dayE.iso, startsAtTime: refused.time });
    expect(await rowById(db, idA)).toEqual(rowA);
    expect(await rowById(db, idB)).toEqual(rowB);
    expect(await rowsByPhone(db, phone)).toHaveLength(3);
  },
);

// TC-06-07
// US-06/AK3: Když je dřívější rezervace minulá nebo právě probíhá (její začátek není později než okamžik odeslání), pak se do limitu nepočítá. (zdroj: R-06/AK1)
// Tady rezervace, která už skončila (potvrzená, AK3 platí pro oba stavy).
test(
  'a booking that is over does not count to the limit: refused a minute before it starts, saved a minute after it ended',
  { tag: ['@US-06', '@US-06/AK3', '@R-06/AK1', '@TC-06-07'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    // Arrange: A (confirmed) on day D 9:00-10:00 and B (pending) on day E 9:00-10:00 on phone P; the client books on day E
    const { service, dayD, dayE, ownerPhone } = await prepareLimitDay({ db, serverClock, testServices, testSettings, testContact }, { secondDay: true });
    const phone = uniquePhone();
    const idA = await insertBooking(db, testBookings, { service, isoDay: dayD.iso, from: '09:00', to: '10:00', status: 'confirmed', customerName: uniqueName('QA Cizi'), customerPhone: phone });
    const idB = await insertBooking(db, testBookings, { service, isoDay: dayE.iso, from: '09:00', to: '10:00', status: 'pending', customerName: uniqueName('QA Cizi'), customerPhone: phone });
    const rowA = await rowById(db, idA);
    const rowB = await rowById(db, idB);
    const firstName = trackedName(testBookings);
    const secondName = trackedName(testBookings);
    const client = new BookingAttempt(page);

    // Steps 1 to 3
    const startedAt = Date.now();
    await serverClock.set(pragueInstant(dayD.iso, '08:59'));
    const refused = await client.send({ place: 'U nás', serviceName: service.name, isoDay: dayE.iso, name: firstName, phone });

    // Step 4: the guard of the clock (as in TC-06-06)
    requireFirstSendInTime(refused, startedAt);
    expectRefusedByLimit(refused.answer, 'the booking a minute before A starts');
    await expect(client.booking.errorAlert).toHaveText(phoneLimitAlertText(ownerPhone));
    expect(await rowsByNames(db, [firstName])).toEqual([]);

    // Steps 5 to 7: a minute after A ended (it ended at 10:00) it does not count, so the same time T passes
    await serverClock.set(pragueInstant(dayD.iso, '10:01'));
    const saved = await client.send({ place: 'U nás', serviceName: service.name, isoDay: dayE.iso, time: refused.time, name: secondName, phone });
    expect(saved.status).toBe(200);
    expectSavedAnswer(saved.answer, { service: service.name, name: secondName, phone }, 'the booking a minute after A ended');
    const own = await rowsByNames(db, [secondName]);
    expect(own).toHaveLength(1);
    expect(own[0]).toMatchObject({ status: 'pending', customerPhone: phone, startsOnDay: dayE.iso, startsAtTime: refused.time });
    expect(await rowById(db, idA)).toEqual(rowA);
    expect(await rowById(db, idB)).toEqual(rowB);
  },
);
