// US-03 AK4: the furthest day is today plus 90 days; the day after it is neither offered nor accepted.
// Test cases: docs/test-cases/US-03-lhuty-pro-rezervaci.md (TC-03-06, TC-03-07).
import { TEST_SERVICE } from '../../data/booking-data';
import { BookingOffer } from '../../pages/booking-offer';
import { BookingPage } from '../../pages/booking-page';
import { firstSendAtNoon } from '../../pages/booking-first-send';
import { newClient } from '../../support/clients';
import { prepareDays } from '../../support/clock-days';
import { dayFromToday, pragueInstant } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// TC-03-06
// US-03/AK4: Když klient odešle rezervaci na den „dnes + 90 dní“, pak projde; na den „dnes + 91 dní“ neprojde. (zdroj: R-05/AK4)
// Tady výběr dne (právě 90 dní, poslední den(90)) a rezervace na den(90) v prohlížeči.
test(
  'the select offers exactly 90 days and a booking for the last of them is accepted',
  { tag: ['@US-03', '@US-03/AK4', '@R-05/AK4', '@TC-03-06'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings }) => {
    const today = dayFromToday(0);
    const day90 = dayFromToday(90);
    const day91 = dayFromToday(91);
    await prepareDays(db, testSettings, [{ day: day90 }, { day: day91 }]);
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const client = newClient(testBookings);
    const booking = new BookingPage(page);
    const offer = new BookingOffer(page);

    // Step 1: the days of the select, from tomorrow to day 90 and not a day more
    await serverClock.set(pragueInstant(today.iso, '12:00'));
    await booking.open();
    await offer.choosePlaceAndService('U nás', service.name);
    const days = await offer.dayValues();
    expect(days).toHaveLength(90);
    expect(days[0]).toBe(dayFromToday(1).iso);
    expect(days[89]).toBe(day90.iso);
    expect(days).not.toContain(day91.iso);

    // Step 2: the last day can be chosen and offers 09:00
    await offer.showOfferForDay(day90.iso);
    expect(await offer.selectedDay()).toBe(day90.iso);
    await expect(offer.timeGroup).toBeVisible();
    expect(await offer.offeredTimes()).toContain('09:00');
    await offer.chooseTime('09:00');

    // Steps 3 and 4: the client sends it, the booking is stored
    await booking.fillClient(client.name, client.phone);
    await booking.submitAndWaitForReply();
    await expect(booking.confirmation).toBeVisible();
    const stored = await testBookings.findByCustomerName(client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe('pending');
    expect(stored[0].startsOnDay).toBe(day90.iso);
    expect(stored[0].startsAtTime).toBe('09:00');
  },
);

// TC-03-07
// US-03/AK4: Když klient odešle rezervaci na den „dnes + 90 dní“, pak projde; na den „dnes + 91 dní“ neprojde. (zdroj: R-05/AK4)
// Tady kopie požadavku: den(91) neprojde, den(90) (kontrolní větev) projde.
test(
  'a copy of the request for day 91 is refused as too far ahead and for day 90 it is saved',
  { tag: ['@US-03', '@US-03/AK4', '@R-05/AK4', '@TC-03-07', '@core'] },
  async ({ page, request, extraHTTPHeaders, db, serverClock, testServices, testBookings, testSettings }) => {
    const today = dayFromToday(0);
    const dayD = dayFromToday(2);
    const day90 = dayFromToday(90);
    const day91 = dayFromToday(91);
    await prepareDays(db, testSettings, [{ day: dayD }, { day: day90 }, { day: day91 }]);
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });

    // Step 1: the booking in the browser at 12:00, its request is kept
    const copies = await firstSendAtNoon({ page, request, extraHTTPHeaders, serverClock, testBookings }, { today, dayD, service });

    // Steps 2 and 3: day 91 is refused, day 90 is saved
    const tooFar = await copies.send(day91.iso, '09:00');
    expect(copies.verdict(tooFar)).toBe('refused TOO_FAR_AHEAD');
    const last = await copies.send(day90.iso, '09:00');
    expect(copies.verdict(last)).toBe('saved');

    // Step 4: nothing for day 91, one pending booking for day 90 at 09:00
    expect(await testBookings.findByCustomerName(tooFar.client.name)).toHaveLength(0);
    const stored = await testBookings.findByCustomerName(last.client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe('pending');
    expect(stored[0].startsOnDay).toBe(day90.iso);
    expect(stored[0].startsAtTime).toBe('09:00');
  },
);
