// TK-05 AK8: a server in the New York time zone (the second copy of the app) and a browser in New York still show the Prague time.
// Test case: docs/test-cases/TK-05-ukladani-a-zobrazeni-casu.md (TC-05-71). Everything goes through the second server and its own clock.
import { TEST_SERVICE } from '../../data/booking-data';
import { BookingPage } from '../../pages/booking-page';
import { GridClient } from '../../pages/booking-grid';
import { TermViews } from '../../pages/tk05-term-views';
import { newClient } from '../../support/clients';
import { clockChangeWeek, prepareDays } from '../../support/clock-days';
import { daysAfter } from '../../support/dates';
import { setOwnerPhone } from '../../support/gaps';
import { signInOwner } from '../../support/overview-session';
import { uniqueName } from '../../support/services';
import { expect, test } from '../../support/tk05-fixtures';
import { utcStartOf } from '../../support/tk05-utc';

// The page of every test of this file opens the second server and runs in New York time.
test.use({
  timezoneId: 'America/New_York',
  baseURL: async ({ newYorkBaseURL }, use) => {
    if (!newYorkBaseURL) throw new Error('BLOKOVÁNO: newYorkBaseURL is empty: start the tests with npm test');
    await use(newYorkBaseURL);
  },
});

// TC-05-71
// TK-05/AK8: Když se aplikace spustí s časovým pásmem serveru jiným než Europe/Prague (TZ=America/New_York) a prohlížeč se otevře
// s jiným časovým pásmem (America/New_York), pak se čas rezervace na potvrzení, v přehledu majitelky a v auditním logu přesto zobrazí
// v pražském čase. (zdroj: R-16)
test(
  'with the server and the browser in New York time the confirmation, the overview and the audit log show Prague time',
  { tag: ['@TK-05', '@TK-05/AK8', '@R-16', '@TC-05-71', '@core'] },
  async ({ page, db, newYorkClock, testServices, testBookings, testSettings, testContact, testOwner, ownerPassword }) => {
    // Arrange: winter Thursday three days before the March change, open 9-17, empty; the clock of the second server only
    const week = clockChangeWeek('spring');
    const day = daysAfter(week.change, -3);
    await prepareDays(db, testSettings, [{ day }]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const client = newClient(testBookings);
    await newYorkClock.set(week.clockAt);
    const views = new TermViews(page);

    // Step 1: the second server and the browser really run in New York (without it the test proves nothing)
    expect(await newYorkClock.serverTimeZone()).toBe('America/New_York');
    const browserZone = await views.browserTimeZone();
    expect(browserZone.zone).toBe('America/New_York');
    expect([240, 300]).toContain(browserZone.offsetMinutes);

    // Steps 2-3: the client books 10:00 on the second server; the confirmation shows the day and 10:00
    const grid = new GridClient(page, testBookings, ownerPhone);
    await grid.showOffer(service.name, day.iso);
    const row = await grid.sendAccepted('10:00', client, day.iso, '11:00');
    await views.expectTerm(new BookingPage(page).confirmationValue('Termín'), day, ['10:00']);

    // Step 4: the owner signs in on the second server; the overview row is 10:00-11:00
    await signInOwner(page, ownerPassword, testOwner);
    const overview = await views.openOverview(day.iso);
    await expect(overview.bookingRow(client.name)).toHaveCount(1);
    await expect(overview.bookingRow(client.name)).toHaveText(/^10:00–11:00 ·/);

    // Step 5: the audit entry "Nová rezervace" has the line "začátek" with the day and 10:00
    await views.openAudit(row.id);
    await expect(views.createdEntry).toHaveCount(1);
    await views.expectTerm(views.createdStart, day, ['10:00']);

    // Step 6: the database holds 09:00 UTC
    expect(await utcStartOf(db, row.id)).toBe(`${day.iso} 09:00`);
  },
);
