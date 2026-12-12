// US-09 AK12: an unknown view or an invalid or missing day in the address is replaced by each value alone (unknown view by the
// week, invalid day by today), a valid value stays. Expected values come from the criterion and the test cases, never from the first
// answer of the application.
// Test cases: docs/test-cases/US-09-prehled-rezervaci.md (TC-09-26, TC-09-27, TC-09-28, TC-09-29).
import { OwnerOverviewPage } from '../../pages/owner-overview-page';
import { pragueInstant } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { addBooking, statusOf } from '../../support/overview-data';
import { czechDayLabel, weekOf } from '../../support/overview-days';
import { signInOwner, startOverview } from '../../support/overview-session';

// Opens the address and checks the answer and the days shown (a failure names the address).
async function expectAddressShows(overview: OwnerOverviewPage, path: string, days: string[]): Promise<void> {
  expect(await overview.open(path), `answer for ${path}`).toBe(200);
  await overview.expectDays(days);
}

// Opens the address, waits until the expected days are drawn and returns what was seen, for the test to judge in its own body.
async function showAddress(overview: OwnerOverviewPage, path: string, days: string[]): Promise<{ status: number; headings: string[] }> {
  const status = await overview.open(path);
  await overview.expectDays(days);
  return { status, headings: await overview.dayHeadingTexts() };
}

// TC-09-26
// US-09/AK12: Když majitelka otevře přehled s neznámým zobrazením nebo neplatným datem v adrese, pak se každá z obou hodnot nahradí zvlášť: neznámé zobrazení týdenním ... (zdroj: M-2/AK3, kód: api.ts:573)
test(
  'an unknown view in the address shows the week of today',
  { tag: ['@US-09', '@US-09/AK12', '@M-2/AK3', '@TC-09-26'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testBookings }) => {
    // Arrange: a confirmed booking HA today, so it shows that the overview really is today's
    const { overview, service, d0 } = await startOverview({ page, db, ownerPassword, testOwner, serverClock, testServices });
    const ha = await addBooking(testBookings, service, { isoDay: d0, from: '10:00', to: '11:00', status: 'confirmed' });
    const addresses = [
      '/sprava?pohled=mesic',
      '/sprava?pohled=',
      '/sprava?pohled=Den',
      '/sprava?pohled=day',
      '/sprava?pohled=den&pohled=den',
      '/sprava?pohled=tyden',
    ];

    // Act and assert: every address shows the week of today with HA in its day
    for (const path of addresses) {
      await expectAddressShows(overview, path, weekOf(d0));
      await expect(overview.bookingRowIn(d0, ha.name), `HA in ${path}`).toHaveCount(1);
    }

    // Assert: HA exists in the database
    expect(await statusOf(db, ha.id)).toBe('confirmed');
  },
);

// TC-09-27
// US-09/AK12: ... neplatné nebo chybějící datum dneškem ... (zdroj: M-2/AK3, kód: api.ts:573)
test(
  'an invalid day in the address shows the week of today',
  { tag: ['@US-09', '@US-09/AK12', '@M-2/AK3', '@TC-09-27'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testBookings }) => {
    // Arrange: a confirmed booking HB today
    const { overview, service, d0 } = await startOverview({ page, db, ownerPassword, testOwner, serverClock, testServices });
    const hb = await addBooking(testBookings, service, { isoDay: d0, from: '10:00', to: '11:00', status: 'confirmed' });
    const addresses = [
      '/sprava?den=neplatne',
      '/sprava?den=2026-02-30',
      '/sprava?den=2026-02-29',
      '/sprava?den=2026-13-01',
      '/sprava?den=2026-12-00',
      '/sprava?den=2026-1-5',
      '/sprava?den=26-12-01',
      '/sprava?den=20261201',
      '/sprava?den=2026-12-01T10:00',
      '/sprava?den=',
      '/sprava?den=2026-12-01&den=2026-12-02',
      '/sprava?pohled=tyden&den=neplatne',
      '/sprava?pohled=tyden&den=2026-02-30',
    ];

    // Act and assert: every address shows the week of today (seven days, not an error and not an empty page) with HB in its day
    for (const path of addresses) {
      await expectAddressShows(overview, path, weekOf(d0));
      await expect(overview.bookingRowIn(d0, hb.name), `HB in ${path}`).toHaveCount(1);
    }

    // Assert: HB exists in the database
    expect(await statusOf(db, hb.id)).toBe('confirmed');
  },
);

// TC-09-28
// US-09/AK12: ... a platná hodnota zůstane. (zdroj: M-2/AK3, kód: api.ts:573)
// Hraniční případ: platná zadaná data se přijmou, i když jsou hraniční nebo stará.
test(
  'valid days in the address are accepted even when they are an edge case or old',
  { tag: ['@US-09', '@US-09/AK12', '@M-2/AK3', '@TC-09-28'] },
  async ({ page, ownerPassword, testOwner, serverClock }) => {
    // Arrange: today is fixed on Wednesday 16. 6. 2027, outside the weeks asked for, so a day replaced by today would show
    await signInOwner(page, ownerPassword, testOwner);
    await serverClock.set(pragueInstant('2027-06-16', '12:00'));
    const overview = new OwnerOverviewPage(page);

    // Act and assert: the leap day in the week view, a day from the year 2000, the leap day in the day view
    const cases = [
      { path: '/sprava?pohled=tyden&den=2028-02-29', days: weekOf('2028-02-29') },
      { path: '/sprava?pohled=tyden&den=2000-01-01', days: weekOf('2000-01-01') },
      { path: '/sprava?pohled=den&den=2028-02-29', days: ['2028-02-29'] },
    ];
    for (const { path, days } of cases) {
      const shown = await showAddress(overview, path, days);
      expect(shown.status, `answer for ${path}`).toBe(200);
      expect(shown.headings, `days for ${path}`).toEqual(days.map(czechDayLabel));
    }
  },
);

// TC-09-29
// US-09/AK12: ... neznámé zobrazení s platným datem týden toho data a denní zobrazení s neplatným datem dnešní den. (zdroj: M-2/AK3, kód: api.ts:573)
// Hraniční případ: kombinace platné a neplatné hodnoty respektuje platnou.
test(
  'a valid value next to an invalid one is kept: each of the two is replaced alone',
  { tag: ['@US-09', '@US-09/AK12', '@M-2/AK3', '@TC-09-29'] },
  async ({ page, ownerPassword, testOwner, serverClock }) => {
    // Arrange: today is fixed on Wednesday 16. 6. 2027
    await signInOwner(page, ownerPassword, testOwner);
    await serverClock.set(pragueInstant('2027-06-16', '12:00'));
    const overview = new OwnerOverviewPage(page);

    // Act and assert: the day view with an invalid day is today; an unknown view with a valid day is the week of that day; both invalid is the week of today
    const cases = [
      { path: '/sprava?pohled=den&den=neplatne', days: ['2027-06-16'] },
      { path: '/sprava?pohled=den&den=2026-02-30', days: ['2027-06-16'] },
      { path: '/sprava?pohled=mesic&den=2028-02-29', days: weekOf('2028-02-29') },
      { path: '/sprava?pohled=mesic&den=neplatne', days: weekOf('2027-06-16') },
    ];
    for (const { path, days } of cases) {
      const shown = await showAddress(overview, path, days);
      expect(shown.status, `answer for ${path}`).toBe(200);
      expect(shown.headings, `days for ${path}`).toEqual(days.map(czechDayLabel));
    }
  },
);
