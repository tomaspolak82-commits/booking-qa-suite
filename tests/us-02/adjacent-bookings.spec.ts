// US-02 AK7: a booking ending at 10:00 and one starting at 10:00 do not overlap (with pause 0 both pass); an overlap of one
// minute is refused.
// Test cases: docs/test-cases/US-02-nabidka-a-obsazenost.md (TC-02-11, TC-02-12).
import { errorAlertText, OWNER_CONTACT_PHONE, TEST_SERVICE } from '../../data/booking-data';
import { BookingOffer } from '../../pages/booking-offer';
import { BookingPage } from '../../pages/booking-page';
import { foreignClient, newClient } from '../../support/clients';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// TC-02-11
// US-02/AK7: Když jedna rezervace končí v 10:00 a další má začínat v 10:00, pak se nepřekrývají a při pauze 0 projdou obě; když se
// překrývají o 1 minutu, odeslání neprojde. (zdroj: R-01/AK5) Tady část o sousedních rezervacích.
test(
  'a booking ending at 10:00 and one starting at 10:00 do not overlap and both are kept',
  { tag: ['@US-02', '@US-02/AK7', '@R-01/AK5', '@TC-02-11'] },
  async ({ page, db,testServices, testBookings, testSettings }) => {
    const day = firstOpenDayFromDayAfterTomorrow();
    await testSettings.useRules({ homePauseMinutes: 0 });
    await testSettings.requireOpeningHours(day.iso, '09:00', '17:00');
    await requireEmptyDays(db, [day.iso]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const other = foreignClient();
    const client = newClient(testBookings);
    const otherId = await testBookings.insertOccupying({
      service,
      isoDay: day.iso,
      from: '09:00',
      to: '10:00',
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
    const times = await offer.offeredTimes();

    expect(times).toEqual(['10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00']);

    await offer.chooseTime('10:00');
    await booking.fillClient(client.name, client.phone);
    await booking.submitAndWaitForReply();
    await expect(booking.confirmation).toBeVisible();
    const saved = await testBookings.findByCustomerName(client.name);
    expect(saved).toHaveLength(1);
    expect(saved[0].status).toBe('pending');
    expect(saved[0].startsOnDay).toBe(day.iso);
    expect(saved[0].startsAtTime).toBe('10:00');
    expect((await testBookings.stateOf(saved[0].id)).endsAtTime).toBe('11:00');
    // The foreign booking is unchanged and both are open
    expect(await testBookings.stateOf(otherId)).toEqual({ status: 'pending', startsAtTime: '09:00', endsAtTime: '10:00' });
  },
);

// TC-02-12
// US-02/AK7: Když jedna rezervace končí v 10:00 a další má začínat v 10:00, pak se nepřekrývají a při pauze 0 projdou obě; když se
// překrývají o 1 minutu, odeslání neprojde. (zdroj: R-01/AK5) Tady část o překryvu o jednu minutu.
test(
  'an overlap of one minute is refused and the first start after the neighbour is saved',
  { tag: ['@US-02', '@US-02/AK7', '@R-01/AK5', '@TC-02-12', '@core'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    const day = firstOpenDayFromDayAfterTomorrow();
    await testSettings.useRules({ homePauseMinutes: 0 });
    await testSettings.requireOpeningHours(day.iso, '09:00', '17:00');
    await requireEmptyDays(db, [day.iso]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    await testContact.set(OWNER_CONTACT_PHONE);
    const ownerPhone = await testContact.current();
    expect(ownerPhone).toBe(OWNER_CONTACT_PHONE);
    const other = foreignClient();
    const forgedClient = newClient(testBookings);
    const goodClient = newClient(testBookings);
    await testBookings.insertOccupying({
      service,
      isoDay: day.iso,
      from: '09:00',
      to: '10:01',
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
    const times = await offer.offeredTimes();

    expect(times).toEqual(['10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00']);
    expect(times).not.toContain('10:00');

    // 10:00 is not offered; it is sent with the form and refused
    await offer.addTimeOption('10:00');
    await offer.chooseTime('10:00');
    await booking.fillClient(forgedClient.name, forgedClient.phone);
    await booking.submitAndWaitForReply();
    await expect(booking.errorAlert).toHaveText(errorAlertText('SLOT_TAKEN', ownerPhone));
    await expect(booking.confirmation).toBeHidden();
    expect(await testBookings.findByCustomerName(forgedClient.name)).toHaveLength(0);

    // 10:30, the first free time after the neighbour, is saved
    await offer.chooseTime('10:30');
    await booking.fillClient(goodClient.name, goodClient.phone);
    await booking.submitAndWaitForReply();
    await expect(booking.confirmation).toBeVisible();
    const saved = await testBookings.findByCustomerName(goodClient.name);
    expect(saved).toHaveLength(1);
    expect(saved[0].status).toBe('pending');
    expect(saved[0].startsOnDay).toBe(day.iso);
    expect(saved[0].startsAtTime).toBe('10:30');
  },
);
