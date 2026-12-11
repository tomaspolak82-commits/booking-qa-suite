// US-02 AK15: a service longer than the working hours of the day, or a day with an all-day block, offers no time and a send for it
// is refused; a service exactly as long as the working hours is offered once.
// Test cases: docs/test-cases/US-02-pracovni-doba-a-soukromi.md (TC-02-55 to TC-02-57).
// The copies of the send (other day) are sent from outside the browser: docs/test-cases, "Odeslání mimo prohlížeč".
import { randomUUID } from 'node:crypto';
import { NO_FREE_TIME_TEXT, TEST_SERVICE } from '../../data/booking-data';
import { bookInBrowser } from '../../pages/booking-capture';
import { BookingOffer } from '../../pages/booking-offer';
import { BookingPage } from '../../pages/booking-page';
import { solvedAltcha } from '../../support/altcha';
import { clientAddressOf } from '../../support/audit';
import { newClient } from '../../support/clients';
import { dayAfterTomorrow, daysAfter } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { expect, test } from '../../support/fixtures';
import { refusedMarkers } from '../../support/replay';
import { uniqueName } from '../../support/services';

// TC-02-55
// US-02/AK15: Když je služba delší než pracovní doba dne, nebo když má den celodenní blokaci, pak se nenabídne žádný čas.
// (zdroj: R-04/AK4)
// Tady služba 90 minut ve dni s pracovní dobou 9:00–10:00: nenabídne se čas a server odmítne i ruční odeslání na 09:00.
test(
  'a service longer than the working hours of the day offers no time and a send for it is refused',
  { tag: ['@US-02', '@US-02/AK15', '@R-04/AK4', '@TC-02-55'] },
  async ({ page, request, extraHTTPHeaders, db, testServices, testBookings, testSettings }) => {
    const day = dayAfterTomorrow();
    // The open day O: the next day, another weekday than D, working hours 9:00-17:00
    const openDay = daysAfter(day, 1);
    await requireEmptyDays(db, [day.iso, openDay.iso]);
    await testSettings.useRules();
    await testSettings.setWeekday(day.iso, { closed: false, opensAt: '09:00', closesAt: '10:00' });
    await testSettings.setWeekday(openDay.iso, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE, durationMinutes: 90 });
    const client = newClient(testBookings);

    // Steps 1 and 2: the day of one hour offers nothing to a service of 90 minutes
    const offer = new BookingOffer(page);
    const booking = new BookingPage(page);
    await booking.open();
    await offer.showOffer('U nás', service.name, day.iso);
    expect(await offer.partAfterTheChoice()).toEqual([{ tag: 'p', text: NO_FREE_TIME_TEXT }]);
    await expect(offer.timeGroup).toHaveCount(0);

    // Step 3: in the browser the client books 09:00 on the open day
    const { captured } = await bookInBrowser(page, { serviceName: service.name, isoDay: openDay.iso, time: '09:00', client, clientAddress: clientAddressOf(extraHTTPHeaders) });

    // Step 4: a copy of the request for the short day, with the time 09:00
    const answer = await captured.withFields({ date: day.iso, time: '09:00', formToken: randomUUID(), altcha: await solvedAltcha(request) }).send(request);
    expect(answer.ok && /"status":"(saved|error)"/.test(answer.text), `BLOKOVÁNO: the answer is neither a saved nor a refused booking: ${answer.status} ${answer.text.slice(0, 200)}`).toBe(true);
    for (const marker of refusedMarkers('OUTSIDE_HOURS')) expect(answer.text).toContain(marker);

    // Step 5: only the booking of step 3, on the open day
    const byPhone = await testBookings.findByPhone(client.phone);
    expect(byPhone).toHaveLength(1);
    expect(byPhone[0].startsOnDay).toBe(openDay.iso);
    expect(await testBookings.findByCustomerName(client.name)).toHaveLength(1);
  },
);

// TC-02-56
// US-02/AK15: Když je služba delší než pracovní doba dne, nebo když má den celodenní blokaci, pak se nenabídne žádný čas.
// (zdroj: R-04/AK4)
// Tady hranice: služba stejně dlouhá jako pracovní doba 9:00–10:00 se nabídne právě jednou, 09:30 server odmítne.
test(
  'a service as long as the working hours is offered exactly once and a start half an hour later is refused',
  { tag: ['@US-02', '@US-02/AK15', '@R-04/AK4', '@TC-02-56'] },
  async ({ page, request, extraHTTPHeaders, db, testServices, testBookings, testSettings }) => {
    const day = dayAfterTomorrow();
    const otherDay = daysAfter(day, 7);
    await requireEmptyDays(db, [day.iso, otherDay.iso]);
    await testSettings.useRules();
    // The weekday of both days is open 9:00-10:00
    await testSettings.setWeekday(day.iso, { closed: false, opensAt: '09:00', closesAt: '10:00' });
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const client = newClient(testBookings);

    // Steps 1 and 2: exactly one time is offered
    const offer = new BookingOffer(page);
    await new BookingPage(page).open();
    await offer.showOffer('U nás', service.name, day.iso);
    await expect(offer.timeOptions).toHaveCount(1);
    expect(await offer.offeredTimes()).toEqual(['09:00']);

    // Step 3: in the browser the client books 09:00
    const { captured } = await bookInBrowser(page, { serviceName: service.name, isoDay: day.iso, time: '09:00', client, clientAddress: clientAddressOf(extraHTTPHeaders) });

    // Step 4: the booking is stored from 09:00 to 10:00
    const stored = await testBookings.findByCustomerName(client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe('pending');
    expect(stored[0].startsOnDay).toBe(day.iso);
    expect(stored[0].startsAtTime).toBe('09:00');
    expect(stored[0].endsAtTime).toBe('10:00');

    // Step 5: a copy of the request for 09:30 on the same weekday a week later (it would end at 10:30)
    const answer = await captured.withFields({ date: otherDay.iso, time: '09:30', formToken: randomUUID(), altcha: await solvedAltcha(request) }).send(request);
    expect(answer.ok && /"status":"(saved|error)"/.test(answer.text), `BLOKOVÁNO: the answer is neither a saved nor a refused booking: ${answer.status} ${answer.text.slice(0, 200)}`).toBe(true);
    for (const marker of refusedMarkers('OUTSIDE_HOURS')) expect(answer.text).toContain(marker);

    // Step 6: nothing on the other day; the client has the one booking of step 3
    const byPhone = await testBookings.findByPhone(client.phone);
    expect(byPhone).toHaveLength(1);
    expect(byPhone[0].startsOnDay).toBe(day.iso);
  },
);

// TC-02-57
// US-02/AK15: Když je služba delší než pracovní doba dne, nebo když má den celodenní blokaci, pak se nenabídne žádný čas.
// (zdroj: R-04/AK4)
// Tady den s celodenní blokací: nenabídne se čas a server odmítne i ruční odeslání na 09:00.
test(
  'a day with an all-day block offers no time and a send for it is refused',
  { tag: ['@US-02', '@US-02/AK15', '@R-04/AK4', '@TC-02-57'] },
  async ({ page, request, extraHTTPHeaders, db, testServices, testBookings, testBlocks, testSettings }) => {
    const day = dayAfterTomorrow();
    // The open day O: the next day, another weekday than D
    const openDay = daysAfter(day, 1);
    await requireEmptyDays(db, [day.iso, openDay.iso]);
    await testSettings.useRules();
    await testSettings.setWeekday(day.iso, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    await testSettings.setWeekday(openDay.iso, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    await testBlocks.insertWholeDay(day.iso);
    const client = newClient(testBookings);

    // Steps 1 and 2: the day with the all-day block offers nothing
    const offer = new BookingOffer(page);
    await new BookingPage(page).open();
    await offer.showOffer('U nás', service.name, day.iso);
    expect(await offer.partAfterTheChoice()).toEqual([{ tag: 'p', text: NO_FREE_TIME_TEXT }]);
    await expect(offer.timeGroup).toHaveCount(0);

    // Step 3: in the browser the client books 09:00 on the open day
    const { captured } = await bookInBrowser(page, { serviceName: service.name, isoDay: openDay.iso, time: '09:00', client, clientAddress: clientAddressOf(extraHTTPHeaders) });

    // Step 4: a copy of the request for the blocked day, with the time 09:00
    const answer = await captured.withFields({ date: day.iso, time: '09:00', formToken: randomUUID(), altcha: await solvedAltcha(request) }).send(request);
    expect(answer.ok && /"status":"(saved|error)"/.test(answer.text), `BLOKOVÁNO: the answer is neither a saved nor a refused booking: ${answer.status} ${answer.text.slice(0, 200)}`).toBe(true);
    for (const marker of refusedMarkers('SLOT_TAKEN')) expect(answer.text).toContain(marker);

    // Step 5: only the booking of step 3, on the open day
    const byPhone = await testBookings.findByPhone(client.phone);
    expect(byPhone).toHaveLength(1);
    expect(byPhone[0].startsOnDay).toBe(openDay.iso);
    expect(await testBookings.findByCustomerName(client.name)).toHaveLength(1);
  },
);
