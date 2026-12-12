// US-09 AK5: the statuses are told apart by colour and always written as text, in the week view and in the day view.
// Test cases: docs/test-cases/US-09-prehled-rezervaci.md (TC-09-09).
import { overviewTexts } from '../../data/overview';
import { readColoursOfSamplePage, textDiffersFromBackground, type OwnerOverviewPage } from '../../pages/owner-overview-page';
import { expect, test } from '../../support/fixtures';
import { addBooking, statusOf, type OwnBooking } from '../../support/overview-data';
import { mondayOf, weekOf } from '../../support/overview-days';
import { startOverview } from '../../support/overview-session';

type Own = { v1: OwnBooking; v2: OwnBooking; w: OwnBooking; x: OwnBooking };

// What the overview shows now for the four bookings: text, visibility and colours of each status label, and the proof that the
// colours tell the states apart. The specification gives no colour, so only the differences are asked for (docs, "Lokátory").
async function expectStatusesTold(overview: OwnerOverviewPage, own: Own, where: string): Promise<void> {
  const facts = {
    v1: await overview.statusFacts(own.v1.name),
    v2: await overview.statusFacts(own.v2.name),
    w: await overview.statusFacts(own.w.name),
    x: await overview.statusFacts(own.x.name),
  };
  expect(facts.v1.text, `${where}: V1`).toBe(overviewTexts.status.pending);
  expect(facts.v2.text, `${where}: V2`).toBe(overviewTexts.status.pending);
  expect(facts.w.text, `${where}: W`).toBe(overviewTexts.status.confirmed);
  expect(facts.x.text, `${where}: X`).toBe(overviewTexts.status.cancelled);
  for (const fact of Object.values(facts)) {
    expect(fact.visible, `${where}: the label is visible`).toBe(true);
    expect(fact.text, `${where}: the label has text`).not.toBe('');
    expect(textDiffersFromBackground(fact.colours), `${where}: the text of the label is in the colour of its own background`).toBe(true);
  }
  const pair = (colours: { background: string; text: string }): string => `${colours.background} | ${colours.text}`;
  expect(pair(facts.v1.colours), `${where}: two pending bookings, one colour pair`).toBe(pair(facts.v2.colours));
  const pairs = new Set([pair(facts.v1.colours), pair(facts.w.colours), pair(facts.x.colours)]);
  expect(pairs.size, `${where}: pending, confirmed and cancelled must have three different colour pairs: ${[...pairs].join(' / ')}`).toBe(3);
}

// TC-09-09
// US-09/AK5: Když majitelka přepíná mezi denním a týdenním přehledem, pak jsou stavy rezervací rozlišené barvou a zároveň vždy napsané textem. (zdroj: M-2/AK2)
test(
  'statuses differ by colour and are always written as text, in the week and in the day view',
  { tag: ['@US-09', '@US-09/AK5', '@M-2/AK2', '@TC-09-09'] },
  async ({ page, context, db, ownerPassword, testOwner, serverClock, testServices, testBookings }) => {
    // Arrange: the reader of colours is checked on two pages made by hand (not the application): a text in another colour than
    // its background passes, a text in the colour of its own background does not, and a transparent background is the parent's
    const sample = await readColoursOfSamplePage(context);
    expect(sample.inherited.background).toBe('rgba(51,51,102,255)');
    expect(textDiffersFromBackground(sample.inherited)).toBe(true);
    expect(textDiffersFromBackground(sample.readable)).toBe(true);
    expect(textDiffersFromBackground(sample.hidden)).toBe(false);

    // Arrange: D0 is a Wednesday, so the Monday of the shown week and D0 are two different days; V1 and V2 pending, W confirmed, X cancelled
    const { overview, service, d0 } = await startOverview({ page, db, ownerPassword, testOwner, serverClock, testServices }, { d0Offset: 2 });
    const monday = mondayOf(d0);
    const own: Own = {
      v1: await addBooking(testBookings, service, { isoDay: d0, from: '08:00', to: '08:30', status: 'pending' }),
      v2: await addBooking(testBookings, service, { isoDay: d0, from: '08:30', to: '09:00', status: 'pending' }),
      w: await addBooking(testBookings, service, { isoDay: d0, from: '09:00', to: '09:30', status: 'confirmed' }),
      x: await addBooking(testBookings, service, { isoDay: d0, from: '09:30', to: '10:00', status: 'cancelled' }),
    };

    // Act and assert: the week view
    expect(await overview.open('/sprava')).toBe(200);
    await overview.expectDays(weekOf(d0));
    await expectStatusesTold(overview, own, 'week view');

    // Act: "Den" leads to the Monday of the shown week (none of the four is there), "Dnes" to D0 in the day view
    await overview.follow(overviewTexts.links.toDay, { view: 'den', day: monday, days: [monday] });
    for (const booking of Object.values(own)) await expect(overview.bookingRow(booking.name)).toHaveCount(0);
    await overview.follow(overviewTexts.links.today, { view: 'den', days: [d0] });
    await expectStatusesTold(overview, own, 'day view');

    // Act: "Týden" goes back to the week view of D0
    await overview.follow(overviewTexts.links.toWeek, { view: 'tyden', day: d0, days: weekOf(d0) });
    await expectStatusesTold(overview, own, 'week view again');
    await overview.expectFullLoads(context);

    // Assert: the database
    expect(await statusOf(db, own.v1.id)).toBe('pending');
    expect(await statusOf(db, own.v2.id)).toBe('pending');
    expect(await statusOf(db, own.w.id)).toBe('confirmed');
    expect(await statusOf(db, own.x.id)).toBe('cancelled');
  },
);
