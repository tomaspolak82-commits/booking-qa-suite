// US-09 AK6: the week view shows the days from Monday to Sunday: also when today is Sunday or Monday, at the Prague midnight and
// when the week is empty.
// Test cases: docs/test-cases/US-09-prehled-rezervaci.md (TC-09-10, TC-09-11, TC-09-12, TC-09-13).
import { OwnerOverviewPage } from '../../pages/owner-overview-page';
import { pragueInstant } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { addBooking, findFreeMonday, rowsTouching, statusOf } from '../../support/overview-data';
import { addDays, nearestWeekdayFromToday, weekOf } from '../../support/overview-days';
import { signInOwner, startOverview } from '../../support/overview-session';

// TC-09-10
// US-09/AK6: Když majitelka otevře týdenní přehled, pak vidí dny od pondělí do neděle. (zdroj: M-2/AK3)
test(
  'the week view shows seven days from Monday to Sunday, with the bookings of the first and the last day in them',
  { tag: ['@US-09', '@US-09/AK6', '@M-2/AK3', '@TC-09-10'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testBookings }) => {
    // Arrange: a confirmed booking on the Monday and one on the Sunday of the shown week
    const { overview, service, d0 } = await startOverview({ page, db, ownerPassword, testOwner, serverClock, testServices });
    const week = weekOf(d0);
    const first = await addBooking(testBookings, service, { isoDay: week[0], from: '09:00', to: '10:00', status: 'confirmed' });
    const last = await addBooking(testBookings, service, { isoDay: week[6], from: '09:00', to: '10:00', status: 'confirmed' });

    // Act
    expect(await overview.open('/sprava')).toBe(200);

    // Assert: seven days in the order Monday to Sunday, the headings built from the calendar; the bookings in the first and last day
    await overview.expectDays(week);
    await expect(overview.bookingRowIn(week[0], first.name)).toHaveCount(1);
    await expect(overview.bookingRowIn(week[6], last.name)).toHaveCount(1);
    expect(await statusOf(db, first.id)).toBe('confirmed');
    expect(await statusOf(db, last.id)).toBe('confirmed');
  },
);

// TC-09-11
// US-09/AK6: Když majitelka otevře týdenní přehled, pak vidí dny od pondělí do neděle. (zdroj: M-2/AK3)
// Hraniční případ: když je dnes neděle, týden končí dneškem; když je dnes pondělí, začíná dneškem.
test(
  'when today is Sunday the week ends with today, when it is Monday the week starts with today',
  { tag: ['@US-09', '@US-09/AK6', '@M-2/AK3', '@TC-09-11'] },
  async ({ page, ownerPassword, testOwner, serverClock }) => {
    // Arrange: the nearest Sunday and the nearest Monday from the real today on; only the clock of the server matters
    const sunday = nearestWeekdayFromToday(0);
    const monday = nearestWeekdayFromToday(1);
    await signInOwner(page, ownerPassword, testOwner);
    const overview = new OwnerOverviewPage(page);

    // Act and assert: today is Sunday, the week is Monday N-6 to Sunday N (today is the last day, no day after it)
    await serverClock.set(pragueInstant(sunday, '12:00'));
    expect(await overview.open('/sprava')).toBe(200);
    await overview.expectDays(Array.from({ length: 7 }, (_, index) => addDays(sunday, index - 6)));

    // Act and assert: today is Monday, the week is Monday M to Sunday M+6 (today is the first day)
    await serverClock.set(pragueInstant(monday, '12:00'));
    expect(await overview.open('/sprava')).toBe(200);
    await overview.expectDays(Array.from({ length: 7 }, (_, index) => addDays(monday, index)));
  },
);

// TC-09-12
// US-09/AK6: Když majitelka otevře týdenní přehled, pak vidí dny od pondělí do neděle. (zdroj: M-2/AK3)
// Hraniční případ: týden dneška se určuje podle pražské půlnoci, ne podle UTC.
test(
  'the week of today follows the Prague midnight, not UTC',
  { tag: ['@US-09', '@US-09/AK6', '@M-2/AK3', '@TC-09-12', '@core'] },
  async ({ page, ownerPassword, testOwner, serverClock }) => {
    // Arrange: M is the nearest Monday from today on; 00:30 Prague time on M is still Sunday in UTC
    const monday = nearestWeekdayFromToday(1);
    const sunday = addDays(monday, -1);
    await signInOwner(page, ownerPassword, testOwner);
    const overview = new OwnerOverviewPage(page);

    // Act and assert: Sunday 23:30 in Prague, the week is Monday M-7 to Sunday M-1
    await serverClock.set(pragueInstant(sunday, '23:30'));
    expect(await overview.open('/sprava')).toBe(200);
    await overview.expectDays(Array.from({ length: 7 }, (_, index) => addDays(monday, index - 7)));

    // Act and assert: Monday 00:30 in Prague, the week is Monday M to Sunday M+6
    await serverClock.set(pragueInstant(monday, '00:30'));
    expect(await overview.open('/sprava')).toBe(200);
    await overview.expectDays(Array.from({ length: 7 }, (_, index) => addDays(monday, index)));
  },
);

// TC-09-13
// US-09/AK6: Když majitelka otevře týdenní přehled, pak vidí dny od pondělí do neděle. (zdroj: M-2/AK3)
// Hraniční případ: prázdný týden ukáže všech sedm dnů s textem, že je prázdný.
test(
  'an empty week shows all seven days, each with the sentence that it is empty',
  { tag: ['@US-09', '@US-09/AK6', '@M-2/AK3', '@TC-09-13'] },
  async ({ page, db, ownerPassword, testOwner }) => {
    // Arrange: the first week from today + 400 days on that nothing of anybody else touches (Monday 00:00 to the next Monday 00:00)
    const monday = await findFreeMonday(db, { minAhead: 400, maxAhead: 900, before: 0, after: 6 }, 'žádný prázdný týden');
    const week = weekOf(monday);
    await signInOwner(page, ownerPassword, testOwner);
    const overview = new OwnerOverviewPage(page);

    // Act: any day of that week
    expect(await overview.open(`/sprava?pohled=tyden&den=${week[3]}`)).toBe(200);

    // Assert: seven days, each with the sentence, and no row of a booking or a block
    await overview.expectDays(week);
    for (const isoDay of week) await expect(overview.emptyDayText(isoDay)).toBeVisible();
    await expect(overview.bookingRows).toHaveCount(0);
    await expect(overview.blockRows).toHaveCount(0);
    expect(await rowsTouching(db, monday, addDays(monday, 7))).toEqual([]);
  },
);
