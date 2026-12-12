// US-03 AK3 and AK4: the deadlines hold for "U vás doma" (a visit at the client's home) as they do at the studio:
// today is refused, day 91 is refused, day 90 is saved.
// Test cases: docs/test-cases/US-03-lhuty-pro-rezervaci.md (TC-03-23).
import { TEST_SERVICE, VALID_ADDRESS } from '../../data/booking-data';
import { firstSendAtNoon } from '../../pages/booking-first-send';
import { prepareDays } from '../../support/clock-days';
import { dayFromToday } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// TC-03-23
// US-03/AK3: Když klient odešle rezervaci na dnešek, pak neprojde. (zdroj: R-05/AK3)
// US-03/AK4: Když klient odešle rezervaci na den „dnes + 90 dní“, pak projde; na den „dnes + 91 dní“ neprojde. (zdroj: R-05/AK4)
// Tady místo „U vás doma“ s adresou: dnešek a den(91) neprojdou, den(90) (kontrolní větev) projde.
test(
  'for a visit at the client home today and day 91 are refused and day 90 is saved',
  { tag: ['@US-03', '@US-03/AK3', '@US-03/AK4', '@R-05/AK3', '@R-05/AK4', '@TC-03-23'] },
  async ({ page, request, extraHTTPHeaders, db, serverClock, testServices, testBookings, testSettings }) => {
    const today = dayFromToday(0);
    const dayD = dayFromToday(2);
    const day90 = dayFromToday(90);
    const day91 = dayFromToday(91);
    await prepareDays(db, testSettings, [{ day: today }, { day: dayD }, { day: day90 }, { day: day91 }]);
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });

    // Step 1: the booking in the browser at 12:00 for "U vás doma" with a valid address, its request is kept
    const copies = await firstSendAtNoon({ page, request, extraHTTPHeaders, serverClock, testBookings }, { today, dayD, service, home: { address: VALID_ADDRESS } });
    // The copies must carry the place and the address unchanged, otherwise the test would prove nothing about the visit at home
    expect(copies.capturedField('location'), 'BLOKOVÁNO: the kept request does not carry location = client_home').toBe('client_home');
    expect(copies.capturedField('address'), 'BLOKOVÁNO: the kept request does not carry the address typed into the form').toBe(VALID_ADDRESS);

    // Steps 2 to 4: today is refused, day 91 is refused, day 90 is saved (the clock stays at 12:00 of today)
    const sentToday = await copies.send(today.iso, '13:00');
    expect(copies.verdict(sentToday)).toBe('refused BOOKING_CLOSED');
    const tooFar = await copies.send(day91.iso, '09:00');
    expect(copies.verdict(tooFar)).toBe('refused TOO_FAR_AHEAD');
    const last = await copies.send(day90.iso, '09:00');
    expect(copies.verdict(last)).toBe('saved');

    // Step 5: nothing for today and for day 91, one pending booking at the client home for day 90 at 09:00
    expect(await testBookings.findByCustomerName(sentToday.client.name)).toHaveLength(0);
    expect(await testBookings.findByCustomerName(tooFar.client.name)).toHaveLength(0);
    const stored = await testBookings.findByCustomerName(last.client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe('pending');
    expect(stored[0].location).toBe('client_home');
    expect(stored[0].customerAddress).toBe(VALID_ADDRESS);
    expect(stored[0].startsOnDay).toBe(day90.iso);
    expect(stored[0].startsAtTime).toBe('09:00');
  },
);
