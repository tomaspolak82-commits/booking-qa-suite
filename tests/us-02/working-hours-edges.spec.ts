// US-02 AK12 and AK13: the edges of the working hours. A service must end by closing time (16:00 yes, 16:30 no for 60 minutes and
// 9:00-17:00) and may start exactly at opening time (09:00 yes, an earlier time no), in the offer and in a send.
// Test cases: docs/test-cases/US-02-pracovni-doba-a-soukromi.md (TC-02-49 to TC-02-52).
// The copies of the send (other day, other time) are sent from outside the browser: docs/test-cases, "Odeslání mimo prohlížeč".
import { randomUUID } from 'node:crypto';
import { TEST_SERVICE } from '../../data/booking-data';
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

// TC-02-49
// US-02/AK12: Když má služba délku 60 minut a pracovní doba dne je 9:00–17:00, pak začátek v 16:00 projde a začátek v 16:30 neprojde.
// (zdroj: R-04, R-04/AK1)
// Tady část o nabídce: služba A 60 minut a služba B 90 minut (hranice závisí na délce služby).
test(
  'the last offered time leaves the service ending by closing time, for a 60 and a 90 minute service',
  { tag: ['@US-02', '@US-02/AK12', '@R-04/AK1', '@TC-02-49'] },
  async ({ page, db, testServices, testSettings }) => {
    const day = dayAfterTomorrow();
    await requireEmptyDays(db, [day.iso]);
    await testSettings.useRules();
    await testSettings.setWeekday(day.iso, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const serviceA = await testServices.create({ name: uniqueName('QA masaz A'), ...TEST_SERVICE });
    const serviceB = await testServices.create({ name: uniqueName('QA masaz B'), ...TEST_SERVICE, durationMinutes: 90 });

    // Steps 1 and 2: the service of 60 minutes
    const offer = new BookingOffer(page);
    await new BookingPage(page).open();
    await offer.showOffer('U nás', serviceA.name, day.iso);
    const timesA = await offer.offeredTimes();
    expect(timesA).toContain('16:00');
    expect(timesA).not.toContain('16:30');
    expect(timesA.at(-1)).toBe('16:00');

    // Steps 3 and 4: the service of 90 minutes, the same day and place
    await offer.showOffer('U nás', serviceB.name, day.iso);
    const timesB = await offer.offeredTimes();
    expect(timesB).toContain('15:30');
    expect(timesB).not.toContain('16:00');
    expect(timesB).not.toContain('16:30');
    expect(timesB.at(-1)).toBe('15:30');
  },
);

// TC-02-50
// US-02/AK12: Když má služba délku 60 minut a pracovní doba dne je 9:00–17:00, pak začátek v 16:00 projde a začátek v 16:30 neprojde.
// (zdroj: R-04, R-04/AK1)
// Tady část o odeslání: 16:00 projde v prohlížeči, 16:30 (jiný den) pošle kopie požadavku a server ji odmítne.
test(
  'a send for 16:00 is saved from 16:00 to 17:00 and a send for 16:30 is refused as outside the working hours',
  { tag: ['@US-02', '@US-02/AK12', '@R-04/AK1', '@TC-02-50', '@core'] },
  async ({ page, request, extraHTTPHeaders, db, testServices, testBookings, testSettings }) => {
    const day = dayAfterTomorrow();
    const otherDay = daysAfter(day, 7);
    await requireEmptyDays(db, [day.iso, otherDay.iso]);
    await testSettings.useRules();
    await testSettings.setWeekday(day.iso, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const client = newClient(testBookings);

    // Step 1: in the browser the client books 16:00
    await new BookingPage(page).open();
    const { captured } = await bookInBrowser(page, { serviceName: service.name, isoDay: day.iso, time: '16:00', client, clientAddress: clientAddressOf(extraHTTPHeaders) });

    // Step 2: the booking is stored from 16:00 to 17:00
    const stored = await testBookings.findByCustomerName(client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe('pending');
    expect(stored[0].startsOnDay).toBe(day.iso);
    expect(stored[0].startsAtTime).toBe('16:00');
    expect(stored[0].endsAtTime).toBe('17:00');

    // Step 3: a copy of the request for 16:30 on the same weekday a week later (the same schedule, nothing booked)
    const answer = await captured.withFields({ date: otherDay.iso, time: '16:30', formToken: randomUUID(), altcha: await solvedAltcha(request) }).send(request);
    expect(answer.ok && /"status":"(saved|error)"/.test(answer.text), `BLOKOVÁNO: the answer is neither a saved nor a refused booking: ${answer.status} ${answer.text.slice(0, 200)}`).toBe(true);
    for (const marker of refusedMarkers('OUTSIDE_HOURS')) expect(answer.text).toContain(marker);

    // Step 4: still the one booking of step 2, nothing on the other day
    expect(await testBookings.findByCustomerName(client.name)).toHaveLength(1);
    const byPhone = await testBookings.findByPhone(client.phone);
    expect(byPhone).toHaveLength(1);
    expect(byPhone[0].startsOnDay).toBe(day.iso);
  },
);

// TC-02-51
// US-02/AK13: Když je začátek přesně v 9:00 (začátek pracovní doby), pak projde; čas před začátkem pracovní doby se nenabízí a
// odeslání na něj neprojde. (zdroj: R-04/AK2)
// Tady část o nabídce: první nabízený čas je 09:00, dřívější není.
test(
  'the offer starts exactly at opening time and offers nothing earlier',
  { tag: ['@US-02', '@US-02/AK13', '@R-04/AK2', '@TC-02-51'] },
  async ({ page, db, testServices, testSettings }) => {
    const day = dayAfterTomorrow();
    await requireEmptyDays(db, [day.iso]);
    await testSettings.useRules();
    await testSettings.setWeekday(day.iso, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });

    const offer = new BookingOffer(page);
    await new BookingPage(page).open();
    await offer.showOffer('U nás', service.name, day.iso);
    const times = await offer.offeredTimes();

    expect(times[0]).toBe('09:00');
    // "HH:MM" of the same length compares as a text in the order of the clock
    expect(times.filter((time) => time < '09:00')).toEqual([]);
  },
);

// TC-02-52
// US-02/AK13: Když je začátek přesně v 9:00 (začátek pracovní doby), pak projde; čas před začátkem pracovní doby se nenabízí a
// odeslání na něj neprojde. (zdroj: R-04/AK2)
// Tady část o odeslání: 09:00 projde v prohlížeči, 08:30 (jiný den) pošle kopie požadavku a server ji odmítne.
test(
  'a send for 09:00 is saved from 09:00 and a send for 08:30 is refused as outside the working hours',
  { tag: ['@US-02', '@US-02/AK13', '@R-04/AK2', '@TC-02-52'] },
  async ({ page, request, extraHTTPHeaders, db, testServices, testBookings, testSettings }) => {
    const day = dayAfterTomorrow();
    const otherDay = daysAfter(day, 7);
    await requireEmptyDays(db, [day.iso, otherDay.iso]);
    await testSettings.useRules();
    await testSettings.setWeekday(day.iso, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const client = newClient(testBookings);

    // Step 1: in the browser the client books 09:00
    await new BookingPage(page).open();
    const { captured } = await bookInBrowser(page, { serviceName: service.name, isoDay: day.iso, time: '09:00', client, clientAddress: clientAddressOf(extraHTTPHeaders) });

    // Step 2: the booking is stored from 09:00
    const stored = await testBookings.findByCustomerName(client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe('pending');
    expect(stored[0].startsOnDay).toBe(day.iso);
    expect(stored[0].startsAtTime).toBe('09:00');

    // Step 3: a copy of the request for 08:30 on the same weekday a week later
    const answer = await captured.withFields({ date: otherDay.iso, time: '08:30', formToken: randomUUID(), altcha: await solvedAltcha(request) }).send(request);
    expect(answer.ok && /"status":"(saved|error)"/.test(answer.text), `BLOKOVÁNO: the answer is neither a saved nor a refused booking: ${answer.status} ${answer.text.slice(0, 200)}`).toBe(true);
    for (const marker of refusedMarkers('OUTSIDE_HOURS')) expect(answer.text).toContain(marker);

    // Step 4: still the one booking of step 2, nothing on the other day
    expect(await testBookings.findByCustomerName(client.name)).toHaveLength(1);
    const byPhone = await testBookings.findByPhone(client.phone);
    expect(byPhone).toHaveLength(1);
    expect(byPhone[0].startsOnDay).toBe(day.iso);
  },
);
