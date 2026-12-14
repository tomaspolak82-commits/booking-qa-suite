// US-02 AK10: a day without a free time shows only the sentence "V tento den není volný termín.", with no reason and no data.
// Test cases: docs/test-cases/US-02-pracovni-doba-a-soukromi.md (TC-02-44, TC-02-45).
import { BOOKING_HEADING_TEXT, NO_FREE_TIME_TEXT, REASON_WORDS, TEST_SERVICE } from '../../data/booking-data';
import { BookingOffer } from '../../pages/booking-offer';
import { BookingPage } from '../../pages/booking-page';
import { PageContents } from '../../pages/page-contents';
import { dayAfterTomorrow } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { contentsWithout, gridTimeNeedles, scan, unofferedGridStarts, type Needle } from '../../support/exposure';
import { expect, test } from '../../support/fixtures';
import { blockNeedlesOf, dataNeedles, timeNeedlesOf, writeForeignBooking, type ForeignBooking } from '../../support/foreign';
import { uniqueName } from '../../support/services';
import { DEFAULT_RULES } from '../../support/settings';

const pad = (hour: number): string => String(hour).padStart(2, '0');
const OPENS_AT = '09:00';
const CLOSES_AT = '17:00';

// Every start of the grid of the day, 09:00 to 16:30 (the page offers none of them)
const GRID_OF_THE_DAY = unofferedGridStarts(OPENS_AT, CLOSES_AT, DEFAULT_RULES.slotIntervalMinutes, []);

// TC-02-44
// US-02/AK10: Když ve zvoleném dni není žádný volný čas, pak stránka ukáže jen větu „V tento den není volný termín“ bez důvodu a
// bez dalších údajů. (zdroj: R-12/AK2)
// Tady den zaplněný osmi rezervacemi u klienta doma od 9:00 do 17:00.
test(
  'a day full of bookings shows only the sentence, with no reason and no data of the bookings',
  { tag: ['@US-02', '@US-02/AK10', '@R-12/AK2', '@TC-02-44', '@core'] },
  async ({ page, request, baseURL, db, testServices, testBookings, testSettings }) => {
    const day = dayAfterTomorrow();
    await requireEmptyDays(db, [day.iso]);
    await testSettings.useRules();
    await testSettings.setWeekday(day.iso, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });

    // Eight pending bookings at the client's home, 09:00-10:00 to 16:00-17:00, each with data of its own
    const foreignBookings: ForeignBooking[] = [];
    for (let hour = 9; hour < 17; hour += 1) {
      foreignBookings.push(
        await writeForeignBooking(
          { testServices, testBookings },
          { isoDay: day.iso, from: `${pad(hour)}:00`, to: `${pad(hour + 1)}:00`, durationMinutes: 60, status: 'pending', place: 'client_home' },
        ),
      );
    }

    // Step 1: eight bookings with the prepared data are stored
    for (const booking of foreignBookings) {
      const stored = await testBookings.findByCustomerName(booking.data.name);
      expect(stored).toHaveLength(1);
      expect(stored[0].startsOnDay).toBe(day.iso);
    }
    expect(foreignBookings).toHaveLength(8);

    // Step 2 and 3: the client asks for the times of the day; the part of the page after the choice is the sentence and nothing else
    const contents = new PageContents(page, request, baseURL);
    contents.start();
    const booking = new BookingPage(page);
    await booking.open();
    const offer = new BookingOffer(page);
    await offer.showOffer('U nás', service.name, day.iso);
    await expect(offer.noFreeTimeSentence(NO_FREE_TIME_TEXT)).toHaveCount(1);
    expect(await offer.partAfterTheChoice()).toEqual([{ tag: 'p', text: NO_FREE_TIME_TEXT }]);
    // No other text of the section (the heading and all under it) and no label of a day names a reason
    expect(await offer.reasonWordsInSection(BOOKING_HEADING_TEXT, REASON_WORDS)).toEqual([]);
    await expect(offer.timeGroup).toHaveCount(0);
    await expect(booking.nameField).toHaveCount(0);
    await expect(booking.submitButton).toHaveCount(0);

    // Step 4 and 5: everything the browser received. Control: every content holds the client's own service.
    const { mandatory, all } = await contents.contents();
    expect(contentsWithout(mandatory, service.name), 'BLOKOVÁNO: the own service is missing in a content, a search there proves nothing').toEqual([]);

    // Assert: no data of any of the eight bookings anywhere
    expect(scan(all, foreignBookings.flatMap((foreign) => dataNeedles(foreign.data)))).toEqual([]);

    // Step 6: no time of the grid of the day, 09:00 to 16:30, in the four mandatory contents (the page offers none)
    expect(GRID_OF_THE_DAY).toHaveLength(16);
    expect(scan(mandatory, gridTimeNeedles(GRID_OF_THE_DAY))).toEqual([]);
  },
);

// TC-02-45
// US-02/AK10: Když ve zvoleném dni není žádný volný čas, pak stránka ukáže jen větu „V tento den není volný termín“ bez důvodu a
// bez dalších údajů. (zdroj: R-12/AK2)
// Tady den zaplněný blokací 08:55-13:05 a třemi rezervacemi u nás až do 16:05.
test(
  'a day full of a block and bookings shows the same sentence and nothing more',
  { tag: ['@US-02', '@US-02/AK10', '@R-12/AK2', '@TC-02-45'] },
  async ({ page, request, baseURL, db, testServices, testBookings, testBlocks, testSettings }) => {
    const day = dayAfterTomorrow();
    await requireEmptyDays(db, [day.iso]);
    await testSettings.useRules();
    await testSettings.setWeekday(day.iso, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });

    // The block, then three pending bookings at the studio, back to back: 13:05-14:05, 14:05-15:05, 15:05-16:05
    const blockId = await testBlocks.insert({ isoDay: day.iso, from: '08:55', to: '13:05' });
    const foreignBookings: ForeignBooking[] = [];
    for (const [from, to] of [
      ['13:05', '14:05'],
      ['14:05', '15:05'],
      ['15:05', '16:05'],
    ]) {
      foreignBookings.push(await writeForeignBooking({ testServices, testBookings }, { isoDay: day.iso, from, to, durationMinutes: 60, status: 'pending', place: 'studio' }));
    }
    const needles: Needle[] = foreignBookings.flatMap((foreign) => dataNeedles(foreign.data));
    for (const foreign of foreignBookings) needles.push(...(await timeNeedlesOf(testBookings, foreign)).needles);
    needles.push(...(await blockNeedlesOf(testBlocks, blockId, 'block 08:55-13:05')).needles);

    // Step 1: the block and the three bookings are stored
    expect(await testBlocks.onDay(day.iso)).toEqual([{ startsOnDay: day.iso, from: '08:55', to: '13:05' }]);
    for (const foreign of foreignBookings) expect(await testBookings.findByCustomerName(foreign.data.name)).toHaveLength(1);

    // Step 2 and 3: the part of the page after the choice is the sentence and nothing else
    const contents = new PageContents(page, request, baseURL);
    contents.start();
    const booking = new BookingPage(page);
    await booking.open();
    const offer = new BookingOffer(page);
    await offer.showOffer('U nás', service.name, day.iso);
    await expect(offer.noFreeTimeSentence(NO_FREE_TIME_TEXT)).toHaveCount(1);
    expect(await offer.partAfterTheChoice()).toEqual([{ tag: 'p', text: NO_FREE_TIME_TEXT }]);
    // No other text of the section (the heading and all under it) and no label of a day names a reason
    expect(await offer.reasonWordsInSection(BOOKING_HEADING_TEXT, REASON_WORDS)).toEqual([]);
    await expect(offer.timeGroup).toHaveCount(0);
    await expect(booking.submitButton).toHaveCount(0);

    // Step 4 and 5: everything the browser received. Control: every content holds the client's own service.
    const { mandatory, all } = await contents.contents();
    expect(contentsWithout(mandatory, service.name), 'BLOKOVÁNO: the own service is missing in a content, a search there proves nothing').toEqual([]);

    // Assert: no data and no time of the block and the bookings anywhere
    expect(scan(all, needles)).toEqual([]);

    // Step 6: no time of the grid of the day, 09:00 to 16:30, in the four mandatory contents (the page offers none)
    expect(GRID_OF_THE_DAY).toHaveLength(16);
    expect(scan(mandatory, gridTimeNeedles(GRID_OF_THE_DAY))).toEqual([]);
  },
);
