// US-09 AK9: the week shows all three states (colour and text) and the blocks, also a block over more than one day and a block
// of a whole day; a cancelled booking is shown even when another booking took its time.
// Test cases: docs/test-cases/US-09-prehled-rezervaci.md (TC-09-18, TC-09-19, TC-09-20, TC-09-31).
import { overviewTexts } from '../../data/overview';
import { pragueInstant } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { expectStatusesTold } from '../../support/overview-checks';
import { addBooking, insertSpanningBlock, requireNothingForeign, rowsTouching, statusOf, utcTimesOfBlock } from '../../support/overview-data';
import { addDays, weekOf } from '../../support/overview-days';
import { startOverview } from '../../support/overview-session';

// An instant as UTC wall clock "YYYY-MM-DD HH:MM", the form the database check reads.
const utcText = (instant: Date): string => instant.toISOString().slice(0, 16).replace('T', ' ');

const blockedText = (what: string): string => `${overviewTexts.blocked} ${what}`;

// TC-09-18
// US-09/AK9: Když jsou v zobrazeném týdnu rezervace ve stavech čeká na potvrzení, potvrzená a zrušená a také blokace, pak přehled ukáže všechny tři stavy (barvou i textem) i blokace. (zdroj: M-2/AK3)
test(
  'the week shows pending, confirmed and cancelled bookings by colour and text, and a block',
  { tag: ['@US-09', '@US-09/AK9', '@M-2/AK3', '@TC-09-18'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testBookings, testBlocks }) => {
    // Arrange: AA pending, AB confirmed, AC cancelled in three days of the week, a block on the fourth; no other block in the week
    const { overview, service, d0 } = await startOverview({ page, db, ownerPassword, testOwner, serverClock, testServices });
    const week = weekOf(d0);
    await requireNothingForeign(db, week[0], week[6], 'cizí blokace v týdnu');
    const aa = await addBooking(testBookings, service, { isoDay: week[0], from: '09:00', to: '10:00', status: 'pending' });
    const ab = await addBooking(testBookings, service, { isoDay: week[1], from: '09:00', to: '10:00', status: 'confirmed' });
    const ac = await addBooking(testBookings, service, { isoDay: week[2], from: '09:00', to: '10:00', status: 'cancelled' });
    await testBlocks.insert({ isoDay: week[3], from: '12:00', to: '13:00' });

    // Act
    expect(await overview.open('/sprava')).toBe(200);
    await overview.expectDays(week);

    // Assert: each booking in its own day with its status as text and three different colours
    await expect(overview.bookingRowIn(week[0], aa.name)).toHaveCount(1);
    await expect(overview.bookingRowIn(week[1], ab.name)).toHaveCount(1);
    await expect(overview.bookingRowIn(week[2], ac.name)).toHaveCount(1);
    const pending = await overview.statusFacts(aa.name);
    const confirmed = await overview.statusFacts(ab.name);
    const cancelled = await overview.statusFacts(ac.name);
    expect(pending.text).toBe(overviewTexts.status.pending);
    expect(confirmed.text).toBe(overviewTexts.status.confirmed);
    expect(cancelled.text).toBe(overviewTexts.status.cancelled);
    expectStatusesTold({ pending, confirmed, cancelled }, 'week');

    // Assert: the block is a block row of its own day only, with the time; it is not among the rows of bookings (exactly the three own)
    for (const [index, isoDay] of week.entries()) {
      expect(await overview.blockTextsIn(isoDay), `blocks of ${isoDay}`).toEqual(index === 3 ? [blockedText('12:00–13:00')] : []);
    }
    await expect(overview.bookingRows).toHaveCount(3);
    await expect(overview.bookingStatus(aa.name)).toHaveCount(1);

    // Assert: the database
    expect(await Promise.all([aa, ab, ac].map((booking) => statusOf(db, booking.id)))).toEqual(['pending', 'confirmed', 'cancelled']);
    expect(await testBlocks.onDay(week[3])).toEqual([{ startsOnDay: week[3], from: '12:00', to: '13:00' }]);
  },
);

// TC-09-19
// US-09/AK9: ... pak přehled ukáže ... i blokace. (zdroj: M-2/AK3)
// Hraniční případ: blokace přes dvě půlnoci je i v prostředním dni, blokace na celý den jen v jednom.
test(
  'a block over two midnights is in the middle day too, a block of a whole day only in its own day',
  { tag: ['@US-09', '@US-09/AK9', '@M-2/AK3', '@TC-09-19'] },
  async ({ page, context, db, ownerPassword, testOwner, serverClock, testServices, testBlocks }) => {
    // Arrange: BM from D+1 22:00 to D+3 08:00 (written into the table only: the application never makes such a block), BN the whole Sunday
    const { overview, d0 } = await startOverview({ page, db, ownerPassword, testOwner, serverClock, testServices });
    const week = weekOf(d0);
    const nextWeek = weekOf(addDays(d0, 7));
    await requireNothingForeign(db, week[0], nextWeek[6], 'cizí blokace v týdnu');
    const bm = await insertSpanningBlock(db, testOwner, { fromDay: week[1], from: '22:00', toDay: week[3], to: '08:00' });
    const bn = await testBlocks.insertWholeDay(week[6]);

    // Act and assert: the blocks of every day of the shown week
    expect(await overview.open('/sprava')).toBe(200);
    await overview.expectDays(week);
    const spanning = [blockedText('22:00–08:00')];
    const wholeDay = [blockedText(overviewTexts.wholeDay)];
    const expectedByDay = [[], spanning, spanning, spanning, [], [], wholeDay];
    for (const [index, isoDay] of week.entries()) {
      expect(await overview.blockTextsIn(isoDay), `blocks of ${isoDay}`).toEqual(expectedByDay[index]);
    }

    // Act and assert: the next week, the Monday after the Sunday of BN included, has none of them
    await overview.follow(overviewTexts.links.nextWeek, { view: 'tyden', day: nextWeek[0], days: nextWeek });
    for (const isoDay of nextWeek) expect(await overview.blockTextsIn(isoDay), `blocks of ${isoDay}`).toEqual([]);
    await overview.expectFullLoads(context);

    // Assert: the database holds exactly the two blocks, with the stored times (UTC) of the Prague times chosen
    expect(await rowsTouching(db, week[0], addDays(nextWeek[6], 1))).toHaveLength(2);
    expect(await utcTimesOfBlock(db, bm)).toEqual({ starts: utcText(pragueInstant(week[1], '22:00')), ends: utcText(pragueInstant(week[3], '08:00')) });
    expect(await utcTimesOfBlock(db, bn)).toEqual({ starts: utcText(pragueInstant(week[6], '00:00')), ends: utcText(pragueInstant(nextWeek[0], '00:00')) });
  },
);

// TC-09-20
// US-09/AK9: ... pak přehled ukáže všechny tři stavy (barvou i textem) ... (zdroj: M-2/AK3)
// Hraniční případ: zrušená rezervace se ukáže i tehdy, když její čas obsadila jiná rezervace.
test(
  'a cancelled booking is shown even when another booking took its time',
  { tag: ['@US-09', '@US-09/AK9', '@M-2/AK3', '@TC-09-20'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testBookings }) => {
    // Arrange: AD cancelled and AE confirmed at the same time of the same day (the table lets a cancelled one overlap)
    const { overview, service, d0 } = await startOverview({ page, db, ownerPassword, testOwner, serverClock, testServices });
    const day = addDays(d0, 1);
    const ad = await addBooking(testBookings, service, { isoDay: day, from: '10:00', to: '11:00', status: 'cancelled' });
    const ae = await addBooking(testBookings, service, { isoDay: day, from: '10:00', to: '11:00', status: 'confirmed' });

    // Act
    expect(await overview.open('/sprava')).toBe(200);
    await overview.expectDays(weekOf(d0));

    // Assert: both rows are in the day, AD cancelled without the button, AE confirmed; neither is in the bar
    await expect(overview.bookingRowIn(day, ad.name)).toHaveCount(1);
    await expect(overview.bookingRowIn(day, ae.name)).toHaveCount(1);
    await expect(overview.bookingStatus(ad.name)).toHaveText(overviewTexts.status.cancelled);
    await expect(overview.bookingStatus(ae.name)).toHaveText(overviewTexts.status.confirmed);
    await expect(overview.confirmInDay(ad.name)).toHaveCount(0);
    await expect(overview.pendingRow(ad.name)).toHaveCount(0);
    await expect(overview.pendingRow(ae.name)).toHaveCount(0);
    expect(await statusOf(db, ad.id)).toBe('cancelled');
    expect(await statusOf(db, ae.id)).toBe('confirmed');
  },
);

// TC-09-31
// US-09/AK9: Když jsou v zobrazeném týdnu rezervace ... a také blokace, pak přehled ukáže rezervace i blokace. (zdroj: M-2/AK3)
// Hraniční případ: blokace z předchozího týdne a blokace nad rezervací se ukážou spolu s rezervací ve stejném dni.
test(
  'a block from the previous week and a block over a booking are shown together with the booking in the same day',
  { tag: ['@US-09', '@US-09/AK9', '@M-2/AK3', '@TC-09-31'] },
  async ({ page, context, db, ownerPassword, testOwner, serverClock, testServices, testBookings, testBlocks }) => {
    // Arrange: BP from the Sunday before the week 22:00 to the Monday 08:00, BS on D+1 09:00-12:00; BQ on D 09:00-10:00 and BR on D+1 10:00-11:00 (inside BS)
    const { overview, service, d0 } = await startOverview({ page, db, ownerPassword, testOwner, serverClock, testServices });
    const week = weekOf(d0);
    const lastWeek = weekOf(addDays(d0, -7));
    await requireNothingForeign(db, lastWeek[0], week[6], 'cizí blokace v týdnu');
    const bp = await insertSpanningBlock(db, testOwner, { fromDay: lastWeek[6], from: '22:00', toDay: week[0], to: '08:00' });
    const bs = await testBlocks.insert({ isoDay: week[1], from: '09:00', to: '12:00' });
    const bq = await addBooking(testBookings, service, { isoDay: week[0], from: '09:00', to: '10:00', status: 'confirmed' });
    const br = await addBooking(testBookings, service, { isoDay: week[1], from: '10:00', to: '11:00', status: 'confirmed' });

    // Act: the shown week
    expect(await overview.open('/sprava')).toBe(200);
    await overview.expectDays(week);

    // Assert: the Monday has the block that began last week and the booking BQ; the next day the block BS and the booking BR
    expect(await overview.blockTextsIn(week[0])).toEqual([blockedText('22:00–08:00')]);
    await expect(overview.bookingRowIn(week[0], bq.name)).toHaveCount(1);
    expect(await overview.blockTextsIn(week[1])).toEqual([blockedText('09:00–12:00')]);
    await expect(overview.bookingRowIn(week[1], br.name)).toHaveCount(1);

    // Act and assert: the previous week has the block BP only in its Sunday
    await overview.follow(overviewTexts.links.previousWeek, { view: 'tyden', day: lastWeek[0], days: lastWeek });
    for (const [index, isoDay] of lastWeek.entries()) {
      expect(await overview.blockTextsIn(isoDay), `blocks of ${isoDay}`).toEqual(index === 6 ? [blockedText('22:00–08:00')] : []);
    }
    await overview.expectFullLoads(context);

    // Assert: the database
    expect(await utcTimesOfBlock(db, bp)).toEqual({ starts: utcText(pragueInstant(lastWeek[6], '22:00')), ends: utcText(pragueInstant(week[0], '08:00')) });
    expect(await utcTimesOfBlock(db, bs)).toEqual({ starts: utcText(pragueInstant(week[1], '09:00')), ends: utcText(pragueInstant(week[1], '12:00')) });
    expect(await statusOf(db, bq.id)).toBe('confirmed');
    expect(await statusOf(db, br.id)).toBe('confirmed');
  },
);
