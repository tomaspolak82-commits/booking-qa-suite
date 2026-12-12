// US-09 AK10: the weeks of the change to summer time (29. 3. 2026) and to winter time (25. 10. 2026) show the times of bookings
// and blocks in Prague time, as the client chose them; no day is lost or doubled.
// The days are fixed by the criterion itself, so these tests do not use the free stretch around today: they check that nothing of
// anybody else is in the weeks they read (docs/test-cases/US-09-prehled-rezervaci.md, "Cizí data").
// Test cases: docs/test-cases/US-09-prehled-rezervaci.md (TC-09-21, TC-09-22, TC-09-23).
import type { Page } from '@playwright/test';
import { overviewTexts } from '../../data/overview';
import { OwnerOverviewPage } from '../../pages/owner-overview-page';
import { expect, test } from '../../support/fixtures';
import type { TestBookings } from '../../support/bookings';
import type { TestOwner } from '../../support/owner';
import { addBooking, requireNothingForeign, statusOf, utcTimesOfBlock, utcTimesOfBooking, type BookingSpec, type OwnBooking } from '../../support/overview-data';
import { czechTermPattern, weekOf } from '../../support/overview-days';
import { signInOwner } from '../../support/overview-session';
import { uniqueName, type PreparedService, type TestServices } from '../../support/services';

type Planned = {
  key: string;
  isoDay: string;
  from: string;
  to: string;
  status: BookingSpec['status'];
  // The stored times in UTC ("YYYY-MM-DD HH:MM"), worked out from the rule of the time zones (R-16/AK1).
  utcStart: string;
  utcEnd: string;
};

type Written = Planned & OwnBooking;

async function writeAll(bookings: TestBookings, service: PreparedService, planned: Planned[]): Promise<Record<string, Written>> {
  const written: Record<string, Written> = {};
  for (const item of planned) {
    const own = await addBooking(bookings, service, { isoDay: item.isoDay, from: item.from, to: item.to, status: item.status });
    written[item.key] = { ...item, ...own };
  }
  return written;
}

async function prepare(
  page: Page,
  fixtures: { ownerPassword: string; testOwner: TestOwner; testServices: TestServices },
): Promise<{ overview: OwnerOverviewPage; service: PreparedService }> {
  const service = await fixtures.testServices.create({ name: uniqueName('QA Prehled sluzba'), description: 'Test.', durationMinutes: 60, priceCzk: 700, active: true });
  await signInOwner(page, fixtures.ownerPassword, fixtures.testOwner);
  return { overview: new OwnerOverviewPage(page), service };
}

// The time of a row as the overview writes it: "10:00–11:00".
const timeRange = (from: string, to: string): RegExp => new RegExp(`${from}\\s*–\\s*${to}`);

// TC-09-21
// US-09/AK10: Když majitelka zobrazí týden přechodu na letní čas (týden se 29. 3. 2026), pak jsou časy rezervací ukázané v pražském čase, tedy tak, jak je klient zvolil. (zdroj: M-2/AK3)
test(
  'the week of the change to summer time shows the times as the client chose them',
  { tag: ['@US-09', '@US-09/AK10', '@M-2/AK3', '@TC-09-21'] },
  async ({ page, context, db, ownerPassword, testOwner, testServices, testBookings }) => {
    // Arrange: nothing of anybody else in the two weeks read; own bookings written in Prague time around the jump 2:00 -> 3:00
    await requireNothingForeign(db, '2026-03-23', '2026-04-05', 'cizí data v týdnu');
    const { overview, service } = await prepare(page, { ownerPassword, testOwner, testServices });
    const planned: Planned[] = [
      { key: 'da', isoDay: '2026-03-28', from: '10:00', to: '11:00', status: 'confirmed', utcStart: '2026-03-28 09:00', utcEnd: '2026-03-28 10:00' },
      { key: 'df', isoDay: '2026-03-29', from: '00:30', to: '01:00', status: 'confirmed', utcStart: '2026-03-28 23:30', utcEnd: '2026-03-29 00:00' },
      { key: 'db', isoDay: '2026-03-29', from: '01:00', to: '01:30', status: 'confirmed', utcStart: '2026-03-29 00:00', utcEnd: '2026-03-29 00:30' },
      { key: 'di', isoDay: '2026-03-29', from: '01:30', to: '03:30', status: 'confirmed', utcStart: '2026-03-29 00:30', utcEnd: '2026-03-29 01:30' },
      { key: 'dc', isoDay: '2026-03-29', from: '03:30', to: '04:00', status: 'confirmed', utcStart: '2026-03-29 01:30', utcEnd: '2026-03-29 02:00' },
      { key: 'dd', isoDay: '2026-03-29', from: '10:00', to: '11:00', status: 'confirmed', utcStart: '2026-03-29 08:00', utcEnd: '2026-03-29 09:00' },
      { key: 'dh', isoDay: '2026-03-29', from: '12:00', to: '13:00', status: 'pending', utcStart: '2026-03-29 10:00', utcEnd: '2026-03-29 11:00' },
      { key: 'dg', isoDay: '2026-03-30', from: '00:00', to: '00:30', status: 'confirmed', utcStart: '2026-03-29 22:00', utcEnd: '2026-03-29 22:30' },
      { key: 'de', isoDay: '2026-03-30', from: '10:00', to: '11:00', status: 'confirmed', utcStart: '2026-03-30 08:00', utcEnd: '2026-03-30 09:00' },
    ];
    const w = await writeAll(testBookings, service, planned);
    const names = Object.values(w).map((item) => item.name);

    // Step 1: the stored times in UTC
    for (const item of Object.values(w)) {
      expect(await utcTimesOfBooking(db, item.id), `stored times of ${item.key}`).toEqual({ starts: item.utcStart, ends: item.utcEnd });
    }

    // The rows of the week of 29. 3.: every row in the day and at the time the client chose, and none from the next week
    const expectFirstWeek = async (): Promise<void> => {
      for (const key of ['da', 'df', 'db', 'di', 'dc', 'dd', 'dh']) {
        const item = w[key];
        await expect(overview.bookingRowIn(item.isoDay, item.name), `${item.key} in its day`).toHaveText(timeRange(item.from, item.to));
      }
      await expect(overview.bookingRowIn('2026-03-28', w.df.name)).toHaveCount(0);
      await expect(overview.bookingRow(w.dg.name)).toHaveCount(0);
      await expect(overview.bookingRow(w.de.name)).toHaveCount(0);
      expect(await overview.ownNamesInDay('2026-03-29', names)).toEqual([w.df, w.db, w.di, w.dc, w.dd, w.dh].map((item) => item.name));
    };

    // Step 2: the week of 29. 3. and the pending booking DH in the bar with its date and time
    expect(await overview.open('/sprava?pohled=tyden&den=2026-03-29')).toBe(200);
    await overview.expectDays(weekOf('2026-03-29'));
    await expectFirstWeek();
    await expect(overview.pendingRow(w.dh.name)).toHaveText(czechTermPattern('2026-03-29', '12:00'));

    // Step 3: next week: DG at midnight and DE of Monday 30. 3., nothing of the week before
    await overview.follow(overviewTexts.links.nextWeek, { view: 'tyden', day: '2026-03-30', days: weekOf('2026-03-30') });
    await expect(overview.bookingRowIn('2026-03-30', w.dg.name)).toHaveText(timeRange('00:00', '00:30'));
    await expect(overview.bookingRowIn('2026-03-30', w.de.name)).toHaveText(timeRange('10:00', '11:00'));
    for (const key of ['da', 'df', 'db', 'di', 'dc', 'dd', 'dh']) await expect(overview.bookingRow(w[key].name)).toHaveCount(0);

    // Step 4: back to the first week, the same content as in step 2
    await overview.follow(overviewTexts.links.previousWeek, { view: 'tyden', day: '2026-03-23', days: weekOf('2026-03-23') });
    await expectFirstWeek();
    await overview.expectFullLoads(context);
    expect(await statusOf(db, w.dh.id)).toBe('pending');
  },
);

// TC-09-22
// US-09/AK10: Když majitelka zobrazí týden přechodu na zimní čas (týden s 25. 10. 2026), pak jsou časy rezervací ukázané v pražském čase, tedy tak, jak je klient zvolil. (zdroj: M-2/AK3)
// Hraniční případ: den přechodu na zimní čas se neztratí a nezdvojí.
test(
  'the week of the change to winter time shows the times as the client chose them and does not double the day',
  { tag: ['@US-09', '@US-09/AK10', '@M-2/AK3', '@TC-09-22'] },
  async ({ page, context, db, ownerPassword, testOwner, testServices, testBookings }) => {
    // Arrange: nothing of anybody else in the two weeks read; own bookings around the doubled hour 2:00-3:00
    await requireNothingForeign(db, '2026-10-19', '2026-11-01', 'cizí data v týdnu');
    const { overview, service } = await prepare(page, { ownerPassword, testOwner, testServices });
    const planned: Planned[] = [
      { key: 'ea', isoDay: '2026-10-24', from: '10:00', to: '11:00', status: 'confirmed', utcStart: '2026-10-24 08:00', utcEnd: '2026-10-24 09:00' },
      { key: 'eb', isoDay: '2026-10-25', from: '01:00', to: '01:30', status: 'confirmed', utcStart: '2026-10-24 23:00', utcEnd: '2026-10-24 23:30' },
      { key: 'eg', isoDay: '2026-10-25', from: '01:30', to: '03:30', status: 'confirmed', utcStart: '2026-10-24 23:30', utcEnd: '2026-10-25 02:30' },
      { key: 'ec', isoDay: '2026-10-25', from: '10:00', to: '11:00', status: 'confirmed', utcStart: '2026-10-25 09:00', utcEnd: '2026-10-25 10:00' },
      { key: 'ef', isoDay: '2026-10-25', from: '12:00', to: '13:00', status: 'pending', utcStart: '2026-10-25 11:00', utcEnd: '2026-10-25 12:00' },
      { key: 'ed', isoDay: '2026-10-25', from: '23:00', to: '23:30', status: 'confirmed', utcStart: '2026-10-25 22:00', utcEnd: '2026-10-25 22:30' },
      { key: 'ee', isoDay: '2026-10-26', from: '00:30', to: '01:00', status: 'confirmed', utcStart: '2026-10-25 23:30', utcEnd: '2026-10-26 00:00' },
    ];
    const w = await writeAll(testBookings, service, planned);
    const names = Object.values(w).map((item) => item.name);
    const sundayOrder = [w.eb, w.eg, w.ec, w.ef, w.ed].map((item) => item.name);

    // Step 1: the stored times in UTC
    for (const item of Object.values(w)) {
      expect(await utcTimesOfBooking(db, item.id), `stored times of ${item.key}`).toEqual({ starts: item.utcStart, ends: item.utcEnd });
    }

    // Step 2: the week of 25. 10.: EA on Saturday, the others on Sunday (none of them on Saturday), EE not in this week
    expect(await overview.open('/sprava?pohled=tyden&den=2026-10-25')).toBe(200);
    await overview.expectDays(weekOf('2026-10-25'));
    for (const key of ['ea', 'eb', 'eg', 'ec', 'ef', 'ed']) {
      const item = w[key];
      await expect(overview.bookingRowIn(item.isoDay, item.name), `${item.key} in its day`).toHaveText(timeRange(item.from, item.to));
    }
    await expect(overview.bookingRowIn('2026-10-24', w.eb.name)).toHaveCount(0);
    await expect(overview.bookingRowIn('2026-10-24', w.eg.name)).toHaveCount(0);
    await expect(overview.bookingRow(w.ee.name)).toHaveCount(0);
    expect(await overview.ownNamesInDay('2026-10-25', names)).toEqual(sundayOrder);
    await expect(overview.pendingRow(w.ef.name)).toHaveText(czechTermPattern('2026-10-25', '12:00'));

    // Step 3: the day view of the Sunday has only its five bookings, once each
    expect(await overview.open('/sprava?pohled=den&den=2026-10-25')).toBe(200);
    await overview.expectDays(['2026-10-25']);
    expect(await overview.ownNamesInDay('2026-10-25', names)).toEqual(sundayOrder);
    await expect(overview.bookingRow(w.ea.name)).toHaveCount(0);
    await expect(overview.bookingRow(w.ee.name)).toHaveCount(0);

    // Step 4: the next day has EE at 00:30
    await overview.follow(overviewTexts.links.nextDay, { view: 'den', day: '2026-10-26', days: ['2026-10-26'] });
    await expect(overview.bookingRowIn('2026-10-26', w.ee.name)).toHaveText(timeRange('00:30', '01:00'));
    await overview.expectFullLoads(context);
    expect(await statusOf(db, w.ef.id)).toBe('pending');
  },
);

// TC-09-23
// US-09/AK10: Když majitelka zobrazí týden přechodu na letní nebo zimní čas, pak jsou časy v pražském čase. (zdroj: M-2/AK3)
// Hraniční případ: blokace na celý den přechodu času se ukáže jednou jako „celý den“.
test(
  'a block of the whole day of a clock change is shown once as a whole day',
  { tag: ['@US-09', '@US-09/AK10', '@M-2/AK3', '@TC-09-23'] },
  async ({ page, context, db, ownerPassword, testOwner, testServices, testBlocks }) => {
    // Arrange: nothing of anybody else in the four weeks read; one block of a whole day (midnight to midnight, Prague) in each of the two days
    await requireNothingForeign(db, '2026-03-23', '2026-04-05', 'cizí data v týdnu');
    await requireNothingForeign(db, '2026-10-19', '2026-11-01', 'cizí data v týdnu');
    const { overview } = await prepare(page, { ownerPassword, testOwner, testServices });
    const spring = await testBlocks.insertWholeDay('2026-03-29');
    const autumn = await testBlocks.insertWholeDay('2026-10-25');
    const wholeDay = [`${overviewTexts.blocked} ${overviewTexts.wholeDay}`];

    // Act and assert: the week of 29. 3. and the week after it
    expect(await overview.open('/sprava?pohled=tyden&den=2026-03-29')).toBe(200);
    await overview.expectDays(weekOf('2026-03-29'));
    for (const isoDay of weekOf('2026-03-29')) expect(await overview.blockTextsIn(isoDay), `blocks of ${isoDay}`).toEqual(isoDay === '2026-03-29' ? wholeDay : []);
    await overview.follow(overviewTexts.links.nextWeek, { view: 'tyden', day: '2026-03-30', days: weekOf('2026-03-30') });
    for (const isoDay of weekOf('2026-03-30')) expect(await overview.blockTextsIn(isoDay), `blocks of ${isoDay}`).toEqual([]);

    // Act and assert: the week of 25. 10. and the week after it
    expect(await overview.open('/sprava?pohled=tyden&den=2026-10-25')).toBe(200);
    await overview.expectDays(weekOf('2026-10-25'));
    for (const isoDay of weekOf('2026-10-25')) expect(await overview.blockTextsIn(isoDay), `blocks of ${isoDay}`).toEqual(isoDay === '2026-10-25' ? wholeDay : []);
    await overview.follow(overviewTexts.links.nextWeek, { view: 'tyden', day: '2026-10-26', days: weekOf('2026-10-26') });
    for (const isoDay of weekOf('2026-10-26')) expect(await overview.blockTextsIn(isoDay), `blocks of ${isoDay}`).toEqual([]);
    await overview.expectFullLoads(context);

    // Assert: the stored times are midnight to midnight in Prague: a day of 23 and a day of 25 hours
    expect(await utcTimesOfBlock(db, spring)).toEqual({ starts: '2026-03-28 23:00', ends: '2026-03-29 22:00' });
    expect(await utcTimesOfBlock(db, autumn)).toEqual({ starts: '2026-10-24 22:00', ends: '2026-10-25 23:00' });
  },
);
