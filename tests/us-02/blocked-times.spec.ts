// US-02 AK4: a blocked part of a day is not offered and a submission for it is refused; the times right before and after the
// block are offered (a block needs no pause around it).
// Test cases: docs/test-cases/US-02-nabidka-a-obsazenost.md (TC-02-06 to TC-02-08).
import { errorAlertText, OWNER_CONTACT_PHONE, TEST_SERVICE } from '../../data/booking-data';
import { BookingOffer } from '../../pages/booking-offer';
import { BookingPage } from '../../pages/booking-page';
import { newClient } from '../../support/clients';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// TC-02-06
// US-02/AK4: Když majitelka zablokuje úsek dne, pak se tento čas nenabídne a odeslání na něj neprojde. (zdroj: R-01/AK3)
// Tady část o nabídce: blokace 12:00-13:00.
test(
  'a blocked part of the day is not offered and the times right before and after it are',
  { tag: ['@US-02', '@US-02/AK4', '@R-01/AK3', '@TC-02-06'] },
  async ({ page, db,testServices, testBlocks, testSettings }) => {
    const day = firstOpenDayFromDayAfterTomorrow();
    await testSettings.useRules();
    await testSettings.requireOpeningHours(day.iso, '09:00', '17:00');
    await requireEmptyDays(db, [day.iso]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    await testBlocks.insert({ isoDay: day.iso, from: '12:00', to: '13:00' });

    await new BookingPage(page).open();
    const offer = new BookingOffer(page);
    await offer.showOffer('U nás', service.name, day.iso);
    const times = await offer.offeredTimes();

    expect(times).toEqual(['09:00', '09:30', '10:00', '10:30', '11:00', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00']);
    // The only block of the day is the one the test wrote
    expect(await testBlocks.onDay(day.iso)).toEqual([{ startsOnDay: day.iso, from: '12:00', to: '13:00' }]);
  },
);

// TC-02-07
// US-02/AK4: Když majitelka zablokuje úsek dne, pak se tento čas nenabídne a odeslání na něj neprojde. (zdroj: R-01/AK3)
// Tady část o odeslání: s nabídkou otevřenou před blokací a s podvrženým časem.
test(
  'a submission for a blocked time is refused, with a stale offer and with a time never offered',
  { tag: ['@US-02', '@US-02/AK4', '@R-01/AK3', '@TC-02-07'] },
  async ({ page, db, testServices, testBookings, testBlocks, testSettings, testContact }) => {
    const day = firstOpenDayFromDayAfterTomorrow();
    await testSettings.useRules();
    await testSettings.requireOpeningHours(day.iso, '09:00', '17:00');
    await requireEmptyDays(db, [day.iso]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    await testContact.set(OWNER_CONTACT_PHONE);
    const ownerPhone = await testContact.current();
    expect(ownerPhone).toBe(OWNER_CONTACT_PHONE);
    const staleClient = newClient(testBookings);
    const forgedClient = newClient(testBookings);
    const goodClient = newClient(testBookings);

    // The client opens the offer and chooses 12:00 (free), then the block 12:00-13:00 is written
    const booking = new BookingPage(page);
    const offer = new BookingOffer(page);
    await booking.open();
    await offer.showOffer('U nás', service.name, day.iso);
    await offer.chooseTime('12:00');
    await testBlocks.insert({ isoDay: day.iso, from: '12:00', to: '13:00' });

    await booking.fillClient(staleClient.name, staleClient.phone);
    await booking.submitAndWaitForReply();
    await expect(booking.errorAlert).toHaveText(errorAlertText('SLOT_TAKEN', ownerPhone));
    await expect(booking.confirmation).toBeHidden();
    expect(await testBookings.findByCustomerName(staleClient.name)).toHaveLength(0);

    await offer.showOffer('U nás', service.name, day.iso);
    expect(await offer.offeredTimes()).not.toContain('12:00');

    await offer.addTimeOption('12:00');
    await offer.chooseTime('12:00');
    await booking.fillClient(forgedClient.name, forgedClient.phone);
    await booking.submitAndWaitForReply();
    await expect(booking.errorAlert).toHaveText(errorAlertText('SLOT_TAKEN', ownerPhone));
    await expect(booking.confirmation).toBeHidden();
    expect(await testBookings.findByCustomerName(forgedClient.name)).toHaveLength(0);

    // 13:00 starts exactly when the block ends: it is free and is saved
    await offer.chooseTime('13:00');
    await booking.fillClient(goodClient.name, goodClient.phone);
    await booking.submitAndWaitForReply();
    await expect(booking.confirmation).toBeVisible();
    const saved = await testBookings.findByCustomerName(goodClient.name);
    expect(saved).toHaveLength(1);
    expect(saved[0].status).toBe('pending');
    expect(saved[0].startsOnDay).toBe(day.iso);
    expect(saved[0].startsAtTime).toBe('13:00');
  },
);

// TC-02-08
// US-02/AK4: Když majitelka zablokuje úsek dne, pak se tento čas nenabídne a odeslání na něj neprojde. (zdroj: R-01/AK3)
// Hraniční případ: blokace 12:10-12:20 uprostřed masáže, mimo mřížku začátků.
test(
  'a short block inside a massage removes every time the massage would run into',
  { tag: ['@US-02', '@US-02/AK4', '@R-01/AK3', '@TC-02-08', '@core'] },
  async ({ page, db,testServices, testBlocks, testSettings }) => {
    const day = firstOpenDayFromDayAfterTomorrow();
    await testSettings.useRules();
    await testSettings.requireOpeningHours(day.iso, '09:00', '17:00');
    await requireEmptyDays(db, [day.iso]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    await testBlocks.insert({ isoDay: day.iso, from: '12:10', to: '12:20' });

    await new BookingPage(page).open();
    const offer = new BookingOffer(page);
    await offer.showOffer('U nás', service.name, day.iso);
    const times = await offer.offeredTimes();

    expect(times).toEqual(['09:00', '09:30', '10:00', '10:30', '11:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00']);
  },
);
