// TK-05 AK8: a browser in the New York time zone still shows the Prague time (confirmation, overview, audit log).
// Test case: docs/test-cases/TK-05-ukladani-a-zobrazeni-casu.md (TC-05-70). The server runs in UTC (playwright.config.ts).
import { TEST_SERVICE } from '../../data/booking-data';
import { BookingPage } from '../../pages/booking-page';
import { GridClient } from '../../pages/booking-grid';
import { TermViews } from '../../pages/tk05-term-views';
import { newClient } from '../../support/clients';
import { clockChangeWeek, prepareDays } from '../../support/clock-days';
import { daysAfter } from '../../support/dates';
import { expect, test } from '../../support/tk05-fixtures';
import { setOwnerPhone } from '../../support/gaps';
import { signInOwner } from '../../support/overview-session';
import { uniqueName } from '../../support/services';
import { utcStartOf } from '../../support/tk05-utc';

// Overrides the default 'Europe/Prague' of playwright.config.ts for this file (a browser context option).
test.use({ timezoneId: 'America/New_York' });

// TC-05-70
// TK-05/AK8: Když se aplikace spustí s časovým pásmem serveru jiným než Europe/Prague a prohlížeč se otevře s jiným časovým pásmem
// (např. America/New_York), pak se čas rezervace na potvrzení, v přehledu majitelky a v auditním logu přesto zobrazí v pražském čase.
// (zdroj: R-16) Tady prohlížeč v New Yorku, server ve světovém čase.
test(
  'with the browser in New York time the confirmation, the overview and the audit log show Prague time',
  { tag: ['@TK-05', '@TK-05/AK8', '@R-16', '@TC-05-70'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact, testOwner, ownerPassword }) => {
    // Arrange: winter Thursday three days before the March change, open 9-17, empty
    const week = clockChangeWeek('spring');
    const day = daysAfter(week.change, -3);
    await prepareDays(db, testSettings, [{ day }]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const client = newClient(testBookings);
    await serverClock.set(week.clockAt);
    const views = new TermViews(page);

    // Step 1: the server really runs in UTC and the browser in New York.
    expect(await serverClock.serverTimeZone()).toBe('UTC');
    const browserZone = await views.browserTimeZone();
    expect(browserZone.zone).toBe('America/New_York');
    expect([240, 300]).toContain(browserZone.offsetMinutes);

    // Steps 2-3: the client books 10:00; the confirmation shows the day and 10:00
    const grid = new GridClient(page, testBookings, ownerPhone);
    await grid.showOffer(service.name, day.iso);
    const row = await grid.sendAccepted('10:00', client, day.iso, '11:00');
    await views.expectTerm(new BookingPage(page).confirmationValue('Termín'), day, ['10:00']);

    // Step 4: the overview row is 10:00-11:00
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
