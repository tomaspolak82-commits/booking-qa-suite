// TK-05 AK3 to AK6: a booking on the day of a clock change, and a booking made in one season for a term in the other, is shown as 10:00.
// Test cases: docs/test-cases/TK-05-ukladani-a-zobrazeni-casu.md (TC-05-64 to TC-05-67).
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

// TC-05-64
// TK-05/AK3: Když je rezervace na den přechodu na letní čas (nejbližší budoucí poslední neděle v březnu) a klient zvolil 10:00, pak se na potvrzení i v přehledu majitelky ukáže 10:00.
// (zdroj: R-16/AK2)
test(
  'a booking on the day of the change to summer time at 10:00 is shown as 10:00 and stored as 08:00 UTC',
  { tag: ['@TK-05', '@TK-05/AK3', '@R-16/AK2', '@TC-05-64'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact, testOwner, ownerPassword }) => {
    // Arrange: the Sunday of the change, opened 9-17 for this test (the fixture closes it again)
    const week = clockChangeWeek('spring');
    const day = week.change;
    await prepareDays(db, testSettings, [{ day, closed: false }]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const client = newClient(testBookings);
    await serverClock.set(week.clockAt);

    // Act: the client books 10:00, the owner opens the overview of the day
    const grid = new GridClient(page, testBookings, ownerPhone);
    await grid.showOffer(service.name, day.iso);
    const row = await grid.sendAccepted('10:00', client, day.iso, '11:00');
    const views = new TermViews(page);
    await views.expectTerm(new BookingPage(page).confirmationValue('Termín'), day, ['10:00']);
    await signInOwner(page, ownerPassword, testOwner);
    const overview = await views.openOverview(day.iso);

    // Assert: the row is 10:00-11:00; the database holds 08:00 UTC (summer time already at 10:00)
    await expect(overview.bookingRow(client.name)).toHaveCount(1);
    await expect(overview.bookingRow(client.name)).toHaveText(/^10:00–11:00 ·/);
    expect(await utcStartOf(db, row.id)).toBe(`${day.iso} 08:00`);
  },
);

// TC-05-65
// TK-05/AK4: Když je rezervace na den přechodu na zimní čas (nejbližší budoucí poslední neděle v říjnu) a klient zvolil 10:00, pak se na potvrzení i v přehledu majitelky ukáže 10:00.
// (zdroj: R-16/AK2)
test(
  'a booking on the day of the change to winter time at 10:00 is shown as 10:00 and stored as 09:00 UTC',
  { tag: ['@TK-05', '@TK-05/AK4', '@R-16/AK2', '@TC-05-65'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact, testOwner, ownerPassword }) => {
    // Arrange: the Sunday of the change, opened 9-17 for this test
    const week = clockChangeWeek('autumn');
    const day = week.change;
    await prepareDays(db, testSettings, [{ day, closed: false }]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const client = newClient(testBookings);
    await serverClock.set(week.clockAt);

    // Act: the client books 10:00, the owner opens the overview of the day
    const grid = new GridClient(page, testBookings, ownerPhone);
    await grid.showOffer(service.name, day.iso);
    const row = await grid.sendAccepted('10:00', client, day.iso, '11:00');
    const views = new TermViews(page);
    await views.expectTerm(new BookingPage(page).confirmationValue('Termín'), day, ['10:00']);
    await signInOwner(page, ownerPassword, testOwner);
    const overview = await views.openOverview(day.iso);

    // Assert: the row is 10:00-11:00; the database holds 09:00 UTC (winter time already at 10:00)
    await expect(overview.bookingRow(client.name)).toHaveCount(1);
    await expect(overview.bookingRow(client.name)).toHaveText(/^10:00–11:00 ·/);
    expect(await utcStartOf(db, row.id)).toBe(`${day.iso} 09:00`);
  },
);

// TC-05-66
// TK-05/AK5: Když se rezervace vytvoří v zimě (např. v únoru) na letní termín (např. 15. června v 10:00), pak se zobrazí v původně zvoleném pražském čase 10:00, ne posunutá o hodinu.
// (zdroj: R-16/AK3)
test(
  'a booking made in winter for a summer term is shown as 10:00, not 11:00, and stored as 08:00 UTC',
  { tag: ['@TK-05', '@TK-05/AK5', '@R-16/AK3', '@TC-05-66', '@core'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact, testOwner, ownerPassword }) => {
    // Arrange: the server clock is in winter (ten days before the March change), the term is the Thursday four days after the change
    const week = clockChangeWeek('spring');
    const day = daysAfter(week.change, 4);
    await prepareDays(db, testSettings, [{ day }]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const client = newClient(testBookings);
    await serverClock.set(week.clockAt);

    // Act: the client books 10:00, the owner opens the overview of the term
    const grid = new GridClient(page, testBookings, ownerPhone);
    await grid.showOffer(service.name, day.iso);
    const row = await grid.sendAccepted('10:00', client, day.iso, '11:00');
    const views = new TermViews(page);
    await views.expectTerm(new BookingPage(page).confirmationValue('Termín'), day, ['10:00']);
    await signInOwner(page, ownerPassword, testOwner);
    const overview = await views.openOverview(day.iso);

    // Assert: 10:00-11:00 in the overview; 08:00 UTC in the database (summer offset of the term, not of the day of booking)
    await expect(overview.bookingRow(client.name)).toHaveCount(1);
    await expect(overview.bookingRow(client.name)).toHaveText(/^10:00–11:00 ·/);
    expect(await utcStartOf(db, row.id)).toBe(`${day.iso} 08:00`);
  },
);

// TC-05-67
// TK-05/AK6: Když se rezervace vytvoří v létě (např. v září) na zimní termín (např. 15. prosince v 10:00), pak se zobrazí v původně zvoleném pražském čase 10:00, ne posunutá o hodinu.
// (zdroj: R-16/AK3)
test(
  'a booking made in summer for a winter term is shown as 10:00, not 09:00, and stored as 09:00 UTC',
  { tag: ['@TK-05', '@TK-05/AK6', '@R-16/AK3', '@TC-05-67', '@core'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact, testOwner, ownerPassword }) => {
    // Arrange: the server clock is in summer (ten days before the October change), the term is the Thursday four days after the change
    const week = clockChangeWeek('autumn');
    const day = daysAfter(week.change, 4);
    await prepareDays(db, testSettings, [{ day }]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const client = newClient(testBookings);
    await serverClock.set(week.clockAt);

    // Act: the client books 10:00, the owner opens the overview of the term
    const grid = new GridClient(page, testBookings, ownerPhone);
    await grid.showOffer(service.name, day.iso);
    const row = await grid.sendAccepted('10:00', client, day.iso, '11:00');
    const views = new TermViews(page);
    await views.expectTerm(new BookingPage(page).confirmationValue('Termín'), day, ['10:00']);
    await signInOwner(page, ownerPassword, testOwner);
    const overview = await views.openOverview(day.iso);

    // Assert: 10:00-11:00 in the overview; 09:00 UTC in the database (winter offset of the term, not of the day of booking)
    await expect(overview.bookingRow(client.name)).toHaveCount(1);
    await expect(overview.bookingRow(client.name)).toHaveText(/^10:00–11:00 ·/);
    expect(await utcStartOf(db, row.id)).toBe(`${day.iso} 09:00`);
  },
);
