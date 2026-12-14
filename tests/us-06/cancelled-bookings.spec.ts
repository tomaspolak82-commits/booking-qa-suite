// US-06 AK2: a cancelled booking (by the owner or at the client's wish) does not count to the limit per phone, and a place in the
// limit is free again once one of the bookings is cancelled.
// Test cases: docs/test-cases/US-06-limit-na-telefon.md (TC-06-04, TC-06-05, TC-06-20).
import { phoneLimitAlertText } from '../../data/phone-limit';
import { BookingAttempt } from '../../pages/booking-attempt';
import { expect, test } from '../../support/fixtures';
import { uniquePhone } from '../../support/phones';
import { expectRefusedByLimit, expectSavedAnswer, occupyPhone, prepareLimitDay, rowsByNames, rowsByPhone, trackedName } from '../../support/phone-limit';

// TC-06-04
// US-06/AK2: Když je jedna z dřívějších rezervací na stejný telefon zrušená, pak se do limitu nepočítá a další rezervace projde. (zdroj: R-06/AK1)
test(
  'a booking cancelled by the owner does not count to the limit, so the second active booking on the phone is saved',
  { tag: ['@US-06', '@US-06/AK2', '@R-06/AK1', '@TC-06-04', '@core'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    // Arrange: on phone P one booking cancelled by the owner (9:00-10:00) and one pending (10:00-11:00)
    const { service, dayD } = await prepareLimitDay({ db, serverClock, testServices, testSettings, testContact });
    const phone = uniquePhone();
    const prepared = await occupyPhone(db, testBookings, {
      service,
      isoDay: dayD.iso,
      phone,
      slots: [
        { from: '09:00', to: '10:00', status: 'cancelled', cancelledBy: 'owner' },
        { from: '10:00', to: '11:00', status: 'pending' },
      ],
    });
    const before = await rowsByPhone(db, phone);
    expect(before.map((row) => `${row.status}/${row.cancelledBy}`).sort()).toEqual(['cancelled/owner', 'pending/null']);

    // Act: a booking from the form at the first offered time (the cancelled booking occupies no time, so it is 9:00)
    const clientName = trackedName(testBookings);
    const client = new BookingAttempt(page);
    const sent = await client.send({ place: 'U nás', serviceName: service.name, isoDay: dayD.iso, name: clientName, phone });

    // Assert: saved, three rows on the phone: the cancelled one, the pending one of the preparation and the new one
    expect(sent.time).toBe('09:00');
    expect(sent.status).toBe(200);
    expectSavedAnswer(sent.answer, { service: service.name, name: clientName, phone }, 'the booking');
    await expect(client.booking.confirmation).toBeVisible();
    const own = await rowsByNames(db, [clientName]);
    expect(own).toHaveLength(1);
    expect(own[0]).toMatchObject({ status: 'pending', customerPhone: phone, startsOnDay: dayD.iso, startsAtTime: sent.time });
    const onPhone = await rowsByPhone(db, phone);
    expect(onPhone.map((row) => row.status).sort()).toEqual(['cancelled', 'pending', 'pending']);
    expect(onPhone.map((row) => row.id)).toEqual(expect.arrayContaining(prepared));
  },
);

// TC-06-05
// US-06/AK2: Když je jedna z dřívějších rezervací na stejný telefon zrušená, pak se do limitu nepočítá a další rezervace projde. (zdroj: R-06/AK1)
// Tady stejný čas a stejný telefon: nejdřív neprojde, po zrušení jedné z obou rezervací projde.
test(
  'the same time and phone are refused while both bookings are active and pass once one of them is cancelled',
  { tag: ['@US-06', '@US-06/AK2', '@R-06/AK1', '@TC-06-05'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    // Arrange: two future pending bookings on phone P
    const { service, dayD, ownerPhone } = await prepareLimitDay({ db, serverClock, testServices, testSettings, testContact });
    const phone = uniquePhone();
    const prepared = await occupyPhone(db, testBookings, {
      service,
      isoDay: dayD.iso,
      phone,
      slots: [
        { from: '09:00', to: '10:00', status: 'pending' },
        { from: '10:00', to: '11:00', status: 'pending' },
      ],
    });
    const firstName = trackedName(testBookings);
    const secondName = trackedName(testBookings);
    const client = new BookingAttempt(page);

    // Step 1: refused while both are active
    const refused = await client.send({ place: 'U nás', serviceName: service.name, isoDay: dayD.iso, name: firstName, phone });
    expect(refused.status).toBe(200);
    expectRefusedByLimit(refused.answer, 'the booking while both are active');
    await expect(client.booking.errorAlert).toHaveText(phoneLimitAlertText(ownerPhone));
    expect(await rowsByNames(db, [firstName])).toEqual([]);

    // Step 2: the owner cancels one of them (written by the test, cancelling is not the behaviour under test)
    await testBookings.cancelByOwner(prepared[0]);

    // Steps 3 and 4: the same time T with the same phone is saved now
    const saved = await client.send({ place: 'U nás', serviceName: service.name, isoDay: dayD.iso, time: refused.time, name: secondName, phone });
    expect(saved.status).toBe(200);
    expectSavedAnswer(saved.answer, { service: service.name, name: secondName, phone }, 'the booking after the cancellation');
    const own = await rowsByNames(db, [secondName]);
    expect(own).toHaveLength(1);
    expect(own[0]).toMatchObject({ status: 'pending', customerPhone: phone, startsOnDay: dayD.iso, startsAtTime: refused.time });
    expect(await rowsByNames(db, [firstName])).toEqual([]);
    const onPhone = await rowsByPhone(db, phone);
    expect(onPhone.map((row) => row.status).sort()).toEqual(['cancelled', 'pending', 'pending']);
  },
);

// TC-06-20
// US-06/AK2: Když je jedna z dřívějších rezervací na stejný telefon zrušená, pak se do limitu nepočítá a další rezervace projde. (zdroj: R-06/AK1)
// Tady zrušená na přání klienta (cancelled_by = 'client'), které vzniká jen v databázi.
test(
  'a booking cancelled at the wish of the client does not count to the limit either',
  { tag: ['@US-06', '@US-06/AK2', '@R-06/AK1', '@TC-06-20'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    // Arrange: on phone P one booking cancelled at the client's wish (9:00-10:00) and one pending (10:00-11:00)
    const { service, dayD } = await prepareLimitDay({ db, serverClock, testServices, testSettings, testContact });
    const phone = uniquePhone();
    await occupyPhone(db, testBookings, {
      service,
      isoDay: dayD.iso,
      phone,
      slots: [
        { from: '09:00', to: '10:00', status: 'cancelled', cancelledBy: 'client' },
        { from: '10:00', to: '11:00', status: 'pending' },
      ],
    });
    const before = await rowsByPhone(db, phone);
    expect(before.map((row) => `${row.status}/${row.cancelledBy}`).sort()).toEqual(['cancelled/client', 'pending/null']);

    // Act
    const clientName = trackedName(testBookings);
    const client = new BookingAttempt(page);
    const sent = await client.send({ place: 'U nás', serviceName: service.name, isoDay: dayD.iso, name: clientName, phone });

    // Assert: the first offered time is 9:00, the cancelled booking does not block it
    expect(sent.time).toBe('09:00');
    expect(sent.status).toBe(200);
    expectSavedAnswer(sent.answer, { service: service.name, name: clientName, phone }, 'the booking');
    const own = await rowsByNames(db, [clientName]);
    expect(own).toHaveLength(1);
    expect(own[0]).toMatchObject({ status: 'pending', customerPhone: phone, startsOnDay: dayD.iso, startsAtTime: sent.time });
    const onPhone = await rowsByPhone(db, phone);
    expect(onPhone).toHaveLength(3);
    expect(onPhone.filter((row) => row.cancelledBy === 'client')).toHaveLength(1);
    expect(onPhone.filter((row) => row.status === 'pending')).toHaveLength(2);
  },
);
