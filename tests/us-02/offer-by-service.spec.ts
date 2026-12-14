// US-02 AK1: the offer shows only the free times of the chosen service and day.
// Test cases: docs/test-cases/US-02-nabidka-a-obsazenost.md (TC-02-01).
import { TEST_SERVICE } from '../../data/booking-data';
import { ALL_STARTS_60 } from '../../data/offer-times';
import { BookingOffer } from '../../pages/booking-offer';
import { BookingPage } from '../../pages/booking-page';
import { foreignClient } from '../../support/clients';
import { firstOpenDayFromDayAfterTomorrow, openDayAfter } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// TC-02-01
// US-02/AK1: Když klient vybere službu a den (od zítřka do nejzazšího termínu), pak se zobrazí jen volné časy pro tuto službu jako
// tlačítka a obsazené ani nedostupné časy se nezobrazí. (zdroj: F-3, F-3/AK1)
test(
  'the offer lists only the free times of the chosen service and day',
  { tag: ['@US-02', '@US-02/AK1', '@F-3/AK1', '@TC-02-01', '@core'] },
  async ({ page, db,testServices, testBookings, testSettings }) => {
    // Arrange: own services (60 and 90 minutes), one foreign pending booking on day D 11:00-12:00, nothing on day D2
    const day = firstOpenDayFromDayAfterTomorrow();
    const nextDay = openDayAfter(day);
    await testSettings.useRules();
    await testSettings.requireOpeningHours(day.iso, '09:00', '17:00');
    await testSettings.requireOpeningHours(nextDay.iso, '09:00', '17:00');
    await requireEmptyDays(db, [day.iso, nextDay.iso]);
    const serviceA = await testServices.create({ name: uniqueName('QA masáž A'), ...TEST_SERVICE, durationMinutes: 60 });
    const serviceB = await testServices.create({ name: uniqueName('QA masáž B'), ...TEST_SERVICE, durationMinutes: 90 });
    const other = foreignClient();
    await testBookings.insertOccupying({
      service: serviceA,
      isoDay: day.iso,
      from: '11:00',
      to: '12:00',
      status: 'pending',
      location: 'studio',
      address: null,
      customerName: other.name,
      customerPhone: other.phone,
    });

    // Act: the offer for service A, then service B on day D, then service A on day D2
    await new BookingPage(page).open();
    const offer = new BookingOffer(page);
    await offer.showOffer('U nás', serviceA.name, day.iso);
    const timesA = await offer.offeredTimes();
    await offer.showOffer('U nás', serviceB.name, day.iso);
    const timesB = await offer.offeredTimes();
    await offer.showOffer('U nás', serviceA.name, nextDay.iso);
    const timesNextDay = await offer.offeredTimes();

    // Assert: whole lists, from the rules (9:00 grid of 30 minutes, the whole service by 17:00, no overlap)
    expect(timesA, 'service A on day D').toEqual(['09:00', '09:30', '10:00', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00']);
    for (const taken of ['10:30', '11:00', '11:30', '16:30', '17:00']) expect(timesA).not.toContain(taken);
    expect(timesB, 'service B on day D').toEqual(['09:00', '09:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30']);
    expect(timesNextDay, 'service A on day D2').toEqual(ALL_STARTS_60);
  },
);
