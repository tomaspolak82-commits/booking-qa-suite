// US-02 AK2, AK3: a pending and a confirmed booking occupy their time in the same way: the time is not offered and a
// submission for it is refused (also with an offer opened before the time was taken, and with a time that was never offered).
// Test cases: docs/test-cases/US-02-nabidka-a-obsazenost.md (TC-02-02 to TC-02-05).
import { errorAlertText, OWNER_CONTACT_PHONE, TEST_SERVICE } from '../../data/booking-data';
import { BookingOffer } from '../../pages/booking-offer';
import { BookingPage } from '../../pages/booking-page';
import { foreignClient, newClient } from '../../support/clients';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// The times of a day with one foreign booking 10:00-11:00 (service of 60 minutes, pause 0 at our studio).
const TIMES_AROUND_TEN_TO_ELEVEN = ['09:00', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00'];

// TC-02-02
// US-02/AK2: Když existuje rezervace ve stavu `čeká na potvrzení`, pak se její čas jinému klientovi nenabídne a odeslání na tento čas
// neprojde. (zdroj: R-01, R-01/AK1) Tady část o nabídce.
test(
  'a pending booking takes its time out of the offer',
  { tag: ['@US-02', '@US-02/AK2', '@R-01/AK1', '@TC-02-02', '@core'] },
  async ({ page, db,testServices, testBookings, testSettings }) => {
    const day = firstOpenDayFromDayAfterTomorrow();
    await testSettings.useRules();
    await testSettings.requireOpeningHours(day.iso, '09:00', '17:00');
    await requireEmptyDays(db, [day.iso]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const other = foreignClient();
    const otherId = await testBookings.insertOccupying({
      service,
      isoDay: day.iso,
      from: '10:00',
      to: '11:00',
      status: 'pending',
      location: 'studio',
      address: null,
      customerName: other.name,
      customerPhone: other.phone,
    });

    await new BookingPage(page).open();
    const offer = new BookingOffer(page);
    await offer.showOffer('U nás', service.name, day.iso);
    const times = await offer.offeredTimes();

    expect(times).toEqual(TIMES_AROUND_TEN_TO_ELEVEN);
    // The time is taken by the pending booking and by nothing else
    expect((await testBookings.stateOf(otherId)).status).toBe('pending');
  },
);

// TC-02-03
// US-02/AK2: Když existuje rezervace ve stavu `čeká na potvrzení`, pak se její čas jinému klientovi nenabídne a odeslání na tento čas
// neprojde. (zdroj: R-01, R-01/AK1) Tady část o odeslání: s nabídkou otevřenou před obsazením a s podvrženým časem.
test(
  'a submission for the time of a pending booking is refused, with a stale offer and with a time never offered',
  { tag: ['@US-02', '@US-02/AK2', '@R-01/AK1', '@TC-02-03', '@core'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    const day = firstOpenDayFromDayAfterTomorrow();
    await testSettings.useRules();
    await testSettings.requireOpeningHours(day.iso, '09:00', '17:00');
    await requireEmptyDays(db, [day.iso]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    await testContact.set(OWNER_CONTACT_PHONE);
    const ownerPhone = await testContact.current();
    expect(ownerPhone).toBe(OWNER_CONTACT_PHONE);
    const other = foreignClient();
    const staleClient = newClient(testBookings);
    const forgedClient = newClient(testBookings);
    const goodClient = newClient(testBookings);

    // The client opens the offer and chooses 10:00 (free), then somebody else's pending booking takes it
    const booking = new BookingPage(page);
    const offer = new BookingOffer(page);
    await booking.open();
    await offer.showOffer('U nás', service.name, day.iso);
    await offer.chooseTime('10:00');
    const otherId = await testBookings.insertOccupying({
      service,
      isoDay: day.iso,
      from: '10:00',
      to: '11:00',
      status: 'pending',
      location: 'studio',
      address: null,
      customerName: other.name,
      customerPhone: other.phone,
    });

    // Step 3 and 4: the stale offer is sent
    await booking.fillClient(staleClient.name, staleClient.phone);
    await booking.submitAndWaitForReply();
    await expect(booking.errorAlert).toHaveText(errorAlertText('SLOT_TAKEN', ownerPhone));
    await expect(booking.confirmation).toBeHidden();
    expect(await testBookings.findByCustomerName(staleClient.name)).toHaveLength(0);

    // Step 5: a new offer no longer has 10:00
    await offer.showOffer('U nás', service.name, day.iso);
    expect(await offer.offeredTimes()).not.toContain('10:00');

    // Step 6 and 7: 10:00 that was never offered travels with the form
    await offer.addTimeOption('10:00');
    await offer.chooseTime('10:00');
    await booking.fillClient(forgedClient.name, forgedClient.phone);
    await booking.submitAndWaitForReply();
    await expect(booking.errorAlert).toHaveText(errorAlertText('SLOT_TAKEN', ownerPhone));
    await expect(booking.confirmation).toBeHidden();
    expect(await testBookings.findByCustomerName(forgedClient.name)).toHaveLength(0);
    // Only the foreign booking is at 10:00
    expect(await testBookings.countOpenStartingAt(day.iso, '10:00')).toBe(1);
    expect((await testBookings.stateOf(otherId)).status).toBe('pending');

    // Step 8 and 9: 11:00 is free (it only touches the foreign booking) and is saved
    await offer.chooseTime('11:00');
    await booking.fillClient(goodClient.name, goodClient.phone);
    await booking.submitAndWaitForReply();
    await expect(booking.confirmation).toBeVisible();
    const saved = await testBookings.findByCustomerName(goodClient.name);
    expect(saved).toHaveLength(1);
    expect(saved[0].status).toBe('pending');
    expect(saved[0].startsOnDay).toBe(day.iso);
    expect(saved[0].startsAtTime).toBe('11:00');
  },
);

// TC-02-04
// US-02/AK3: Když existuje potvrzená rezervace, pak její čas obsadí stejně jako čekající: nenabídne se a odeslání na něj neprojde.
// (zdroj: R-01/AK2) Tady část o nabídce.
test(
  'a confirmed booking takes its time out of the offer like a pending one',
  { tag: ['@US-02', '@US-02/AK3', '@R-01/AK2', '@TC-02-04'] },
  async ({ page, db,testServices, testBookings, testSettings }) => {
    const day = firstOpenDayFromDayAfterTomorrow();
    await testSettings.useRules();
    await testSettings.requireOpeningHours(day.iso, '09:00', '17:00');
    await requireEmptyDays(db, [day.iso]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const other = foreignClient();
    const otherId = await testBookings.insertOccupying({
      service,
      isoDay: day.iso,
      from: '10:00',
      to: '11:00',
      status: 'confirmed',
      location: 'studio',
      address: null,
      customerName: other.name,
      customerPhone: other.phone,
    });

    await new BookingPage(page).open();
    const offer = new BookingOffer(page);
    await offer.showOffer('U nás', service.name, day.iso);
    const times = await offer.offeredTimes();

    expect(times).toEqual(TIMES_AROUND_TEN_TO_ELEVEN);
    expect((await testBookings.stateOf(otherId)).status).toBe('confirmed');
  },
);

// TC-02-05
// US-02/AK3: Když existuje potvrzená rezervace, pak její čas obsadí stejně jako čekající: nenabídne se a odeslání na něj neprojde.
// (zdroj: R-01/AK2) Tady část o odeslání: s nabídkou otevřenou před obsazením a s podvrženým časem.
test(
  'a submission for the time of a confirmed booking is refused, with a stale offer and with a time never offered',
  { tag: ['@US-02', '@US-02/AK3', '@R-01/AK2', '@TC-02-05'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    const day = firstOpenDayFromDayAfterTomorrow();
    await testSettings.useRules();
    await testSettings.requireOpeningHours(day.iso, '09:00', '17:00');
    await requireEmptyDays(db, [day.iso]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    await testContact.set(OWNER_CONTACT_PHONE);
    const ownerPhone = await testContact.current();
    expect(ownerPhone).toBe(OWNER_CONTACT_PHONE);
    const other = foreignClient();
    const staleClient = newClient(testBookings);
    const forgedClient = newClient(testBookings);
    const goodClient = newClient(testBookings);

    const booking = new BookingPage(page);
    const offer = new BookingOffer(page);
    await booking.open();
    await offer.showOffer('U nás', service.name, day.iso);
    await offer.chooseTime('10:00');
    const otherId = await testBookings.insertOccupying({
      service,
      isoDay: day.iso,
      from: '10:00',
      to: '11:00',
      status: 'confirmed',
      location: 'studio',
      address: null,
      customerName: other.name,
      customerPhone: other.phone,
    });

    await booking.fillClient(staleClient.name, staleClient.phone);
    await booking.submitAndWaitForReply();
    await expect(booking.errorAlert).toHaveText(errorAlertText('SLOT_TAKEN', ownerPhone));
    await expect(booking.confirmation).toBeHidden();
    expect(await testBookings.findByCustomerName(staleClient.name)).toHaveLength(0);

    await offer.showOffer('U nás', service.name, day.iso);
    expect(await offer.offeredTimes()).not.toContain('10:00');

    await offer.addTimeOption('10:00');
    await offer.chooseTime('10:00');
    await booking.fillClient(forgedClient.name, forgedClient.phone);
    await booking.submitAndWaitForReply();
    await expect(booking.errorAlert).toHaveText(errorAlertText('SLOT_TAKEN', ownerPhone));
    await expect(booking.confirmation).toBeHidden();
    expect(await testBookings.findByCustomerName(forgedClient.name)).toHaveLength(0);
    expect(await testBookings.countOpenStartingAt(day.iso, '10:00')).toBe(1);
    expect((await testBookings.stateOf(otherId)).status).toBe('confirmed');

    await offer.chooseTime('11:00');
    await booking.fillClient(goodClient.name, goodClient.phone);
    await booking.submitAndWaitForReply();
    await expect(booking.confirmation).toBeVisible();
    const saved = await testBookings.findByCustomerName(goodClient.name);
    expect(saved).toHaveLength(1);
    expect(saved[0].status).toBe('pending');
    expect(saved[0].startsOnDay).toBe(day.iso);
    expect(saved[0].startsAtTime).toBe('11:00');
  },
);
