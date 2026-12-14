// US-03 AK3: today cannot be booked at any hour, and the select of days does not offer it.
// Test cases: docs/test-cases/US-03-lhuty-pro-rezervaci.md (TC-03-04, TC-03-05).
import { TEST_SERVICE } from '../../data/booking-data';
import { BookingOffer } from '../../pages/booking-offer';
import { BookingPage } from '../../pages/booking-page';
import { firstSendAtNoon } from '../../pages/booking-first-send';
import { prepareDays } from '../../support/clock-days';
import type { SentCopy } from '../../support/copies';
import { dayFromToday, pragueInstant } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// The six hours of TC-03-04 and the time of the copy sent at that hour. At 12:00, 17:59, 18:00 and 23:55 the time 13:00 is
// a time of the working hours (in the future of the day at 12:00, in the past later), so the refusal cannot come from an
// unavailable time.
const HOURS: { clock: string; time: string }[] = [
  { clock: '00:01', time: '09:00' },
  { clock: '09:00', time: '09:00' },
  { clock: '12:00', time: '13:00' },
  { clock: '17:59', time: '13:00' },
  { clock: '18:00', time: '13:00' },
  { clock: '23:55', time: '13:00' },
];

// TC-03-04
// US-03/AK3: Když klient odešle rezervaci na dnešek, pak neprojde v žádnou hodinu. (zdroj: R-05/AK3)
// Kontrolní větev: ve 12:00 projde kopie na den(2) v 13:00.
test(
  'a booking for today is refused at every hour and nothing is stored',
  { tag: ['@US-03', '@US-03/AK3', '@R-05/AK3', '@TC-03-04', '@core'] },
  async ({ page, request, extraHTTPHeaders, db, serverClock, testServices, testBookings, testSettings }) => {
    const today = dayFromToday(0);
    const dayD = dayFromToday(2);
    await prepareDays(db, testSettings, [{ day: today }, { day: dayD }]);
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });

    // Step 1: the booking in the browser at 12:00, its request is kept
    const copies = await firstSendAtNoon({ page, request, extraHTTPHeaders, serverClock, testBookings }, { today, dayD, service });

    // Step 2: a copy for today at each of the six hours
    const refused: SentCopy[] = [];
    for (const hour of HOURS) {
      await serverClock.set(pragueInstant(today.iso, hour.clock));
      const sent = await copies.send(today.iso, hour.time);
      expect(copies.verdict(sent), `copy for today at ${hour.clock}`).toBe('refused BOOKING_CLOSED');
      refused.push(sent);
    }

    // Step 3: the control, a copy for the day after tomorrow at 12:00 goes through
    await serverClock.set(pragueInstant(today.iso, '12:00'));
    const control = await copies.send(dayD.iso, '13:00');
    expect(copies.verdict(control)).toBe('saved');

    // Step 4: nothing of the six copies for today is stored, the control is stored once
    for (const sent of refused) expect(await testBookings.findByCustomerName(sent.client.name)).toHaveLength(0);
    const stored = await testBookings.findByCustomerName(control.client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe('pending');
    expect(stored[0].startsOnDay).toBe(dayD.iso);
    expect(stored[0].startsAtTime).toBe('13:00');
  },
);

// TC-03-05
// US-03/AK3: Když klient odešle rezervaci na dnešek, pak neprojde v žádnou hodinu. (zdroj: R-05/AK3)
// Tady výběr dne: dnešek se nenabídne ve 00:30, ve 12:00 ani ve 23:30 a první možnost je zítřek (F-3/AK1).
test(
  'the select of days does not offer today at any hour and starts with tomorrow',
  { tag: ['@US-03', '@US-03/AK3', '@F-3/AK1', '@TC-03-05'] },
  async ({ page, serverClock, testServices, testSettings }) => {
    const today = dayFromToday(0);
    const tomorrow = dayFromToday(1);
    await testSettings.useRules();
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const booking = new BookingPage(page);
    const offer = new BookingOffer(page);

    // Steps 1 to 4: the page is loaded again at each hour
    for (const clock of ['00:30', '12:00', '23:30']) {
      await serverClock.set(pragueInstant(today.iso, clock));
      await booking.open();
      await offer.choosePlaceAndService('U nás', service.name);
      const days = await offer.dayValues();
      expect(days[0], `first day offered at ${clock}`).toBe(tomorrow.iso);
      expect(days, `days offered at ${clock}`).not.toContain(today.iso);
    }
  },
);
