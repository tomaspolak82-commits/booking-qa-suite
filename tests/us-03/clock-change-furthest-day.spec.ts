// US-03 AK8: when a clock change lies between the day of sending and day 90, day 90 is still accepted and day 91 refused
// (days are counted as calendar days in Prague, not as 24 hours).
// Test cases: docs/test-cases/US-03-lhuty-pro-rezervaci.md (TC-03-15, TC-03-16).
import { TEST_SERVICE } from '../../data/booking-data';
import { firstSendAtNoon } from '../../pages/booking-first-send';
import { nextClockChange, prepareDays } from '../../support/clock-days';
import { dayFromToday, daysAfter, pragueInstant } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// TC-03-15
// US-03/AK8: Když mezi dnem odeslání a dnem „dnes + 90 dní“ leží přechod na letní nebo zimní čas, pak rezervace na den „dnes + 90 dní“
// projde a na „dnes + 91 dní“ neprojde; dny se počítají kalendářně v pražském čase, ne po 24 hodinách. (zdroj: R-05/AK4, R-05/AK6)
// Tady přechod na letní čas, hodiny na dni X ve 12:00 a ve 23:30.
test(
  'with the summer time starting inside the 90 days, day 90 is accepted and day 91 refused at noon and at 23:30',
  { tag: ['@US-03', '@US-03/AK8', '@R-05/AK4', '@R-05/AK6', '@TC-03-15', '@core'] },
  async ({ page, request, extraHTTPHeaders, db, serverClock, testServices, testBookings, testSettings }) => {
    const today = dayFromToday(0);
    const dayD = dayFromToday(2);
    const change = nextClockChange('spring');
    const dayX = daysAfter(change, -20);
    const day90 = daysAfter(dayX, 90);
    const day91 = daysAfter(dayX, 91);
    // The clock change lies after the day X and before day 90 of that day
    expect(change.iso > dayX.iso && change.iso < day90.iso, `${change.iso} is not between ${dayX.iso} and ${day90.iso}`).toBe(true);
    await prepareDays(db, testSettings, [{ day: dayD }, { day: day90 }, { day: day91 }]);
    // Day 91 works 00:00-24:00, so the time 00:00 is a time of the grid and of the working hours; only the cutoff can refuse it
    await testSettings.setWeekday(day91.iso, { closed: false, opensAt: '00:00', closesAt: '24:00' });
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });

    // Step 1: the booking in the browser at 12:00 of today, its request is kept
    const copies = await firstSendAtNoon({ page, request, extraHTTPHeaders, serverClock, testBookings }, { today, dayD, service });

    // Steps 2 and 3: at 12:00 of day X, day 90 is saved and day 91 refused
    await serverClock.set(pragueInstant(dayX.iso, '12:00'));
    const noon90 = await copies.send(day90.iso, '09:00');
    expect(copies.verdict(noon90)).toBe('saved');
    const noon91 = await copies.send(day91.iso, '09:00');
    expect(copies.verdict(noon91)).toBe('refused TOO_FAR_AHEAD');

    // Steps 4 to 6: at 23:30 of day X the same, and day 91 at 00:00 is refused too
    await serverClock.set(pragueInstant(dayX.iso, '23:30'));
    const evening90 = await copies.send(day90.iso, '13:00');
    expect(copies.verdict(evening90)).toBe('saved');
    const evening91 = await copies.send(day91.iso, '09:00');
    expect(copies.verdict(evening91)).toBe('refused TOO_FAR_AHEAD');
    const midnight91 = await copies.send(day91.iso, '00:00');
    expect(copies.verdict(midnight91)).toBe('refused TOO_FAR_AHEAD');

    // Step 7: two pending bookings on day 90 (09:00 and 13:00), nothing on day 91
    const storedNoon = await testBookings.findByCustomerName(noon90.client.name);
    expect(storedNoon).toHaveLength(1);
    expect(storedNoon[0].status).toBe('pending');
    expect(storedNoon[0].startsOnDay).toBe(day90.iso);
    expect(storedNoon[0].startsAtTime).toBe('09:00');
    const storedEvening = await testBookings.findByCustomerName(evening90.client.name);
    expect(storedEvening).toHaveLength(1);
    expect(storedEvening[0].status).toBe('pending');
    expect(storedEvening[0].startsOnDay).toBe(day90.iso);
    expect(storedEvening[0].startsAtTime).toBe('13:00');
    for (const refused of [noon91, evening91, midnight91]) expect(await testBookings.findByCustomerName(refused.client.name)).toHaveLength(0);
  },
);

// TC-03-16
// US-03/AK8: Když mezi dnem odeslání a dnem „dnes + 90 dní“ leží přechod na letní nebo zimní čas, pak rezervace na den „dnes + 90 dní“
// projde a na „dnes + 91 dní“ neprojde; dny se počítají kalendářně v pražském čase, ne po 24 hodinách. (zdroj: R-05/AK4, R-05/AK6)
// Tady přechod na zimní čas, hodiny na dni X ve 12:00 a ve 00:30.
test(
  'with the winter time starting inside the 90 days, day 90 is accepted and day 91 refused at noon and at 00:30',
  { tag: ['@US-03', '@US-03/AK8', '@R-05/AK4', '@R-05/AK6', '@TC-03-16'] },
  async ({ page, request, extraHTTPHeaders, db, serverClock, testServices, testBookings, testSettings }) => {
    const today = dayFromToday(0);
    const dayD = dayFromToday(2);
    const change = nextClockChange('autumn');
    const dayX = daysAfter(change, -20);
    const day90 = daysAfter(dayX, 90);
    const day91 = daysAfter(dayX, 91);
    // The clock change lies after the day X and before day 90 of that day
    expect(change.iso > dayX.iso && change.iso < day90.iso, `${change.iso} is not between ${dayX.iso} and ${day90.iso}`).toBe(true);
    await prepareDays(db, testSettings, [{ day: dayD }, { day: day90 }, { day: day91 }]);
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });

    // Step 1: the booking in the browser at 12:00 of today, its request is kept
    const copies = await firstSendAtNoon({ page, request, extraHTTPHeaders, serverClock, testBookings }, { today, dayD, service });

    // Steps 2 and 3: at 12:00 of day X, day 90 is saved and day 91 refused
    await serverClock.set(pragueInstant(dayX.iso, '12:00'));
    const noon90 = await copies.send(day90.iso, '09:00');
    expect(copies.verdict(noon90)).toBe('saved');
    const noon91 = await copies.send(day91.iso, '09:00');
    expect(copies.verdict(noon91)).toBe('refused TOO_FAR_AHEAD');

    // Steps 4 and 5: at 00:30 of day X the same
    await serverClock.set(pragueInstant(dayX.iso, '00:30'));
    const morning90 = await copies.send(day90.iso, '13:00');
    expect(copies.verdict(morning90)).toBe('saved');
    const morning91 = await copies.send(day91.iso, '09:00');
    expect(copies.verdict(morning91)).toBe('refused TOO_FAR_AHEAD');

    // Step 6: two pending bookings on day 90 (09:00 and 13:00), nothing on day 91
    const storedNoon = await testBookings.findByCustomerName(noon90.client.name);
    expect(storedNoon).toHaveLength(1);
    expect(storedNoon[0].status).toBe('pending');
    expect(storedNoon[0].startsOnDay).toBe(day90.iso);
    expect(storedNoon[0].startsAtTime).toBe('09:00');
    const storedMorning = await testBookings.findByCustomerName(morning90.client.name);
    expect(storedMorning).toHaveLength(1);
    expect(storedMorning[0].status).toBe('pending');
    expect(storedMorning[0].startsOnDay).toBe(day90.iso);
    expect(storedMorning[0].startsAtTime).toBe('13:00');
    for (const refused of [noon91, morning91]) expect(await testBookings.findByCustomerName(refused.client.name)).toHaveLength(0);
  },
);
