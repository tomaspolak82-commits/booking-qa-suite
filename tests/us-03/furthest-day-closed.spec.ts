// US-03 AK10: a closed day 90 offers no time, and day 91 is not offered or accepted even when it is open.
// Test cases: docs/test-cases/US-03-lhuty-pro-rezervaci.md (TC-03-19, TC-03-20).
import { NO_FREE_TIME_TEXT, TEST_SERVICE } from '../../data/booking-data';
import { BookingOffer } from '../../pages/booking-offer';
import { BookingPage } from '../../pages/booking-page';
import { firstSendAtNoon } from '../../pages/booking-first-send';
import { prepareDays } from '../../support/clock-days';
import { dayFromToday, pragueInstant } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// TC-03-19
// US-03/AK10: Když je den „dnes + 90 dní“ zavřený, pak se nenabídne žádný čas; den „dnes + 91 dní“ se nenabídne ani tak. (zdroj: R-05/AK8)
// Věta „V tento den není volný termín.“ je z R-12/AK2; den(91) v adrese podle kódu nahradí první nabízený den (nález v docs/decisions.md).
// Zítřek test navíc otevře, aby po nahrazení stránka ukázala formulář a šlo ověřit jeho skryté pole.
test(
  'a closed day 90 offers no time and day 91 is not offered even when open',
  { tag: ['@US-03', '@US-03/AK10', '@R-05/AK8', '@TC-03-19'] },
  async ({ page, db, serverClock, testServices, testSettings }) => {
    const today = dayFromToday(0);
    const tomorrow = dayFromToday(1);
    const day90 = dayFromToday(90);
    const day91 = dayFromToday(91);
    await prepareDays(db, testSettings, [{ day: tomorrow }, { day: day90, closed: true }, { day: day91 }]);
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const booking = new BookingPage(page);
    const offer = new BookingOffer(page);

    // Step 1: the last day of the select is day 90, day 91 is not there
    await serverClock.set(pragueInstant(today.iso, '12:00'));
    await booking.open();
    await offer.choosePlaceAndService('U nás', service.name);
    const days = await offer.dayValues();
    expect(days[days.length - 1]).toBe(day90.iso);
    expect(days).not.toContain(day91.iso);

    // Step 2: the closed day 90 can be chosen, the page shows only the sentence and no time or form
    await offer.showOfferForDay(day90.iso);
    expect(await offer.selectedDay()).toBe(day90.iso);
    expect(await offer.partAfterTheChoice()).toEqual([{ tag: 'p', text: NO_FREE_TIME_TEXT }]);
    await expect(offer.timeGroup).toHaveCount(0);
    await expect(booking.nameField).toHaveCount(0);
    await expect(booking.submitButton).toHaveCount(0);

    // Steps 3 and 4: the address with day 91 does not choose it; the first offered day (tomorrow) takes its place
    await offer.openStudioOffer(service.id, day91.iso);
    const daysAgain = await offer.dayValues();
    const chosen = await offer.selectedDay();
    expect(chosen).toBe(daysAgain[0]);
    expect(chosen).toBe(tomorrow.iso);
    expect(chosen).not.toBe(day91.iso);
    await expect(offer.formDateField).toHaveValue(tomorrow.iso);
  },
);

// TC-03-20
// US-03/AK10: Když je den „dnes + 90 dní“ zavřený, pak se nenabídne žádný čas; den „dnes + 91 dní“ se nenabídne ani tak. (zdroj: R-05/AK8)
// Tady kopie požadavku: zavřený den(90) a den(91) server odmítne, po otevření den(90) kopie projde.
test(
  'a copy of the request for a closed day 90 and for day 91 is refused, and for day 90 once opened it is saved',
  { tag: ['@US-03', '@US-03/AK10', '@R-05/AK8', '@TC-03-20'] },
  async ({ page, request, extraHTTPHeaders, db, serverClock, testServices, testBookings, testSettings }) => {
    const today = dayFromToday(0);
    const dayD = dayFromToday(2);
    const day90 = dayFromToday(90);
    const day91 = dayFromToday(91);
    // Day 90 starts open: the request is kept before the day is closed
    await prepareDays(db, testSettings, [{ day: dayD }, { day: day90 }, { day: day91 }]);
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });

    // Step 1: the booking in the browser at 12:00, its request is kept
    const copies = await firstSendAtNoon({ page, request, extraHTTPHeaders, serverClock, testBookings }, { today, dayD, service });

    // Step 2: day 90 is closed (the hours stay stored), the copy for it is refused as a day without work
    await testSettings.setWeekday(day90.iso, { closed: true, opensAt: '09:00', closesAt: '17:00' });
    const closed = await copies.send(day90.iso, '09:00');
    expect(copies.verdict(closed)).toBe('refused DAY_CLOSED');

    // Step 3: day 91 is open, but too far ahead
    const tooFar = await copies.send(day91.iso, '09:00');
    expect(copies.verdict(tooFar)).toBe('refused TOO_FAR_AHEAD');

    // Step 4: day 90 is opened again and the same copy is saved
    await testSettings.setWeekday(day90.iso, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const opened = await copies.send(day90.iso, '09:00');
    expect(copies.verdict(opened)).toBe('saved');

    // Step 5: nothing from steps 2 and 3, one pending booking from step 4
    expect(await testBookings.findByCustomerName(closed.client.name)).toHaveLength(0);
    expect(await testBookings.findByCustomerName(tooFar.client.name)).toHaveLength(0);
    const stored = await testBookings.findByCustomerName(opened.client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe('pending');
    expect(stored[0].startsOnDay).toBe(day90.iso);
    expect(stored[0].startsAtTime).toBe('09:00');
  },
);
