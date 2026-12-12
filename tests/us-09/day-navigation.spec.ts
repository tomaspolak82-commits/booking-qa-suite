// US-09 AK8: "Předchozí den" and "Další den" move the day view by exactly one day: also over the end of a month, of a year, a leap
// day and the days of the clock change.
// Test cases: docs/test-cases/US-09-prehled-rezervaci.md (TC-09-16, TC-09-17).
import { overviewTexts } from '../../data/overview';
import { OwnerOverviewPage } from '../../pages/owner-overview-page';
import { expect, test } from '../../support/fixtures';
import { addBooking, statusOf, type OwnBooking } from '../../support/overview-data';
import { addDays } from '../../support/overview-days';
import { signInOwner, startOverview } from '../../support/overview-session';

async function expectOnly(overview: OwnerOverviewPage, shown: OwnBooking, all: OwnBooking[]): Promise<void> {
  for (const booking of all) await expect(overview.bookingRow(booking.name)).toHaveCount(booking === shown ? 1 : 0);
}

// TC-09-16
// US-09/AK8: Když majitelka v denním přehledu klikne na předchozí nebo další den, pak se přehled posune o den. (zdroj: M-2/AK3)
test(
  'previous and next day move the day view by exactly one day',
  { tag: ['@US-09', '@US-09/AK8', '@M-2/AK3', '@TC-09-16'] },
  async ({ page, context, db, ownerPassword, testOwner, serverClock, testServices, testBookings }) => {
    // Arrange: confirmed bookings yesterday, today and tomorrow (by the clock of the server)
    const { overview, service, d0 } = await startOverview({ page, db, ownerPassword, testOwner, serverClock, testServices });
    const z1 = await addBooking(testBookings, service, { isoDay: addDays(d0, -1), from: '10:00', to: '11:00', status: 'confirmed' });
    const z2 = await addBooking(testBookings, service, { isoDay: d0, from: '10:00', to: '11:00', status: 'confirmed' });
    const z3 = await addBooking(testBookings, service, { isoDay: addDays(d0, 1), from: '10:00', to: '11:00', status: 'confirmed' });
    const all = [z1, z2, z3];

    // Act and assert: the day view without a day is today (D0), with Z2 only
    expect(await overview.open('/sprava?pohled=den')).toBe(200);
    await overview.expectDays([d0]);
    await expectOnly(overview, z2, all);

    // Act and assert: next day D0+1 (Z3), previous day twice: D0 (Z2), then D0-1 (Z1)
    await overview.follow(overviewTexts.links.nextDay, { view: 'den', day: addDays(d0, 1), days: [addDays(d0, 1)] });
    await expectOnly(overview, z3, all);
    await overview.follow(overviewTexts.links.previousDay, { view: 'den', day: d0, days: [d0] });
    await expectOnly(overview, z2, all);
    await overview.follow(overviewTexts.links.previousDay, { view: 'den', day: addDays(d0, -1), days: [addDays(d0, -1)] });
    await expectOnly(overview, z1, all);

    // Act and assert: "Dnes" is D0 again and stays in the day view
    await overview.follow(overviewTexts.links.today, { view: 'den', days: [d0] });
    await expectOnly(overview, z2, all);
    await overview.expectFullLoads(context);

    // Assert: the database
    for (const booking of all) expect(await statusOf(db, booking.id)).toBe('confirmed');
  },
);

// TC-09-17
// US-09/AK8: Když majitelka v denním přehledu klikne na předchozí nebo další den, pak se přehled posune o den. (zdroj: M-2/AK3)
// Hraniční případ: konec měsíce a roku, přestupný den a dny přechodu času.
test(
  'moving by a day works over the end of a month and a year, a leap day and the days of the clock change',
  { tag: ['@US-09', '@US-09/AK8', '@M-2/AK3', '@TC-09-17'] },
  async ({ page, context, ownerPassword, testOwner }) => {
    // Arrange: fixed days; the weekday names are worked out from the calendar by the helper, nothing depends on today
    await signInOwner(page, ownerPassword, testOwner);
    const overview = new OwnerOverviewPage(page);

    // Act and assert: 1. 3. 2028 back to the leap day 29. 2. 2028
    expect(await overview.open('/sprava?pohled=den&den=2028-03-01')).toBe(200);
    await overview.expectDays(['2028-03-01']);
    await overview.follow(overviewTexts.links.previousDay, { view: 'den', day: '2028-02-29', days: ['2028-02-29'] });

    // Act and assert: 31. 12. 2026 forward to 1. 1. 2027
    expect(await overview.open('/sprava?pohled=den&den=2026-12-31')).toBe(200);
    await overview.expectDays(['2026-12-31']);
    await overview.follow(overviewTexts.links.nextDay, { view: 'den', day: '2027-01-01', days: ['2027-01-01'] });

    // Act and assert: the day of the change to summer time, 29. 3. 2026, is neither lost nor doubled
    expect(await overview.open('/sprava?pohled=den&den=2026-03-28')).toBe(200);
    await overview.expectDays(['2026-03-28']);
    await overview.follow(overviewTexts.links.nextDay, { view: 'den', day: '2026-03-29', days: ['2026-03-29'] });
    await overview.follow(overviewTexts.links.nextDay, { view: 'den', day: '2026-03-30', days: ['2026-03-30'] });

    // Act and assert: the day of the change to winter time, 25. 10. 2026, is neither lost nor doubled
    expect(await overview.open('/sprava?pohled=den&den=2026-10-24')).toBe(200);
    await overview.expectDays(['2026-10-24']);
    await overview.follow(overviewTexts.links.nextDay, { view: 'den', day: '2026-10-25', days: ['2026-10-25'] });
    await overview.follow(overviewTexts.links.nextDay, { view: 'den', day: '2026-10-26', days: ['2026-10-26'] });
    await overview.expectFullLoads(context);
  },
);
