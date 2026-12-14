// US-02 AK9: the page with the offer and the answers to a send hold nothing of foreign bookings and blocks, not even hidden.
// Test cases: docs/test-cases/US-02-pracovni-doba-a-soukromi.md (TC-02-41 to TC-02-43).
// The foreign data is the same in all three: a pending booking at the client's home 11:10-12:20, a confirmed booking at the studio
// 13:25-14:35 and a block 15:25-15:55 on day D (the day after tomorrow), so the free times are 09:00, 09:30 and 16:00.
import { CHOOSE_PLACE_TEXT, TEST_SERVICE, PHONE_WITH_LETTERS } from '../../data/booking-data';
import { BookingOffer } from '../../pages/booking-offer';
import { BookingPage } from '../../pages/booking-page';
import { PageContents } from '../../pages/page-contents';
import { newClient } from '../../support/clients';
import { dayAfterTomorrow } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import {
  contentsWithout,
  contentsWithoutAny,
  gridTimeNeedles,
  needlesFoundNowhere,
  requireNoOfferedTime,
  scan,
  unofferedGridStarts,
  type Content,
} from '../../support/exposure';
import { expect, test } from '../../support/fixtures';
import { writeForeignDay } from '../../support/foreign';
import { answerTextOf, asReadFromBrowser, refusedMarkers, savedMarkers } from '../../support/replay';
import { uniqueName } from '../../support/services';
import { DEFAULT_RULES } from '../../support/settings';

const FREE_TIMES = ['09:00', '09:30', '16:00'];
const OPENS_AT = '09:00';
const CLOSES_AT = '17:00';

// TC-02-41
// US-02/AK9: Když si klient prohlíží nabídku nebo odešle rezervaci, pak stránka (včetně skrytých dat v ní) ani odpověď aplikace na
// odeslání neobsahují jméno, telefon, adresu, poznámku, službu ani čas cizí rezervace nebo blokace a obsazený čas v nich není ani
// skrytý. (zdroj: R-12, R-12/AK1)
// Tady část o stránce s nabídkou: HTML, data pro React, vykreslená stránka, data komponent a všechny odpovědi aplikace.
test(
  'the page with the offer holds no data and no time of foreign bookings and blocks, not even hidden',
  { tag: ['@US-02', '@US-02/AK9', '@R-12/AK1', '@TC-02-41', '@core'] },
  async ({ page, request, baseURL, db, testServices, testBookings, testBlocks, testSettings }) => {
    const day = dayAfterTomorrow();
    await requireEmptyDays(db, [day.iso]);
    await testSettings.useRules();
    await testSettings.setWeekday(day.iso, { closed: false, opensAt: OPENS_AT, closesAt: CLOSES_AT });
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const foreign = await writeForeignDay({ testServices, testBookings, testBlocks }, day.iso);

    // Step 1: the foreign bookings and the block are stored
    for (const booking of foreign.bookings) expect(await testBookings.findByCustomerName(booking.data.name)).toHaveLength(1);
    expect(await testBlocks.onDay(day.iso)).toEqual([{ startsOnDay: day.iso, from: '15:25', to: '15:55' }]);

    // Step 2 and 3: the client asks for the times; only the free ones are offered, and none equals a time of the foreign data
    const contents = new PageContents(page, request, baseURL);
    contents.start();
    await new BookingPage(page).open();
    const offer = new BookingOffer(page);
    await offer.showOffer('U nás', service.name, day.iso);
    const times = await offer.offeredTimes();
    expect(times).toEqual(FREE_TIMES);
    requireNoOfferedTime(times, foreign.instantsMs);

    // Step 4 and 5: everything the browser received. Control: every content holds an offered time and the client's own service.
    const { mandatory, all } = await contents.contents();
    expect(contentsWithout(mandatory, FREE_TIMES[1]), 'BLOKOVÁNO: an offered time is missing in a content, a search there proves nothing').toEqual([]);
    expect(contentsWithout(mandatory, service.name), 'BLOKOVÁNO: the own service is missing in a content, a search there proves nothing').toEqual([]);
    // Control for step 6: an offered time is found in every content, written the way the searched times are (value="..", "..", \"..\")
    expect(contentsWithoutAny(mandatory, gridTimeNeedles([FREE_TIMES[1]])), 'BLOKOVÁNO: an offered time is not found in a content in any written form, a search there proves nothing').toEqual([]);
    expect(needlesFoundNowhere(mandatory, gridTimeNeedles([FREE_TIMES[1]])), 'BLOKOVÁNO: an offered time is written in a form that is nowhere, a search for it proves nothing').toEqual([]);

    // Assert: no data and no time of the foreign bookings and the block anywhere
    expect(scan(all, foreign.needles)).toEqual([]);

    // Step 6: no time of the grid that the page does not offer is in the four mandatory contents (the occupied ones are not hidden there)
    const unoffered = unofferedGridStarts(OPENS_AT, CLOSES_AT, DEFAULT_RULES.slotIntervalMinutes, times);
    expect(unoffered).toEqual(['10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:30']);
    expect(scan(mandatory, gridTimeNeedles(unoffered))).toEqual([]);
  },
);

// TC-02-42
// US-02/AK9: Když si klient prohlíží nabídku nebo odešle rezervaci, pak stránka (včetně skrytých dat v ní) ani odpověď aplikace na
// odeslání neobsahují jméno, telefon, adresu, poznámku, službu ani čas cizí rezervace nebo blokace a obsazený čas v nich není ani
// skrytý. (zdroj: R-12, R-12/AK1)
// Tady část o stránce bez zvoleného místa: ani volné časy, které by se nabízely po zvolení místa.
test(
  'the page opened without a chosen place holds no free times and no foreign data',
  { tag: ['@US-02', '@US-02/AK9', '@R-12/AK1', '@TC-02-42'] },
  async ({ page, request, baseURL, db, testServices, testBookings, testBlocks, testSettings }) => {
    const day = dayAfterTomorrow();
    await requireEmptyDays(db, [day.iso]);
    await testSettings.useRules();
    await testSettings.setWeekday(day.iso, { closed: false, opensAt: OPENS_AT, closesAt: CLOSES_AT });
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const foreign = await writeForeignDay({ testServices, testBookings, testBlocks }, day.iso);
    requireNoOfferedTime(FREE_TIMES, foreign.instantsMs);

    // The times a place would bring, written the three ways they could appear: as the value of a radio, as a string of the data
    // of components and as the same string escaped inside the script of the HTML.
    const offeredAfterChoosingPlace = gridTimeNeedles(FREE_TIMES);

    // Steps 1 and 2: the page opened by a link with the service and the day and without a place
    const contents = new PageContents(page, request, baseURL);
    contents.start();
    const offer = new BookingOffer(page);
    await offer.openWithoutPlace(service.id, day.iso);
    const booking = new BookingPage(page);

    // The page asks for the place and shows neither the times nor the form
    await expect(offer.choosePlaceSentence(CHOOSE_PLACE_TEXT)).toBeVisible();
    await expect(offer.timeGroup).toHaveCount(0);
    await expect(booking.submitButton).toHaveCount(0);

    // Step 3: everything the browser received. Control: every content holds the own service and the request for the place.
    const { mandatory, all } = await contents.contents();
    expect(contentsWithout(mandatory, service.name), 'BLOKOVÁNO: the own service is missing in a content, a search there proves nothing').toEqual([]);
    expect(contentsWithout(mandatory, CHOOSE_PLACE_TEXT), 'BLOKOVÁNO: the request for the place is missing in a content, a search there proves nothing').toEqual([]);

    // Assert: no foreign data, no foreign time and no free time of the day anywhere
    expect(scan(all, [...foreign.needles, ...offeredAfterChoosingPlace])).toEqual([]);
  },
);

// TC-02-43
// US-02/AK9: Když si klient prohlíží nabídku nebo odešle rezervaci, pak stránka (včetně skrytých dat v ní) ani odpověď aplikace na
// odeslání neobsahují jméno, telefon, adresu, poznámku, službu ani čas cizí rezervace nebo blokace a obsazený čas v nich není ani
// skrytý. (zdroj: R-12, R-12/AK1)
// Tady část o odpovědi na odeslání: odmítnuté (neplatný telefon) i uložené.
test(
  'the answers to a refused send and to a saved send hold no data and no time of foreign bookings and blocks',
  { tag: ['@US-02', '@US-02/AK9', '@R-12/AK1', '@TC-02-43', '@core'] },
  async ({ page, db, testServices, testBookings, testBlocks, testSettings }) => {
    const day = dayAfterTomorrow();
    await requireEmptyDays(db, [day.iso]);
    await testSettings.useRules();
    await testSettings.setWeekday(day.iso, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const foreign = await writeForeignDay({ testServices, testBookings, testBlocks }, day.iso);
    const client = newClient(testBookings);

    // Step 1: the client chooses the first offered time (the own time is not searched: the answer returns what the client sent)
    const booking = new BookingPage(page);
    const offer = new BookingOffer(page);
    await booking.open();
    await offer.showOffer('U nás', service.name, day.iso);
    const times = await offer.offeredTimes();
    expect(times).toEqual(FREE_TIMES);
    requireNoOfferedTime(times, foreign.instantsMs);
    await offer.chooseTime(times[0]);

    // Step 2: a phone with letters, the answer is a refusal
    await booking.fillClient(client.name, PHONE_WITH_LETTERS);
    const refusedRequest = await booking.submitCapturingRequest();
    await expect(booking.errorAlert).toBeVisible();
    const refusedAnswer = await answerTextOf(refusedRequest);

    // Step 3: the right phone, the answer is the saved booking
    await booking.fillPhone(client.phone);
    const savedRequest = await booking.submitCapturingRequest();
    await expect(booking.confirmationHeading).toBeVisible();
    const savedAnswer = await answerTextOf(savedRequest);

    // Control: both answers carry the client's own name, so a search in them can find something that is there
    const answers: Content[] = [
      { name: 'answer to the refused send', text: refusedAnswer },
      { name: 'answer to the saved send', text: savedAnswer },
    ];
    expect(contentsWithout(answers, client.name), 'BLOKOVÁNO: an answer does not carry the client name, a search there proves nothing').toEqual([]);

    // Step 4, assert: no foreign data and no foreign time in either answer
    expect(scan(answers, foreign.needles)).toEqual([]);

    // The answers are what they should be: a refusal by the check of the phone, and the saved booking
    for (const marker of refusedMarkers('INVALID_PHONE')) expect(refusedAnswer).toContain(marker);
    // (the saved answer carries the state, the service, the client's name and the client's phone; the term is not known here)
    for (const marker of savedMarkers({ service: service.name, name: client.name, phone: client.phone })) {
      expect(savedAnswer).toContain(asReadFromBrowser(marker));
    }

    // Step 5: one booking of the client, waiting for confirmation
    const stored = await testBookings.findByCustomerName(client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe('pending');
    expect(stored[0].startsOnDay).toBe(day.iso);
    expect(stored[0].startsAtTime).toBe('09:00');
  },
);
