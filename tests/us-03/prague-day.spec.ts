// US-03 AK9: at 00:30 in Prague (still the previous day in UTC) "today" is the Prague day: today is refused, tomorrow and day 90 pass.
// Test cases: docs/test-cases/US-03-lhuty-pro-rezervaci.md (TC-03-17, TC-03-18).
import { TEST_SERVICE } from '../../data/booking-data';
import { BookingOffer } from '../../pages/booking-offer';
import { BookingPage } from '../../pages/booking-page';
import { firstSendAtNoon } from '../../pages/booking-first-send';
import { newClient } from '../../support/clients';
import { prepareDays } from '../../support/clock-days';
import { dayFromToday, pragueInstant } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// TC-03-17
// US-03/AK9: Když je v Praze 00:30, pak se „dnešek“ počítá podle pražského dne: termín na tento pražský den neprojde, termín na
// následující pražský den projde, pokud není po uzávěrce. (zdroj: R-05/AK6)
// Tady výběr dne a rezervace na pražský zítřek v prohlížeči.
test(
  'at 00:30 in Prague the first day offered is the Prague tomorrow and a booking for it is accepted',
  { tag: ['@US-03', '@US-03/AK9', '@R-05/AK6', '@TC-03-17'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings }) => {
    const today = dayFromToday(0);
    const tomorrow = dayFromToday(1);
    await prepareDays(db, testSettings, [{ day: tomorrow }]);
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const client = newClient(testBookings);
    const booking = new BookingPage(page);
    const offer = new BookingOffer(page);

    // Steps 1 and 2: the days of the select at 00:30
    await serverClock.set(pragueInstant(today.iso, '00:30'));
    await booking.open();
    await offer.choosePlaceAndService('U nás', service.name);
    const days = await offer.dayValues();
    expect(days[0]).toBe(tomorrow.iso);
    expect(days).not.toContain(today.iso);

    // Steps 3 and 4: the Prague tomorrow is chosen, 09:00 is booked
    await offer.showOfferForDay(tomorrow.iso);
    await expect(offer.timeOption('09:00')).toBeVisible();
    await offer.chooseTime('09:00');
    await booking.fillClient(client.name, client.phone);
    await booking.submitAndWaitForReply();

    // Step 5: the confirmation and one pending booking for the Prague tomorrow 09:00
    await expect(booking.confirmation).toBeVisible();
    const stored = await testBookings.findByCustomerName(client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe('pending');
    expect(stored[0].startsOnDay).toBe(tomorrow.iso);
    expect(stored[0].startsAtTime).toBe('09:00');
  },
);

// TC-03-18
// US-03/AK9: Když je v Praze 00:30, pak se „dnešek“ počítá podle pražského dne: termín na tento pražský den neprojde, termín na
// následující pražský den projde, pokud není po uzávěrce. (zdroj: R-05/AK6)
// Tady kopie požadavku v 00:30: pražský dnešek neprojde, pražský zítřek a pražský den(90) projdou.
test(
  'at 00:30 in Prague a copy for the Prague today is refused, for tomorrow and for day 90 it is saved',
  { tag: ['@US-03', '@US-03/AK9', '@R-05/AK6', '@TC-03-18', '@core'] },
  async ({ page, request, extraHTTPHeaders, db, serverClock, testServices, testBookings, testSettings }) => {
    const today = dayFromToday(0);
    const tomorrow = dayFromToday(1);
    const dayD = dayFromToday(2);
    const day90 = dayFromToday(90);
    await prepareDays(db, testSettings, [{ day: today }, { day: tomorrow }, { day: dayD }, { day: day90 }]);
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });

    // Step 1: the booking in the browser at 12:00, its request is kept
    const copies = await firstSendAtNoon({ page, request, extraHTTPHeaders, serverClock, testBookings }, { today, dayD, service });

    // Steps 2 to 4: at 00:30 the Prague today is refused, tomorrow and day 90 are saved
    await serverClock.set(pragueInstant(today.iso, '00:30'));
    const sentToday = await copies.send(today.iso, '09:00');
    expect(copies.verdict(sentToday)).toBe('refused BOOKING_CLOSED');
    const sentTomorrow = await copies.send(tomorrow.iso, '09:00');
    expect(copies.verdict(sentTomorrow)).toBe('saved');
    const sent90 = await copies.send(day90.iso, '09:00');
    expect(copies.verdict(sent90)).toBe('saved');

    // Step 5: nothing for today, one pending booking each for tomorrow and day 90 at 09:00
    expect(await testBookings.findByCustomerName(sentToday.client.name)).toHaveLength(0);
    const storedTomorrow = await testBookings.findByCustomerName(sentTomorrow.client.name);
    expect(storedTomorrow).toHaveLength(1);
    expect(storedTomorrow[0].status).toBe('pending');
    expect(storedTomorrow[0].startsOnDay).toBe(tomorrow.iso);
    expect(storedTomorrow[0].startsAtTime).toBe('09:00');
    const stored90 = await testBookings.findByCustomerName(sent90.client.name);
    expect(stored90).toHaveLength(1);
    expect(stored90[0].status).toBe('pending');
    expect(stored90[0].startsOnDay).toBe(day90.iso);
    expect(stored90[0].startsAtTime).toBe('09:00');
  },
);
