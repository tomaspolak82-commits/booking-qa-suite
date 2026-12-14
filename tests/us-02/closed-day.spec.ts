// US-02 AK14: a closed day offers no time, even when it has stored working hours, and a send for it is refused.
// Test cases: docs/test-cases/US-02-pracovni-doba-a-soukromi.md (TC-02-53, TC-02-54).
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

// TC-02-53
// US-02/AK14: Když je den zavřený, pak se nenabídne žádný čas. (zdroj: R-04/AK3)
// Tady zavřený den s uloženými hodinami 9:00–17:00; po otevření téhož dne se nabídne 09:00 až 16:00.
test(
  'a closed day with stored working hours offers no time, and once opened the same day offers its times',
  { tag: ['@US-02', '@US-02/AK14', '@R-04/AK3', '@TC-02-53'] },
  async ({ page, db, testServices, testSettings }) => {
    const day = dayAfterTomorrow();
    await requireEmptyDays(db, [day.iso]);
    await testSettings.useRules();
    // The weekday of the day is closed and keeps its hours 9:00-17:00
    await testSettings.setWeekday(day.iso, { closed: true, opensAt: '09:00', closesAt: '17:00' });
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });

    // Steps 1 and 2: the part of the page after the choice is the sentence, no time is offered
    const offer = new BookingOffer(page);
    await new BookingPage(page).open();
    await offer.showOffer('U nás', service.name, day.iso);
    expect(await offer.partAfterTheChoice()).toEqual([{ tag: 'p', text: NO_FREE_TIME_TEXT }]);
    await expect(offer.timeGroup).toHaveCount(0);

    // Step 3: the day is opened (the hours stay), the client asks again
    await testSettings.setWeekday(day.iso, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    await offer.showOffer('U nás', service.name, day.iso);

    // Step 4: the cause was the flag "Zavřeno": the same day now offers its times
    const times = await offer.offeredTimes();
    expect(times).toContain('09:00');
    expect(times).toContain('16:00');
  },
);

// TC-02-54
// US-02/AK14: Když je den zavřený, pak se nenabídne žádný čas. (zdroj: R-04/AK3)
// Tady odeslání na zavřený den: kopie požadavku z otevřeného dne O s dnem D a časem 09:00.
test(
  'a send for a closed day is refused as a day without work and nothing is saved on it',
  { tag: ['@US-02', '@US-02/AK14', '@R-04/AK3', '@TC-02-54', '@core'] },
  async ({ page, request, extraHTTPHeaders, db, testServices, testBookings, testSettings }) => {
    const day = dayAfterTomorrow();
    // The open day O: the next day, another weekday than D
    const openDay = daysAfter(day, 1);
    await requireEmptyDays(db, [day.iso, openDay.iso]);
    await testSettings.useRules();
    await testSettings.setWeekday(day.iso, { closed: true, opensAt: '09:00', closesAt: '17:00' });
    await testSettings.setWeekday(openDay.iso, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const client = newClient(testBookings);

    // Step 1: in the browser the client books 09:00 on the open day
    await new BookingPage(page).open();
    const { captured } = await bookInBrowser(page, { serviceName: service.name, isoDay: openDay.iso, time: '09:00', client, clientAddress: clientAddressOf(extraHTTPHeaders) });

    // Step 2: a copy of the request for the closed day, with the time that is right on an open day
    const answer = await captured.withFields({ date: day.iso, time: '09:00', formToken: randomUUID(), altcha: await solvedAltcha(request) }).send(request);
    expect(answer.ok && /"status":"(saved|error)"/.test(answer.text), `BLOKOVÁNO: the answer is neither a saved nor a refused booking: ${answer.status} ${answer.text.slice(0, 200)}`).toBe(true);
    for (const marker of refusedMarkers('DAY_CLOSED')) expect(answer.text).toContain(marker);

    // Step 3: only the booking of step 1, on the open day; nothing on the closed day
    const byName = await testBookings.findByCustomerName(client.name);
    expect(byName).toHaveLength(1);
    expect(byName[0].startsOnDay).toBe(openDay.iso);
    const byPhone = await testBookings.findByPhone(client.phone);
    expect(byPhone).toHaveLength(1);
    expect(byPhone[0].startsOnDay).toBe(openDay.iso);
  },
);
