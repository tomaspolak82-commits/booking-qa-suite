// US-02 AK11: a send for a time that became taken or unavailable after the form was shown is refused with a message that holds
// no data of the foreign booking or block.
// Test cases: docs/test-cases/US-02-pracovni-doba-a-soukromi.md (TC-02-46 to TC-02-48).
import type { Page } from '@playwright/test';
import { ERROR_CONTACT_TEXT, errorAlertText, OWNER_CONTACT_PHONE, TEST_SERVICE } from '../../data/booking-data';
import { BookingOffer } from '../../pages/booking-offer';
import { BookingPage } from '../../pages/booking-page';
import { newClient } from '../../support/clients';
import { dayAfterTomorrow } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { contentsWithout, instantNeedles, requireNoOfferedTime, scan, type Content } from '../../support/exposure';
import { expect, test } from '../../support/fixtures';
import { blockNeedlesOf, dataNeedles, timeNeedlesOf, writeForeignBooking } from '../../support/foreign';
import { answerTextOf, refusedMarkers } from '../../support/replay';
import { uniqueName } from '../../support/services';

// What the client has after a refused send: the message, the whole page and the answer of the server.
async function afterRefusal(page: Page, booking: BookingPage, answer: string): Promise<Content[]> {
  return [
    { name: 'message (alert)', text: (await booking.errorAlert.textContent()) ?? '' },
    { name: 'page', text: await page.content() },
    { name: 'answer of the server', text: answer },
  ];
}

// TC-02-46
// US-02/AK11: Když klient odešle rezervaci na čas, který je mezitím obsazený nebo nedostupný, pak hláška neobsahuje žádné údaje
// cizí rezervace ani blokace. (zdroj: R-12/AK2)
// Tady čas obsazený mezitím čekající rezervací u klienta doma, která končí mimo mřížku (10:10).
test(
  'a time taken by a pending booking meanwhile is refused with a message that holds no data of that booking',
  { tag: ['@US-02', '@US-02/AK11', '@R-12/AK2', '@TC-02-46', '@core'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    const day = dayAfterTomorrow();
    await requireEmptyDays(db, [day.iso]);
    await testSettings.useRules();
    await testSettings.setWeekday(day.iso, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const client = newClient(testBookings);
    // The phone the message ends with is the owner's, a value of the test (the fixture puts the original back)
    await testContact.set(OWNER_CONTACT_PHONE);
    const ownerPhone = await testContact.current();
    expect(ownerPhone).toBe(OWNER_CONTACT_PHONE);

    // Step 1: the client shows the form and chooses 09:00
    const booking = new BookingPage(page);
    const offer = new BookingOffer(page);
    await booking.open();
    await offer.showOffer('U nás', service.name, day.iso);
    const times = await offer.offeredTimes();
    expect(times[0]).toBe('09:00');
    await offer.chooseTime('09:00');

    // Step 2: somebody else takes the time meanwhile: a pending booking at the client's home 09:00-10:10 (70 minutes)
    const foreign = await writeForeignBooking({ testServices, testBookings }, { isoDay: day.iso, from: '09:00', to: '10:10', durationMinutes: 70, status: 'pending', place: 'client_home' });
    // Searched: the data of that booking and its end. The start is the time the client sent himself and the answer returns it.
    const { endsAtMs } = await testBookings.instantsOf(foreign.bookingId);
    const needles = [...dataNeedles(foreign.data), ...instantNeedles('booking 09:00-10:10 end', endsAtMs)];
    requireNoOfferedTime(times, [endsAtMs]);

    // Step 3: the client sends the form
    await booking.fillClient(client.name, client.phone);
    const sentRequest = await booking.submitCapturingRequest();
    await expect(booking.errorAlert).toBeVisible();
    const answer = await answerTextOf(sentRequest);

    // Step 4: control (the message, the page and the answer hold something that is surely there), then no foreign data
    const received = await afterRefusal(page, booking, answer);
    expect(contentsWithout(received.slice(0, 1), ERROR_CONTACT_TEXT), 'BLOKOVÁNO: the message is not the known one, a search there proves nothing').toEqual([]);
    expect(contentsWithout(received.slice(1), client.name), 'BLOKOVÁNO: the client name is missing, a search there proves nothing').toEqual([]);
    expect(scan(received, needles)).toEqual([]);

    // The message and the answer are the refusal of a taken time: the whole text of the alert (the text of SLOT_TAKEN, the call for a phone call and the owner's phone)
    await expect(booking.errorAlert).toHaveText(errorAlertText('SLOT_TAKEN', ownerPhone));
    for (const marker of refusedMarkers('SLOT_TAKEN')) expect(answer).toContain(marker);

    // Step 5: nothing of the client is stored, the foreign booking is
    expect(await testBookings.findByCustomerName(client.name)).toHaveLength(0);
    expect(await testBookings.findByPhone(client.phone)).toHaveLength(0);
    expect(await testBookings.findByCustomerName(foreign.data.name)).toHaveLength(1);
  },
);

// TC-02-47
// US-02/AK11: Když klient odešle rezervaci na čas, který je mezitím obsazený nebo nedostupný, pak hláška neobsahuje žádné údaje
// cizí rezervace ani blokace. (zdroj: R-12/AK2)
// Tady čas obsazený mezitím blokací 08:50-09:25; po jejím smazání tatáž rezervace projde, takže příčinou byla blokace.
test(
  'a time blocked meanwhile is refused with a message that holds no data of the block, and without the block the same booking is saved',
  { tag: ['@US-02', '@US-02/AK11', '@R-12/AK2', '@TC-02-47'] },
  async ({ page, db, testServices, testBookings, testBlocks, testSettings, testContact }) => {
    const day = dayAfterTomorrow();
    await requireEmptyDays(db, [day.iso]);
    await testSettings.useRules();
    await testSettings.setWeekday(day.iso, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const client = newClient(testBookings);
    // The phone the message ends with is the owner's, a value of the test (the fixture puts the original back)
    await testContact.set(OWNER_CONTACT_PHONE);
    const ownerPhone = await testContact.current();
    expect(ownerPhone).toBe(OWNER_CONTACT_PHONE);

    // Step 1: the client shows the form and chooses 09:00
    const booking = new BookingPage(page);
    const offer = new BookingOffer(page);
    await booking.open();
    await offer.showOffer('U nás', service.name, day.iso);
    const times = await offer.offeredTimes();
    expect(times[0]).toBe('09:00');
    await offer.chooseTime('09:00');

    // Step 2: the owner blocks 08:50-09:25 meanwhile (both times off the grid)
    const blockId = await testBlocks.insert({ isoDay: day.iso, from: '08:50', to: '09:25' });
    const block = await blockNeedlesOf(testBlocks, blockId, 'block 08:50-09:25');
    requireNoOfferedTime(times, block.instantsMs);

    // Step 3: the client sends the form
    await booking.fillClient(client.name, client.phone);
    const sentRequest = await booking.submitCapturingRequest();
    await expect(booking.errorAlert).toBeVisible();
    const answer = await answerTextOf(sentRequest);

    // Step 4: control, then no time of the block in the message, the page and the answer
    const received = await afterRefusal(page, booking, answer);
    expect(contentsWithout(received.slice(0, 1), ERROR_CONTACT_TEXT), 'BLOKOVÁNO: the message is not the known one, a search there proves nothing').toEqual([]);
    expect(contentsWithout(received.slice(1), client.name), 'BLOKOVÁNO: the client name is missing, a search there proves nothing').toEqual([]);
    expect(scan(received, block.needles)).toEqual([]);

    // The message and the answer are the refusal of a taken time: the whole text of the alert (the text of SLOT_TAKEN, the call for a phone call and the owner's phone)
    await expect(booking.errorAlert).toHaveText(errorAlertText('SLOT_TAKEN', ownerPhone));
    for (const marker of refusedMarkers('SLOT_TAKEN')) expect(answer).toContain(marker);

    // Step 5: nothing of the client is stored
    expect(await testBookings.findByCustomerName(client.name)).toHaveLength(0);

    // Step 6: the block is removed; a new page (the solution of the check against robots was spent by the refusal) and the same
    // client, time and phone are sent again
    await testBlocks.remove(blockId);
    await booking.open();
    await offer.showOffer('U nás', service.name, day.iso);
    await offer.chooseTime('09:00');
    await booking.fillClient(client.name, client.phone);
    await booking.submitCapturingRequest();
    await expect(booking.confirmationHeading).toBeVisible();

    // Step 7: now the booking is stored, waiting for confirmation
    const stored = await testBookings.findByCustomerName(client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe('pending');
    expect(stored[0].startsOnDay).toBe(day.iso);
    expect(stored[0].startsAtTime).toBe('09:00');
  },
);

// TC-02-48
// US-02/AK11: Když klient odešle rezervaci na čas, který je mezitím obsazený nebo nedostupný, pak hláška neobsahuje žádné údaje
// cizí rezervace ani blokace. (zdroj: R-12/AK2)
// Tady den zavřený mezitím (příznak „Zavřeno“), s cizí rezervací 11:10-12:20 ve stejném dni.
test(
  'a day closed meanwhile is refused with a message that holds no data of the booking of that day',
  { tag: ['@US-02', '@US-02/AK11', '@R-12/AK2', '@TC-02-48'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    const day = dayAfterTomorrow();
    await requireEmptyDays(db, [day.iso]);
    await testSettings.useRules();
    await testSettings.setWeekday(day.iso, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    // The phone the message ends with is the owner's, a value of the test (the fixture puts the original back)
    await testContact.set(OWNER_CONTACT_PHONE);
    const ownerPhone = await testContact.current();
    expect(ownerPhone).toBe(OWNER_CONTACT_PHONE);
    const foreign = await writeForeignBooking({ testServices, testBookings }, { isoDay: day.iso, from: '11:10', to: '12:20', durationMinutes: 70, status: 'pending', place: 'client_home' });
    const foreignTimes = await timeNeedlesOf(testBookings, foreign);
    const needles = [...dataNeedles(foreign.data), ...foreignTimes.needles];
    const client = newClient(testBookings);

    // Step 1: the client shows the form and chooses the first offered time
    const booking = new BookingPage(page);
    const offer = new BookingOffer(page);
    await booking.open();
    await offer.showOffer('U nás', service.name, day.iso);
    const times = await offer.offeredTimes();
    requireNoOfferedTime(times, foreignTimes.instantsMs);
    await offer.chooseTime(times[0]);

    // Step 2: the owner closes the weekday of the day meanwhile (the hours stay stored)
    await testSettings.setWeekday(day.iso, { closed: true, opensAt: '09:00', closesAt: '17:00' });

    // Step 3: the client sends the form
    await booking.fillClient(client.name, client.phone);
    const sentRequest = await booking.submitCapturingRequest();
    await expect(booking.errorAlert).toBeVisible();
    const answer = await answerTextOf(sentRequest);

    // Step 4: control, then no data of the foreign booking in the message, the page and the answer
    const received = await afterRefusal(page, booking, answer);
    expect(contentsWithout(received.slice(0, 1), ERROR_CONTACT_TEXT), 'BLOKOVÁNO: the message is not the known one, a search there proves nothing').toEqual([]);
    expect(contentsWithout(received.slice(1), client.name), 'BLOKOVÁNO: the client name is missing, a search there proves nothing').toEqual([]);
    expect(scan(received, needles)).toEqual([]);

    // The message and the answer are the refusal of a closed day: the whole text of the alert (the text of DAY_CLOSED, the call for a phone call and the owner's phone)
    await expect(booking.errorAlert).toHaveText(errorAlertText('DAY_CLOSED', ownerPhone));
    for (const marker of refusedMarkers('DAY_CLOSED')) expect(answer).toContain(marker);

    // Step 5: nothing of the client is stored
    expect(await testBookings.findByCustomerName(client.name)).toHaveLength(0);
  },
);
