// US-09 AK7: "Předchozí týden" and "Další týden" move the week view by exactly one week, also over the turn of the year.
// Test cases: docs/test-cases/US-09-prehled-rezervaci.md (TC-09-14, TC-09-15).
import { overviewTexts } from '../../data/overview';
import { OwnerOverviewPage } from '../../pages/owner-overview-page';
import { expect, test } from '../../support/fixtures';
import { addBooking, statusOf, type OwnBooking } from '../../support/overview-data';
import { addDays, mondayOf, weekOf } from '../../support/overview-days';
import { signInOwner, startOverview } from '../../support/overview-session';

// Only the given booking of the three is in the overview now.
async function expectOnly(overview: OwnerOverviewPage, shown: OwnBooking, all: OwnBooking[]): Promise<void> {
  for (const booking of all) await expect(overview.bookingRow(booking.name)).toHaveCount(booking === shown ? 1 : 0);
}

// TC-09-14
// US-09/AK7: Když majitelka v týdenním přehledu klikne na předchozí nebo další týden, pak se přehled posune o týden. (zdroj: M-2/AK3)
test(
  'previous and next week move the week view by exactly one week',
  { tag: ['@US-09', '@US-09/AK7', '@M-2/AK3', '@TC-09-14'] },
  async ({ page, context, db, ownerPassword, testOwner, serverClock, testServices, testBookings }) => {
    // Arrange: confirmed (so the bar does not meddle) bookings last week, this week and next week
    const { overview, service, d0 } = await startOverview({ page, db, ownerPassword, testOwner, serverClock, testServices });
    const monday = mondayOf(d0);
    const y1 = await addBooking(testBookings, service, { isoDay: addDays(monday, -7), from: '10:00', to: '11:00', status: 'confirmed' });
    const y2 = await addBooking(testBookings, service, { isoDay: monday, from: '10:00', to: '11:00', status: 'confirmed' });
    const y3 = await addBooking(testBookings, service, { isoDay: addDays(monday, 7), from: '10:00', to: '11:00', status: 'confirmed' });
    const all = [y1, y2, y3];

    // Act and assert: this week, only Y2
    expect(await overview.open('/sprava')).toBe(200);
    await overview.expectDays(weekOf(monday));
    await expectOnly(overview, y2, all);

    // Act and assert: next week, only Y3
    await overview.follow(overviewTexts.links.nextWeek, { view: 'tyden', day: addDays(monday, 7), days: weekOf(addDays(monday, 7)) });
    await expectOnly(overview, y3, all);

    // Act and assert: previous week twice: this week (Y2), then last week (Y1)
    await overview.follow(overviewTexts.links.previousWeek, { view: 'tyden', day: monday, days: weekOf(monday) });
    await expectOnly(overview, y2, all);
    await overview.follow(overviewTexts.links.previousWeek, { view: 'tyden', day: addDays(monday, -7), days: weekOf(addDays(monday, -7)) });
    await expectOnly(overview, y1, all);

    // Act and assert: "Dnes" is back in the week of today (Y2)
    await overview.follow(overviewTexts.links.today, { view: 'tyden', days: weekOf(d0) });
    await expectOnly(overview, y2, all);
    await overview.expectFullLoads(context);

    // Assert: the database
    for (const booking of all) expect(await statusOf(db, booking.id)).toBe('confirmed');
  },
);

// TC-09-15
// US-09/AK7: Když majitelka v týdenním přehledu klikne na předchozí nebo další týden, pak se přehled posune o týden. (zdroj: M-2/AK3)
// Hraniční případ: posun o týden přes přelom roku.
test(
  'moving by a week works over the turn of the year',
  { tag: ['@US-09', '@US-09/AK7', '@M-2/AK3', '@TC-09-15'] },
  async ({ page, context, ownerPassword, testOwner }) => {
    // Arrange: a fixed day, Thursday 31. 12. 2026, whose week runs from 28. 12. 2026 to 3. 1. 2027; nothing depends on today
    await signInOwner(page, ownerPassword, testOwner);
    const overview = new OwnerOverviewPage(page);

    // Act and assert: the week of the fixed day
    expect(await overview.open('/sprava?pohled=tyden&den=2026-12-31')).toBe(200);
    await overview.expectDays(weekOf('2026-12-28'));

    // Act and assert: next week is 4. 1. 2027 to 10. 1. 2027
    await overview.follow(overviewTexts.links.nextWeek, { view: 'tyden', day: '2027-01-04', days: weekOf('2027-01-04') });

    // Act and assert: previous week twice: 28. 12. 2026 to 3. 1. 2027, then 21. 12. 2026 to 27. 12. 2026
    await overview.follow(overviewTexts.links.previousWeek, { view: 'tyden', day: '2026-12-28', days: weekOf('2026-12-28') });
    await overview.follow(overviewTexts.links.previousWeek, { view: 'tyden', day: '2026-12-21', days: weekOf('2026-12-21') });
    await overview.expectFullLoads(context);
  },
);
