// US-03 AK8: when a clock change lies between the day of sending and day 90, the select of days still offers 90 consecutive
// Prague calendar days, each once, the last being day 90 (days are counted as calendar days, not as 24 hours).
// Test cases: docs/test-cases/US-03-lhuty-pro-rezervaci.md (TC-03-21, TC-03-22).
import { TEST_SERVICE } from '../../data/booking-data';
import { BookingOffer } from '../../pages/booking-offer';
import { BookingPage } from '../../pages/booking-page';
import { nextClockChange } from '../../support/clock-days';
import { daysAfter, pragueInstant } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// TC-03-21
// US-03/AK8: Když mezi dnem odeslání a dnem „dnes + 90 dní“ leží přechod na letní nebo zimní čas, pak rezervace na den „dnes + 90 dní“
// projde a na „dnes + 91 dní“ neprojde; dny se počítají kalendářně v pražském čase, ne po 24 hodinách. (zdroj: R-05/AK4, R-05/AK6)
// Tady výběr dne přes přechod na letní čas, hodiny na dni X ve 23:30; nabídka dnů je z F-3/AK1 a z AK10 (poslední den je den(90)).
test(
  'with the summer time starting inside the 90 days, the select offers 90 consecutive days at 23:30',
  { tag: ['@US-03', '@US-03/AK8', '@F-3/AK1', '@R-05/AK6', '@TC-03-21'] },
  async ({ page, serverClock, testServices, testSettings }) => {
    const change = nextClockChange('spring');
    const dayX = daysAfter(change, -20);
    const day90 = daysAfter(dayX, 90);
    const day91 = daysAfter(dayX, 91);
    // Step 1: the clock change lies after the day X and before day 90 of that day
    expect(change.iso > dayX.iso && change.iso < day90.iso, `${change.iso} is not between ${dayX.iso} and ${day90.iso}`).toBe(true);
    await testSettings.useRules();
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const booking = new BookingPage(page);
    const offer = new BookingOffer(page);

    // Step 2: the days of the select at 23:30 of day X
    await serverClock.set(pragueInstant(dayX.iso, '23:30'));
    await booking.open();
    await offer.choosePlaceAndService('U nás', service.name);
    const days = await offer.dayValues();

    // 90 days from tomorrow of day X to day 90 of day X, and not a day more
    expect(days).toHaveLength(90);
    expect(days[0]).toBe(daysAfter(dayX, 1).iso);
    expect(days[89]).toBe(day90.iso);
    expect(days).not.toContain(day91.iso);
    // Every day once, each one calendar day (a date, not 24 hours) after the previous one, the day of the change among them
    expect(new Set(days).size).toBe(90);
    expect(days).toEqual(Array.from({ length: 90 }, (_, index) => daysAfter(dayX, index + 1).iso));
    expect(days.indexOf(change.iso)).toBe(19);
  },
);

// TC-03-22
// US-03/AK8: Když mezi dnem odeslání a dnem „dnes + 90 dní“ leží přechod na letní nebo zimní čas, pak rezervace na den „dnes + 90 dní“
// projde a na „dnes + 91 dní“ neprojde; dny se počítají kalendářně v pražském čase, ne po 24 hodinách. (zdroj: R-05/AK4, R-05/AK6)
// Tady výběr dne přes přechod na zimní čas (den přechodu má 25 hodin), hodiny na dni X ve 00:30.
test(
  'with the winter time starting inside the 90 days, the select offers 90 consecutive days at 00:30',
  { tag: ['@US-03', '@US-03/AK8', '@F-3/AK1', '@R-05/AK6', '@TC-03-22'] },
  async ({ page, serverClock, testServices, testSettings }) => {
    const change = nextClockChange('autumn');
    const dayX = daysAfter(change, -20);
    const day90 = daysAfter(dayX, 90);
    const day91 = daysAfter(dayX, 91);
    // Step 1: the clock change lies after the day X and before day 90 of that day
    expect(change.iso > dayX.iso && change.iso < day90.iso, `${change.iso} is not between ${dayX.iso} and ${day90.iso}`).toBe(true);
    await testSettings.useRules();
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const booking = new BookingPage(page);
    const offer = new BookingOffer(page);

    // Step 2: the days of the select at 00:30 of day X
    await serverClock.set(pragueInstant(dayX.iso, '00:30'));
    await booking.open();
    await offer.choosePlaceAndService('U nás', service.name);
    const days = await offer.dayValues();

    // 90 days from tomorrow of day X to day 90 of day X, and not a day more
    expect(days).toHaveLength(90);
    expect(days[0]).toBe(daysAfter(dayX, 1).iso);
    expect(days[89]).toBe(day90.iso);
    expect(days).not.toContain(day91.iso);
    // Every day once (the 25-hour day of the change is not offered twice), each one calendar day after the previous one
    expect(new Set(days).size).toBe(90);
    expect(days).toEqual(Array.from({ length: 90 }, (_, index) => daysAfter(dayX, index + 1).iso));
    expect(days.indexOf(change.iso)).toBe(19);
  },
);
