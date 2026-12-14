// US-03 AK6 and AK7: on the day the clock changes (last Sunday of March and of October) the cutoff of Monday is still 18:00 of Prague.
// Test cases: docs/test-cases/US-03-lhuty-pro-rezervaci.md (TC-03-11, TC-03-12, TC-03-13, TC-03-14).
import { OWNER_CONTACT_PHONE, TEST_SERVICE, errorAlertText } from '../../data/booking-data';
import { chooseTimeAndFill, showBookingOffer } from '../../pages/booking-filled-form';
import { newClient } from '../../support/clients';
import { nextClockChange, prepareDays, startMinute } from '../../support/clock-days';
import { daysAfter, pragueInstant } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// TC-03-11
// US-03/AK6: Když klient odešle rezervaci v nejbližší budoucí den přechodu na letní čas v 17:59 pražského času a cílem je pondělí,
// pak projde; v 18:00 neprojde. (zdroj: R-05/AK6)
test(
  'a booking for Monday sent at 17:59 on the day the summer time starts is accepted',
  { tag: ['@US-03', '@US-03/AK6', '@R-05/AK6', '@TC-03-11'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings }) => {
    const sunday = nextClockChange('spring');
    const monday = daysAfter(sunday, 1);
    await prepareDays(db, testSettings, [{ day: sunday, closed: true }, { day: monday }]);
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const client = newClient(testBookings);

    // Steps 1 and 2: the form for Monday is opened at 17:00 and filled in
    await serverClock.set(pragueInstant(sunday.iso, '17:00'));
    const { booking, offer } = await showBookingOffer(page, { serviceName: service.name, isoDay: monday.iso });
    await expect(offer.timeOption('09:00')).toBeVisible();
    await chooseTimeAndFill(booking, offer, { time: '09:00', client });

    // Steps 3 and 4: sent at 17:59:00
    const minute = startMinute();
    await serverClock.set(pragueInstant(sunday.iso, '17:59'));
    await booking.submitAndWaitForReply();
    minute.requireHeld();

    // Step 5: the confirmation and one pending booking for Monday 09:00
    await expect(booking.confirmation).toBeVisible();
    const stored = await testBookings.findByCustomerName(client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe('pending');
    expect(stored[0].startsOnDay).toBe(monday.iso);
    expect(stored[0].startsAtTime).toBe('09:00');
  },
);

// TC-03-12
// US-03/AK6: Když klient odešle rezervaci v nejbližší budoucí den přechodu na letní čas v 17:59 pražského času a cílem je pondělí,
// pak projde; v 18:00 neprojde. (zdroj: R-05/AK6)
// Kontrolní větev je TC-03-11: stejný den a postup, jiná minuta.
test(
  'a booking for Monday sent at 18:00 on the day the summer time starts is refused',
  { tag: ['@US-03', '@US-03/AK6', '@R-05/AK6', '@TC-03-12', '@core'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const sunday = nextClockChange('spring');
    const monday = daysAfter(sunday, 1);
    await prepareDays(db, testSettings, [{ day: sunday, closed: true }, { day: monday }]);
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    // The phone the message ends with is the owner's, a value of the test (the fixture puts the original back)
    await testContact.set(OWNER_CONTACT_PHONE);
    const ownerPhone = await testContact.current();
    const client = newClient(testBookings);

    // Steps 1 and 2: the form for Monday is opened at 17:00 and filled in
    await serverClock.set(pragueInstant(sunday.iso, '17:00'));
    const { booking, offer } = await showBookingOffer(page, { serviceName: service.name, isoDay: monday.iso });
    await expect(offer.timeOption('09:00')).toBeVisible();
    await chooseTimeAndFill(booking, offer, { time: '09:00', client });

    // Steps 3 and 4: sent at 18:00:00
    const minute = startMinute();
    await serverClock.set(pragueInstant(sunday.iso, '18:00'));
    await booking.submitAndWaitForReply();
    minute.requireHeld();

    // Step 5: the whole message of the refusal, nothing stored
    await expect(booking.errorAlert).toHaveText(errorAlertText('BOOKING_CLOSED', ownerPhone));
    expect(await testBookings.findByCustomerName(client.name)).toHaveLength(0);
  },
);

// TC-03-13
// US-03/AK7: Když klient odešle rezervaci v nejbližší budoucí den přechodu na zimní čas v 17:59 pražského času a cílem je pondělí,
// pak projde; v 18:00 neprojde. (zdroj: R-05/AK6)
test(
  'a booking for Monday sent at 17:59 on the day the winter time starts is accepted',
  { tag: ['@US-03', '@US-03/AK7', '@R-05/AK6', '@TC-03-13'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings }) => {
    const sunday = nextClockChange('autumn');
    const monday = daysAfter(sunday, 1);
    await prepareDays(db, testSettings, [{ day: sunday, closed: true }, { day: monday }]);
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const client = newClient(testBookings);

    // Steps 1 and 2: the form for Monday is opened at 17:00 and filled in
    await serverClock.set(pragueInstant(sunday.iso, '17:00'));
    const { booking, offer } = await showBookingOffer(page, { serviceName: service.name, isoDay: monday.iso });
    await expect(offer.timeOption('09:00')).toBeVisible();
    await chooseTimeAndFill(booking, offer, { time: '09:00', client });

    // Steps 3 and 4: sent at 17:59:00
    const minute = startMinute();
    await serverClock.set(pragueInstant(sunday.iso, '17:59'));
    await booking.submitAndWaitForReply();
    minute.requireHeld();

    // Step 5: the confirmation and one pending booking for Monday 09:00
    await expect(booking.confirmation).toBeVisible();
    const stored = await testBookings.findByCustomerName(client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe('pending');
    expect(stored[0].startsOnDay).toBe(monday.iso);
    expect(stored[0].startsAtTime).toBe('09:00');
  },
);

// TC-03-14
// US-03/AK7: Když klient odešle rezervaci v nejbližší budoucí den přechodu na zimní čas v 17:59 pražského času a cílem je pondělí,
// pak projde; v 18:00 neprojde. (zdroj: R-05/AK6)
// Kontrolní větev je TC-03-13: stejný den a postup, jiná minuta.
test(
  'a booking for Monday sent at 18:00 on the day the winter time starts is refused',
  { tag: ['@US-03', '@US-03/AK7', '@R-05/AK6', '@TC-03-14', '@core'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const sunday = nextClockChange('autumn');
    const monday = daysAfter(sunday, 1);
    await prepareDays(db, testSettings, [{ day: sunday, closed: true }, { day: monday }]);
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    // The phone the message ends with is the owner's, a value of the test (the fixture puts the original back)
    await testContact.set(OWNER_CONTACT_PHONE);
    const ownerPhone = await testContact.current();
    const client = newClient(testBookings);

    // Steps 1 and 2: the form for Monday is opened at 17:00 and filled in
    await serverClock.set(pragueInstant(sunday.iso, '17:00'));
    const { booking, offer } = await showBookingOffer(page, { serviceName: service.name, isoDay: monday.iso });
    await expect(offer.timeOption('09:00')).toBeVisible();
    await chooseTimeAndFill(booking, offer, { time: '09:00', client });

    // Steps 3 and 4: sent at 18:00:00
    const minute = startMinute();
    await serverClock.set(pragueInstant(sunday.iso, '18:00'));
    await booking.submitAndWaitForReply();
    minute.requireHeld();

    // Step 5: the whole message of the refusal, nothing stored
    await expect(booking.errorAlert).toHaveText(errorAlertText('BOOKING_CLOSED', ownerPhone));
    expect(await testBookings.findByCustomerName(client.name)).toHaveLength(0);
  },
);
