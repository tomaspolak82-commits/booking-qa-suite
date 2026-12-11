// US-02 AK16: a day that cannot be booked (a closed day, tomorrow after the cutoff hour) can still be chosen, and the page shows only
// the sentence "V tento den není volný termín.".
// Test cases: docs/test-cases/US-02-pracovni-doba-a-soukromi.md (TC-02-58, TC-02-59).
import { BOOKING_HEADING_TEXT, NO_FREE_TIME_TEXT, REASON_WORDS, TEST_SERVICE } from '../../data/booking-data';
import { BookingOffer } from '../../pages/booking-offer';
import { BookingPage } from '../../pages/booking-page';
import { dayAfterTomorrow, dayFromToday, pragueInstant } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// TC-02-58
// US-02/AK16: Když klient vybere den, na který se rezervovat nedá (zavřený den, nebo zítřek po uzávěrce), pak se den dá zvolit a
// stránka ukáže jen větu „V tento den není volný termín“. (zdroj: R-12/AK2)
// Tady zavřený den.
test(
  'a closed day can be chosen and the page shows only the sentence',
  { tag: ['@US-02', '@US-02/AK16', '@R-12/AK2', '@TC-02-58'] },
  async ({ page, db, testServices, testSettings }) => {
    const day = dayAfterTomorrow();
    await requireEmptyDays(db, [day.iso]);
    await testSettings.useRules();
    await testSettings.setWeekday(day.iso, { closed: true, opensAt: '09:00', closesAt: '17:00' });
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });

    // Steps 1 and 2: the closed day is among the days of the select
    const booking = new BookingPage(page);
    const offer = new BookingOffer(page);
    await booking.open();
    await offer.choosePlaceAndService('U nás', service.name);
    expect(await offer.dayValues()).toContain(day.iso);

    // Step 3: the client chooses it and asks for the times
    await offer.showOfferForDay(day.iso);

    // Step 4: the day is the chosen one and the part after the choice is the sentence, no form
    expect(await offer.selectedDay()).toBe(day.iso);
    expect(await offer.partAfterTheChoice()).toEqual([{ tag: 'p', text: NO_FREE_TIME_TEXT }]);
    // "Bez důvodu": no other text of the section (the heading and all under it) and no label of a day names a reason
    expect(await offer.reasonWordsInSection(BOOKING_HEADING_TEXT, REASON_WORDS)).toEqual([]);
    await expect(offer.timeGroup).toHaveCount(0);
    await expect(booking.nameField).toHaveCount(0);
    await expect(booking.submitButton).toHaveCount(0);
  },
);

// TC-02-59
// US-02/AK16: Když klient vybere den, na který se rezervovat nedá (zavřený den, nebo zítřek po uzávěrce), pak se den dá zvolit a
// stránka ukáže jen větu „V tento den není volný termín“. (zdroj: R-12/AK2)
// Tady zítřek po uzávěrce (hodiny serveru 19:00); před uzávěrkou (17:00) tentýž zítřek nabízí čas.
test(
  'tomorrow after the cutoff hour can still be chosen and the page shows only the sentence',
  { tag: ['@US-02', '@US-02/AK16', '@R-12/AK2', '@TC-02-59'] },
  async ({ page, db, serverClock, testServices, testSettings }) => {
    const today = dayFromToday(0);
    const tomorrow = dayFromToday(1);
    await requireEmptyDays(db, [tomorrow.iso]);
    await testSettings.useRules();
    // Tomorrow may be a weekend day: its working hours are written by the test
    await testSettings.setWeekday(tomorrow.iso, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const booking = new BookingPage(page);
    const offer = new BookingOffer(page);

    // Steps 1 and 2: at 17:00 (before the cutoff at 18:00) tomorrow offers a time
    await serverClock.set(pragueInstant(today.iso, '17:00'));
    await booking.open();
    await offer.showOffer('U nás', service.name, tomorrow.iso);
    expect(await offer.offeredTimes()).toContain('09:00');

    // Steps 3 and 4: at 19:00 the page is loaded again; tomorrow is still the first day of the select
    await serverClock.set(pragueInstant(today.iso, '19:00'));
    await booking.open();
    await offer.choosePlaceAndService('U nás', service.name);
    expect((await offer.dayValues())[0]).toBe(tomorrow.iso);

    // Step 5: the client chooses tomorrow; it is the chosen day and the page shows only the sentence
    await offer.showOfferForDay(tomorrow.iso);
    expect(await offer.selectedDay()).toBe(tomorrow.iso);
    expect(await offer.partAfterTheChoice()).toEqual([{ tag: 'p', text: NO_FREE_TIME_TEXT }]);
    await expect(offer.timeGroup).toHaveCount(0);
    await expect(booking.nameField).toHaveCount(0);
  },
);
