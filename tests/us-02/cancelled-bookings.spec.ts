// US-02 AK5, AK6, AK8: a cancelled booking frees its time and the pause around it, but not a time that something else still
// occupies (a block).
// Test cases: docs/test-cases/US-02-nabidka-a-obsazenost.md (TC-02-09, TC-02-10, TC-02-13).
import { errorAlertText, OWNER_CONTACT_PHONE, TEST_SERVICE, VALID_ADDRESS } from '../../data/booking-data';
import { ALL_STARTS_60 } from '../../data/offer-times';
import { BookingOffer } from '../../pages/booking-offer';
import { BookingPage } from '../../pages/booking-page';
import { foreignClient, newClient } from '../../support/clients';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// TC-02-09
// US-02/AK5: Když majitelka rezervaci zruší, pak se její čas znovu nabízí, pokud ho neblokuje nic jiného. (zdroj: R-01/AK4)
test(
  'after a pending and a confirmed booking are cancelled their times are offered again and a submission for one passes',
  { tag: ['@US-02', '@US-02/AK5', '@R-01/AK4', '@TC-02-09', '@core'] },
  async ({ page, db,testServices, testBookings, testSettings }) => {
    const day = firstOpenDayFromDayAfterTomorrow();
    await testSettings.useRules();
    await testSettings.requireOpeningHours(day.iso, '09:00', '17:00');
    await requireEmptyDays(db, [day.iso]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const pendingOwner = foreignClient();
    const confirmedOwner = foreignClient();
    const client = newClient(testBookings);
    const pendingId = await testBookings.insertOccupying({
      service,
      isoDay: day.iso,
      from: '10:00',
      to: '11:00',
      status: 'pending',
      location: 'studio',
      address: null,
      customerName: pendingOwner.name,
      customerPhone: pendingOwner.phone,
    });
    const confirmedId = await testBookings.insertOccupying({
      service,
      isoDay: day.iso,
      from: '14:00',
      to: '15:00',
      status: 'confirmed',
      location: 'studio',
      address: null,
      customerName: confirmedOwner.name,
      customerPhone: confirmedOwner.phone,
    });

    // Before the cancellation
    const booking = new BookingPage(page);
    const offer = new BookingOffer(page);
    await booking.open();
    await offer.showOffer('U nás', service.name, day.iso);
    expect(await offer.offeredTimes(), 'before the cancellation').toEqual(['09:00', '11:00', '11:30', '12:00', '12:30', '13:00', '15:00', '15:30', '16:00']);

    // The owner cancels both (written by the test), the offer is asked again
    await testBookings.cancelByOwner(pendingId);
    await testBookings.cancelByOwner(confirmedId);
    await offer.showOffer('U nás', service.name, day.iso);
    expect(await offer.offeredTimes(), 'after the cancellation').toEqual(ALL_STARTS_60);

    // 10:00, the time of the cancelled pending booking, is accepted
    await offer.chooseTime('10:00');
    await booking.fillClient(client.name, client.phone);
    await booking.submitAndWaitForReply();
    await expect(booking.confirmation).toBeVisible();
    const saved = await testBookings.findByCustomerName(client.name);
    expect(saved).toHaveLength(1);
    expect(saved[0].status).toBe('pending');
    expect(saved[0].startsOnDay).toBe(day.iso);
    expect(saved[0].startsAtTime).toBe('10:00');
    // The cancellation did not delete the bookings
    expect((await testBookings.stateOf(pendingId)).status).toBe('cancelled');
    expect((await testBookings.stateOf(confirmedId)).status).toBe('cancelled');
  },
);

// TC-02-10
// US-02/AK6: Když majitelka zruší rezervaci, jejíž čas leží pod blokací, pak tento čas zůstane nedostupný a nenabídne se. (zdroj: R-01/AK3, R-01/AK4)
test(
  'a cancelled booking under a block does not free the time of the block, only what the block does not cover',
  { tag: ['@US-02', '@US-02/AK6', '@R-01/AK3', '@R-01/AK4', '@TC-02-10'] },
  async ({ page, db, testServices, testBookings, testBlocks, testSettings, testContact }) => {
    const day = firstOpenDayFromDayAfterTomorrow();
    await testSettings.useRules();
    await testSettings.requireOpeningHours(day.iso, '09:00', '17:00');
    await requireEmptyDays(db, [day.iso]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    await testContact.set(OWNER_CONTACT_PHONE);
    const ownerPhone = await testContact.current();
    expect(ownerPhone).toBe(OWNER_CONTACT_PHONE);
    const other = foreignClient();
    const forgedClient = newClient(testBookings);
    await testBlocks.insert({ isoDay: day.iso, from: '12:00', to: '13:00' });
    const otherId = await testBookings.insertOccupying({
      service,
      isoDay: day.iso,
      from: '12:30',
      to: '13:30',
      status: 'pending',
      location: 'studio',
      address: null,
      customerName: other.name,
      customerPhone: other.phone,
    });

    const booking = new BookingPage(page);
    const offer = new BookingOffer(page);
    await booking.open();
    await offer.showOffer('U nás', service.name, day.iso);
    const before = await offer.offeredTimes();
    expect(before, 'before the cancellation').toEqual(['09:00', '09:30', '10:00', '10:30', '11:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00']);
    for (const taken of ['11:30', '12:00', '12:30', '13:00']) expect(before).not.toContain(taken);

    await testBookings.cancelByOwner(otherId);
    await offer.showOffer('U nás', service.name, day.iso);
    const after = await offer.offeredTimes();
    expect(after, 'after the cancellation').toEqual(['09:00', '09:30', '10:00', '10:30', '11:00', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00']);
    for (const taken of ['11:30', '12:00', '12:30']) expect(after).not.toContain(taken);

    // 12:30, still under the block, is refused when it is sent with the form
    await offer.addTimeOption('12:30');
    await offer.chooseTime('12:30');
    await booking.fillClient(forgedClient.name, forgedClient.phone);
    await booking.submitAndWaitForReply();
    await expect(booking.errorAlert).toHaveText(errorAlertText('SLOT_TAKEN', ownerPhone));
    await expect(booking.confirmation).toBeHidden();
    expect(await testBookings.findByCustomerName(forgedClient.name)).toHaveLength(0);
    expect(await testBlocks.onDay(day.iso)).toEqual([{ startsOnDay: day.iso, from: '12:00', to: '13:00' }]);
    expect((await testBookings.stateOf(otherId)).status).toBe('cancelled');
  },
);

// TC-02-13
// US-02/AK8: Když byla rezervace zrušena, pak neobsazuje ani mezeru za sebou: znovu se nabízí i čas, který blokovala její pauza. (zdroj: R-01/AK9)
test(
  'a cancelled booking at the client home no longer occupies the pause before and after it',
  { tag: ['@US-02', '@US-02/AK8', '@R-01/AK9', '@TC-02-13'] },
  async ({ page, db,testServices, testBookings, testSettings }) => {
    const day = firstOpenDayFromDayAfterTomorrow();
    await testSettings.useRules({ travelPauseMinutes: 30 });
    await testSettings.requireOpeningHours(day.iso, '09:00', '17:00');
    await requireEmptyDays(db, [day.iso]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const other = foreignClient();
    const client = newClient(testBookings);
    const otherId = await testBookings.insertOccupying({
      service,
      isoDay: day.iso,
      from: '12:00',
      to: '13:00',
      status: 'pending',
      location: 'client_home',
      address: VALID_ADDRESS,
      customerName: other.name,
      customerPhone: other.phone,
    });

    // Before the cancellation the travel pause of 30 minutes keeps 11:00 and 13:00 away (and the overlap 11:30 to 12:30)
    const booking = new BookingPage(page);
    const offer = new BookingOffer(page);
    await booking.open();
    await offer.showOffer('U nás', service.name, day.iso);
    expect(await offer.offeredTimes(), 'before the cancellation').toEqual(['09:00', '09:30', '10:00', '10:30', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00']);

    await testBookings.cancelByOwner(otherId);
    await offer.showOffer('U nás', service.name, day.iso);
    expect(await offer.offeredTimes(), 'after the cancellation').toEqual(ALL_STARTS_60);

    // 13:00, which the pause of the cancelled booking kept away, is accepted
    await offer.chooseTime('13:00');
    await booking.fillClient(client.name, client.phone);
    await booking.submitAndWaitForReply();
    await expect(booking.confirmation).toBeVisible();
    const saved = await testBookings.findByCustomerName(client.name);
    expect(saved).toHaveLength(1);
    expect(saved[0].status).toBe('pending');
    expect(saved[0].startsOnDay).toBe(day.iso);
    expect(saved[0].startsAtTime).toBe('13:00');
    expect((await testBookings.stateOf(otherId)).status).toBe('cancelled');
  },
);
