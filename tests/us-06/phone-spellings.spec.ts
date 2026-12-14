// US-06 AK4: one phone written in different ways (+420, with or without spaces) is one number for the limit.
// Test cases: docs/test-cases/US-06-limit-na-telefon.md (TC-06-08, TC-06-09, TC-06-10).
import { nineDigits, otherNumberThan, phoneLimitAlertText, REMAINING_PHONE_SPELLINGS, withPrefixAndGroups, withPrefixNoSpaces } from '../../data/phone-limit';
import { BookingAttempt } from '../../pages/booking-attempt';
import { expect, test } from '../../support/fixtures';
import { uniquePhone } from '../../support/phones';
import { expectRefusedByLimit, expectSavedAnswer, occupyPhone, prepareLimitDay, rowsByNames, rowsByPhone, trackedName } from '../../support/phone-limit';

// TC-06-08
// US-06/AK4: Když klient zadá telefon jako `+420 777 123 456` a existující rezervace je na `777123456`, pak se jedná o stejné číslo a počítají se společně. (zdroj: R-06/AK2)
test(
  'a phone typed with +420 and spaces counts together with the same phone stored without them',
  { tag: ['@US-06', '@US-06/AK4', '@R-06/AK2', '@TC-06-08'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    // Arrange: two future pending bookings on phone P in the stored form "NNN NNN NNN"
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
    const firstName = trackedName(testBookings);
    const secondName = trackedName(testBookings);
    const client = new BookingAttempt(page);

    // Steps 1 and 2: the same number typed as "+420 NNN NNN NNN" is refused by the limit
    const refused = await client.send({ place: 'U nás', serviceName: service.name, isoDay: dayD.iso, name: firstName, phone: withPrefixAndGroups(phone) });
    expect(refused.status).toBe(200);
    expectRefusedByLimit(refused.answer, 'the booking with +420 and spaces');
    await expect(client.booking.errorAlert).toHaveText(phoneLimitAlertText(ownerPhone));
    await expect(client.booking.confirmation).toBeHidden();
    const onPhone = await rowsByPhone(db, phone);
    expect(onPhone.map((row) => row.id).sort()).toEqual([...prepared].sort());
    expect(await rowsByNames(db, [firstName])).toEqual([]);

    // Steps 3 and 4: the same time with a number that differs in the last digit, also typed "+420 ...", is saved and stored in the plain form
    const saved = await client.send({ place: 'U nás', serviceName: service.name, isoDay: dayD.iso, time: refused.time, name: secondName, phone: withPrefixAndGroups(control) });
    expectSavedAnswer(saved.answer, { service: service.name, name: secondName, phone: control }, 'the booking with the other number');
    const rows = await rowsByNames(db, [secondName]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ customerPhone: control, status: 'pending', startsOnDay: dayD.iso, startsAtTime: refused.time });
  },
);

// TC-06-09
// US-06/AK4: Když klient zadá telefon jako `+420 777 123 456` a existující rezervace je na `777123456`, pak se jedná o stejné číslo a počítají se společně. (zdroj: R-06/AK2)
// Tady dvě rezervace vzniklé odesláním formuláře z různých zápisů a třetí z dalšího zápisu.
test(
  'bookings sent with different spellings of one phone are stored in one form and counted together',
  { tag: ['@US-06', '@US-06/AK4', '@R-06/AK2', '@TC-06-09', '@core'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const { service, dayD, ownerPhone } = await prepareLimitDay({ db, serverClock, testServices, testSettings, testContact });
    const phone = uniquePhone();
    const control = otherNumberThan(phone);
    const names = [trackedName(testBookings), trackedName(testBookings), trackedName(testBookings), trackedName(testBookings)];
    const client = new BookingAttempt(page);
    const offer = { place: 'U nás', serviceName: service.name, isoDay: dayD.iso } as const;

    // Step 1: the first booking, the number as nine digits
    const first = await client.send({ ...offer, name: names[0], phone: nineDigits(phone) });
    expectSavedAnswer(first.answer, { service: service.name, name: names[0], phone }, 'the booking with nine digits');

    // Step 2: the second booking, the number with +420 and no spaces
    const second = await client.send({ ...offer, name: names[1], phone: withPrefixNoSpaces(phone) });
    expectSavedAnswer(second.answer, { service: service.name, name: names[1], phone }, 'the booking with +420 and no spaces');

    // Step 3: both are stored with the number in one form
    const stored = await rowsByPhone(db, phone);
    expect(stored).toHaveLength(2);
    expect(stored.map((row) => row.customerPhone)).toEqual([phone, phone]);
    expect(stored.map((row) => row.customerName).sort()).toEqual([names[0], names[1]].sort());

    // Steps 4 and 5: the third booking, the number in groups of three, is refused
    const third = await client.send({ ...offer, name: names[2], phone });
    expect(third.status).toBe(200);
    expectRefusedByLimit(third.answer, 'the third booking');
    await expect(client.booking.errorAlert).toHaveText(phoneLimitAlertText(ownerPhone));
    expect(await rowsByNames(db, [names[2]])).toEqual([]);

    // Steps 6 and 7: the time T3 was free, another phone gets it
    const fourth = await client.send({ ...offer, time: third.time, name: names[3], phone: control });
    expectSavedAnswer(fourth.answer, { service: service.name, name: names[3], phone: control }, 'the control booking');
    const rows = await rowsByNames(db, [names[3]]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ customerPhone: control, status: 'pending', startsOnDay: dayD.iso, startsAtTime: third.time });
  },
);

// TC-06-10
// US-06/AK4: Když klient zadá telefon jako `+420 777 123 456` a existující rezervace je na `777123456`, pak se jedná o stejné číslo a počítají se společně. (zdroj: R-06/AK2)
// Tady všech zbývajících osm zápisů, které výraz telefonu připouští (z dvanácti).
test(
  'every other spelling of the same phone that the form accepts is counted as the same number',
  { tag: ['@US-06', '@US-06/AK4', '@R-06/AK2', '@TC-06-10'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    // Arrange: two future pending bookings on phone P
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
    const client = new BookingAttempt(page);
    const refusedNames: string[] = [];
    let timeT: string | undefined;

    // Steps 1 to 3: each spelling from a new offer (opened by its address, place "U nás": eight sends in a row), the same time T
    expect(REMAINING_PHONE_SPELLINGS).toHaveLength(8);
    for (const spelling of REMAINING_PHONE_SPELLINGS) {
      const name = trackedName(testBookings);
      refusedNames.push(name);
      const attempt = await client.sendFromStudioLink({ serviceId: service.id, isoDay: dayD.iso, time: timeT, name, phone: spelling.write(phone) });
      timeT = attempt.time;
      expect(attempt.status, spelling.title).toBe(200);
      expectRefusedByLimit(attempt.answer, spelling.title);
      await expect(client.booking.errorAlert, spelling.title).toHaveText(phoneLimitAlertText(ownerPhone));
    }

    // Step 4: nothing is stored under the eight names, the two bookings of the preparation are there
    expect(await rowsByNames(db, refusedNames)).toEqual([]);
    expect((await rowsByPhone(db, phone)).map((row) => row.id).sort()).toEqual([...prepared].sort());

    // Steps 5 and 6: the time T was free, another phone (written as nine digits) gets it
    const controlName = trackedName(testBookings);
    const saved = await client.sendFromStudioLink({ serviceId: service.id, isoDay: dayD.iso, time: timeT, name: controlName, phone: nineDigits(control) });
    expectSavedAnswer(saved.answer, { service: service.name, name: controlName, phone: control }, 'the control booking');
    const rows = await rowsByNames(db, [controlName]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ customerPhone: control, status: 'pending', startsOnDay: dayD.iso, startsAtTime: timeT });
  },
);
