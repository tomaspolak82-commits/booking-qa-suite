// US-03 AK1 and AK2: tomorrow can be booked until 17:59 and not from 18:00 on (the cutoff hour).
// Test cases: docs/test-cases/US-03-lhuty-pro-rezervaci.md (TC-03-01, TC-03-02, TC-03-03).
import { OWNER_CONTACT_PHONE, TEST_SERVICE, errorAlertText } from '../../data/booking-data';
import { chooseTimeAndFill, showBookingOffer } from '../../pages/booking-filled-form';
import { firstSendAtNoon } from '../../pages/booking-first-send';
import { newClient } from '../../support/clients';
import { prepareDays, startMinute } from '../../support/clock-days';
import { dayFromToday, pragueInstant } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// TC-03-01
// US-03/AK1: Když klient dnes v 17:59 odešle rezervaci na zítřek, pak projde. (zdroj: R-05, R-05/AK1)
test(
  'a booking for tomorrow sent at 17:59 is accepted and stored as pending',
  { tag: ['@US-03', '@US-03/AK1', '@R-05/AK1', '@TC-03-01', '@core'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings }) => {
    const today = dayFromToday(0);
    const tomorrow = dayFromToday(1);
    await prepareDays(db, testSettings, [{ day: today }, { day: tomorrow }]); // today is open too: the cutoff is proven on a working day
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const client = newClient(testBookings);

    // Steps 1 to 3: the form is opened at 17:00 and filled in
    await serverClock.set(pragueInstant(today.iso, '17:00'));
    const { booking, offer } = await showBookingOffer(page, { serviceName: service.name, isoDay: tomorrow.iso });
    await expect(offer.timeOption('09:00')).toBeVisible();
    await chooseTimeAndFill(booking, offer, { time: '09:00', client });

    // Steps 4 and 5: the form is sent at 17:59:00
    const minute = startMinute();
    await serverClock.set(pragueInstant(today.iso, '17:59'));
    await booking.submitAndWaitForReply();
    minute.requireHeld();

    // Step 6: the confirmation and one pending booking for tomorrow 09:00
    await expect(booking.confirmation).toBeVisible();
    const stored = await testBookings.findByCustomerName(client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe('pending');
    expect(stored[0].startsOnDay).toBe(tomorrow.iso);
    expect(stored[0].startsAtTime).toBe('09:00');
  },
);

// TC-03-02
// US-03/AK2: Když klient dnes v 18:00 odešle rezervaci na zítřek, pak neprojde. (zdroj: R-05/AK2)
// Kontrolní větev je TC-03-01: stejný postup a den, jiná minuta odeslání.
test(
  'a booking for tomorrow sent at 18:00 is refused as closed and nothing is stored',
  { tag: ['@US-03', '@US-03/AK2', '@R-05/AK2', '@TC-03-02', '@core'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const today = dayFromToday(0);
    const tomorrow = dayFromToday(1);
    await prepareDays(db, testSettings, [{ day: today }, { day: tomorrow }]); // today is open too: the cutoff is proven on a working day
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    // The phone the message ends with is the owner's, a value of the test (the fixture puts the original back)
    await testContact.set(OWNER_CONTACT_PHONE);
    const ownerPhone = await testContact.current();
    const client = newClient(testBookings);

    // Steps 1 to 3: the form is opened at 17:00 and filled in
    await serverClock.set(pragueInstant(today.iso, '17:00'));
    const { booking, offer } = await showBookingOffer(page, { serviceName: service.name, isoDay: tomorrow.iso });
    await expect(offer.timeOption('09:00')).toBeVisible();
    await chooseTimeAndFill(booking, offer, { time: '09:00', client });

    // Steps 4 and 5: the form is sent at 18:00:00
    const minute = startMinute();
    await serverClock.set(pragueInstant(today.iso, '18:00'));
    await booking.submitAndWaitForReply();
    minute.requireHeld();

    // Step 6: the whole message of the refusal, no confirmation, nothing stored
    await expect(booking.errorAlert).toHaveText(errorAlertText('BOOKING_CLOSED', ownerPhone));
    await expect(booking.confirmation).toHaveCount(0);
    expect(await testBookings.findByCustomerName(client.name)).toHaveLength(0);
  },
);

// TC-03-03
// US-03/AK2: Když klient dnes v 18:00 odešle rezervaci na zítřek, pak neprojde. (zdroj: R-05/AK2)
// Tady kopie požadavku na zítřek v 17:59:00 (kontrolní větev, projde), v 18:01 a ve 23:55 (neprojdou).
test(
  'tomorrow is not accepted after the cutoff, neither a minute later nor in the evening',
  { tag: ['@US-03', '@US-03/AK2', '@R-05/AK2', '@TC-03-03'] },
  async ({ page, request, extraHTTPHeaders, db, serverClock, testServices, testBookings, testSettings }) => {
    const today = dayFromToday(0);
    const tomorrow = dayFromToday(1);
    const dayD = dayFromToday(2);
    await prepareDays(db, testSettings, [{ day: today }, { day: tomorrow }, { day: dayD }]); // today is open too
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });

    // Step 1: the booking in the browser at 12:00, its request is kept
    const copies = await firstSendAtNoon({ page, request, extraHTTPHeaders, serverClock, testBookings }, { today, dayD, service });

    // Step 2: at 17:59:00 tomorrow still passes
    const minute = startMinute();
    await serverClock.set(pragueInstant(today.iso, '17:59'));
    const before = await copies.send(tomorrow.iso, '09:00');
    minute.requireHeld();
    expect(copies.verdict(before)).toBe('saved');

    // Steps 3 and 4: at 18:01 and at 23:55 it does not
    await serverClock.set(pragueInstant(today.iso, '18:01'));
    const minuteAfter = await copies.send(tomorrow.iso, '10:00');
    expect(copies.verdict(minuteAfter)).toBe('refused BOOKING_CLOSED');
    await serverClock.set(pragueInstant(today.iso, '23:55'));
    const evening = await copies.send(tomorrow.iso, '11:00');
    expect(copies.verdict(evening)).toBe('refused BOOKING_CLOSED');

    // Step 5: only the booking of step 2 is stored
    const stored = await testBookings.findByCustomerName(before.client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe('pending');
    expect(stored[0].startsOnDay).toBe(tomorrow.iso);
    expect(stored[0].startsAtTime).toBe('09:00');
    expect(await testBookings.findByCustomerName(minuteAfter.client.name)).toHaveLength(0);
    expect(await testBookings.findByCustomerName(evening.client.name)).toHaveLength(0);
  },
);
