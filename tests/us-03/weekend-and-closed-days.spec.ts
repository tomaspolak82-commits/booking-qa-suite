// US-03 AK5: the cutoff counts calendar days; a closed Sunday and the weekend do not move it.
// Test cases: docs/test-cases/US-03-lhuty-pro-rezervaci.md (TC-03-08, TC-03-09, TC-03-10).
import { OWNER_CONTACT_PHONE, TEST_SERVICE, errorAlertText } from '../../data/booking-data';
import { chooseTimeAndFill, showBookingOffer } from '../../pages/booking-filled-form';
import { newClient } from '../../support/clients';
import { firstWeekdayFromDayAfterTomorrow, isClockChangeDay, prepareDays, startMinute } from '../../support/clock-days';
import { daysAfter, pragueInstant } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// The first Sunday from the day after tomorrow on that is not the day of a clock change (weekday 0 = Sunday).
const plainSunday = () => firstWeekdayFromDayAfterTomorrow(0, (day) => !isClockChangeDay(day));

// TC-03-08
// US-03/AK5: Když je odeslání v neděli v 17:59 a termín je v pondělí, pak projde; v neděli v 18:00 neprojde. Víkend a zavřené dny
// uzávěrku neposouvají. (zdroj: R-05/AK7)
test(
  'a booking for Monday sent on Sunday at 17:59 is accepted although Sunday is closed',
  { tag: ['@US-03', '@US-03/AK5', '@R-05/AK7', '@TC-03-08'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings }) => {
    const sunday = plainSunday();
    const monday = daysAfter(sunday, 1);
    await prepareDays(db, testSettings, [{ day: sunday, closed: true }, { day: monday }]);
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const client = newClient(testBookings);

    // Steps 1 to 3: the form is opened on Sunday at 17:00 and filled in
    await serverClock.set(pragueInstant(sunday.iso, '17:00'));
    const { booking, offer } = await showBookingOffer(page, { serviceName: service.name, isoDay: monday.iso });
    await expect(offer.timeOption('09:00')).toBeVisible();
    await chooseTimeAndFill(booking, offer, { time: '09:00', client });

    // Steps 4 and 5: sent on Sunday at 17:59:00
    const minute = startMinute();
    await serverClock.set(pragueInstant(sunday.iso, '17:59'));
    await booking.submitAndWaitForReply();
    minute.requireHeld();

    // Step 6: the confirmation and one pending booking for Monday 09:00
    await expect(booking.confirmation).toBeVisible();
    const stored = await testBookings.findByCustomerName(client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe('pending');
    expect(stored[0].startsOnDay).toBe(monday.iso);
    expect(stored[0].startsAtTime).toBe('09:00');
  },
);

// TC-03-09
// US-03/AK5: Když je odeslání v neděli v 17:59 a termín je v pondělí, pak projde; v neděli v 18:00 neprojde. Víkend a zavřené dny
// uzávěrku neposouvají. (zdroj: R-05/AK7)
// Tady neděle v 18:00: pondělí neprojde, úterý (den po zítřku) projde. Kontrolní větev je TC-03-08.
test(
  'a booking for Monday sent on Sunday at 18:00 is refused and one for Tuesday is accepted',
  { tag: ['@US-03', '@US-03/AK5', '@R-05/AK7', '@TC-03-09'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const sunday = plainSunday();
    const monday = daysAfter(sunday, 1);
    const tuesday = daysAfter(sunday, 2);
    await prepareDays(db, testSettings, [{ day: sunday, closed: true }, { day: monday }, { day: tuesday }]);
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    // The phone the message ends with is the owner's, a value of the test (the fixture puts the original back)
    await testContact.set(OWNER_CONTACT_PHONE);
    const ownerPhone = await testContact.current();
    const first = newClient(testBookings);

    // Steps 1 to 3: the form for Monday is opened on Sunday at 17:00 and filled in
    await serverClock.set(pragueInstant(sunday.iso, '17:00'));
    const { booking, offer } = await showBookingOffer(page, { serviceName: service.name, isoDay: monday.iso });
    await expect(offer.timeOption('09:00')).toBeVisible();
    await chooseTimeAndFill(booking, offer, { time: '09:00', client: first });

    // Steps 4 and 5: sent on Sunday at 18:00:00; the whole message of the refusal and nothing stored
    const minute = startMinute();
    await serverClock.set(pragueInstant(sunday.iso, '18:00'));
    await booking.submitAndWaitForReply();
    minute.requireHeld();
    await expect(booking.errorAlert).toHaveText(errorAlertText('BOOKING_CLOSED', ownerPhone));
    expect(await testBookings.findByCustomerName(first.name)).toHaveLength(0);

    // Step 6: the page is loaded again (the clock is still on Sunday after 18:00) and the same client books Tuesday 09:00
    const second = { name: newClient(testBookings).name, phone: first.phone };
    const shown = await showBookingOffer(page, { serviceName: service.name, isoDay: tuesday.iso });
    await expect(shown.offer.timeOption('09:00')).toBeVisible();
    await chooseTimeAndFill(shown.booking, shown.offer, { time: '09:00', client: second });
    await shown.booking.submitAndWaitForReply();

    // Step 7: Tuesday is stored once, nothing on Monday
    await expect(shown.booking.confirmation).toBeVisible();
    const stored = await testBookings.findByCustomerName(second.name);
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe('pending');
    expect(stored[0].startsOnDay).toBe(tuesday.iso);
    expect(stored[0].startsAtTime).toBe('09:00');
    expect(await testBookings.findByCustomerName(first.name)).toHaveLength(0);
    expect(await testBookings.countOpenStartingAt(monday.iso, '09:00')).toBe(0);
  },
);

// TC-03-10
// US-03/AK5: Když je odeslání v neděli v 17:59 a termín je v pondělí, pak projde; v neděli v 18:00 neprojde. Víkend a zavřené dny
// uzávěrku neposouvají. (zdroj: R-05/AK7)
// Tady odeslání v pátek a v sobotu v 18:30 na pondělí po víkendu: uzávěrka pondělí je neděle 18:00, tu ani jedno nepřekročilo.
test(
  'a booking for the Monday after a weekend sent on Friday and on Saturday after 18:00 is accepted',
  { tag: ['@US-03', '@US-03/AK5', '@R-05/AK7', '@TC-03-10'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings }) => {
    // The nearest Friday from the day after tomorrow whose Sunday is not a day of a clock change
    const friday = firstWeekdayFromDayAfterTomorrow(5, (day) => !isClockChangeDay(daysAfter(day, 2)));
    const saturday = daysAfter(friday, 1);
    const sunday = daysAfter(friday, 2);
    const monday = daysAfter(friday, 3);
    await prepareDays(db, testSettings, [{ day: saturday, closed: true }, { day: sunday, closed: true }, { day: monday }]);
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const first = newClient(testBookings);
    const second = newClient(testBookings);

    // Steps 1 and 2: Friday 18:30, the page is loaded at that time and Monday 09:00 is sent
    await serverClock.set(pragueInstant(friday.iso, '18:30'));
    const fridayForm = await showBookingOffer(page, { serviceName: service.name, isoDay: monday.iso });
    await expect(fridayForm.offer.timeOption('09:00')).toBeVisible();
    await chooseTimeAndFill(fridayForm.booking, fridayForm.offer, { time: '09:00', client: first });
    await fridayForm.booking.submitAndWaitForReply();
    await expect(fridayForm.booking.confirmation).toBeVisible();

    // Steps 3 and 4: Saturday 18:30, the page is loaded again and Monday 13:00 is sent
    await serverClock.set(pragueInstant(saturday.iso, '18:30'));
    const saturdayForm = await showBookingOffer(page, { serviceName: service.name, isoDay: monday.iso });
    await expect(saturdayForm.offer.timeOption('13:00')).toBeVisible();
    await chooseTimeAndFill(saturdayForm.booking, saturdayForm.offer, { time: '13:00', client: second });
    await saturdayForm.booking.submitAndWaitForReply();
    await expect(saturdayForm.booking.confirmation).toBeVisible();

    // Step 5: one pending booking each, both on Monday
    const storedFirst = await testBookings.findByCustomerName(first.name);
    expect(storedFirst).toHaveLength(1);
    expect(storedFirst[0].status).toBe('pending');
    expect(storedFirst[0].startsOnDay).toBe(monday.iso);
    expect(storedFirst[0].startsAtTime).toBe('09:00');
    const storedSecond = await testBookings.findByCustomerName(second.name);
    expect(storedSecond).toHaveLength(1);
    expect(storedSecond[0].status).toBe('pending');
    expect(storedSecond[0].startsOnDay).toBe(monday.iso);
    expect(storedSecond[0].startsAtTime).toBe('13:00');
  },
);
