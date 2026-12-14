// TK-05 AK1 and AK2: a booking at 10:00 Prague time is stored as 09:00 UTC in winter and 08:00 UTC in summer, and shown as 10:00.
// Test cases: docs/test-cases/TK-05-ukladani-a-zobrazeni-casu.md (TC-05-61 to TC-05-63).
import { TEST_SERVICE } from '../../data/booking-data';
import { BookingPage } from '../../pages/booking-page';
import { GridClient } from '../../pages/booking-grid';
import { OwnerBookingDetailPage } from '../../pages/owner-booking-detail-page';
import { TermViews } from '../../pages/tk05-term-views';
import { newClient } from '../../support/clients';
import { clockChangeWeek, prepareDays } from '../../support/clock-days';
import { daysAfter } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { expect, test } from '../../support/tk05-fixtures';
import { setOwnerPhone } from '../../support/gaps';
import { signInOwner } from '../../support/overview-session';
import { uniqueName } from '../../support/services';
import { utcStartOf } from '../../support/tk05-utc';

// TC-05-61
// TK-05/AK1: Když se v zimním období uloží rezervace na 10:00 pražského času, pak je v databázi uložená jako 09:00 UTC a na obrazovkách se ukáže jako 10:00.
// (zdroj: R-16/AK1, R-16)
test(
  'a winter booking at 10:00 is stored as 09:00 UTC and shown as 10:00',
  { tag: ['@TK-05', '@TK-05/AK1', '@R-16/AK1', '@R-16', '@TC-05-61'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact, testOwner, ownerPassword }) => {
    // Arrange: Thursday three days before the last Sunday of March (winter time), open 9-17, empty; own service and client
    const week = clockChangeWeek('spring');
    const day = daysAfter(week.change, -3);
    await prepareDays(db, testSettings, [{ day }]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const client = newClient(testBookings);
    await serverClock.set(week.clockAt);

    // Act 1-2: the client books 10:00 at the studio
    const grid = new GridClient(page, testBookings, ownerPhone);
    await grid.showOffer(service.name, day.iso);
    const row = await grid.sendAccepted('10:00', client, day.iso, '11:00');
    const views = new TermViews(page);

    // Assert: the confirmation shows the day and 10:00
    await views.expectTerm(new BookingPage(page).confirmationValue('Termín'), day, ['10:00']);

    // Act 3: the owner opens the overview of the day; the row is 10:00-11:00
    await signInOwner(page, ownerPassword, testOwner);
    const overview = await views.openOverview(day.iso);
    await expect(overview.bookingRow(client.name)).toHaveCount(1);
    await expect(overview.bookingRow(client.name)).toHaveText(/^10:00–11:00 ·/);

    // Act 4: the detail shows 10:00-11:00 as well
    await new OwnerBookingDetailPage(page).open(row.id);
    await views.expectTerm(views.detailTerm, day, ['10:00', '11:00']);

    // Assert: the database holds 09:00 UTC of the same day
    expect(await utcStartOf(db, row.id)).toBe(`${day.iso} 09:00`);
  },
);

// TC-05-62
// TK-05/AK1: Když se v zimním období uloží rezervace na 10:00 pražského času, pak je v databázi uložená jako 09:00 UTC a na obrazovkách se ukáže jako 10:00.
// (zdroj: R-16/AK1, R-16) Tady hranice: 00:30 pražského času je ve světovém čase ještě předchozí den.
test(
  'a winter booking at 00:30 is stored as 23:30 UTC of the day before and shown on its own day',
  { tag: ['@TK-05', '@TK-05/AK1', '@R-16/AK1', '@R-16', '@TC-05-62', '@core'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact, testOwner, ownerPassword }) => {
    // Arrange: the same winter Thursday, open from 0:00 to 24:00 for this test (the fixture puts the weekday back)
    const week = clockChangeWeek('spring');
    const day = daysAfter(week.change, -3);
    const before = daysAfter(day, -1);
    await requireEmptyDays(db, [day.iso]);
    await testSettings.useRules();
    await testSettings.setWeekday(day.iso, { closed: false, opensAt: '00:00', closesAt: '24:00' });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const client = newClient(testBookings);
    await serverClock.set(week.clockAt);

    // Act 1-2: 00:30 is offered (the preparation worked), the client books it
    const grid = new GridClient(page, testBookings, ownerPhone);
    const offered = await grid.showOffer(service.name, day.iso);
    expect(offered).toContain('00:30');
    const row = await grid.sendAccepted('00:30', client, day.iso, '01:30');
    const views = new TermViews(page);

    // Assert: the confirmation shows the day Z and 00:30
    await views.expectTerm(new BookingPage(page).confirmationValue('Termín'), day, ['00:30']);

    // Act 3: the overview of the day Z has the row 00:30-01:30
    await signInOwner(page, ownerPassword, testOwner);
    const overview = await views.openOverview(day.iso);
    await expect(overview.bookingRow(client.name)).toHaveCount(1);
    await expect(overview.bookingRow(client.name)).toHaveText(/^00:30–01:30 ·/);

    // Act 4: the overview of the day before has no row of this client
    const overviewBefore = await views.openOverview(before.iso);
    await expect(overviewBefore.bookingRow(client.name)).toHaveCount(0);

    // Assert: the database holds 23:30 UTC of the day before
    expect(await utcStartOf(db, row.id)).toBe(`${before.iso} 23:30`);
  },
);

// TC-05-63
// TK-05/AK2: Když se v letním období uloží rezervace na 10:00 pražského času, pak je v databázi uložená jako 08:00 UTC a na obrazovkách se ukáže jako 10:00.
// (zdroj: R-16/AK1, R-16)
test(
  'a summer booking at 10:00 is stored as 08:00 UTC and shown as 10:00',
  { tag: ['@TK-05', '@TK-05/AK2', '@R-16/AK1', '@R-16', '@TC-05-63'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact, testOwner, ownerPassword }) => {
    // Arrange: Thursday three days before the last Sunday of October (still summer time)
    const week = clockChangeWeek('autumn');
    const day = daysAfter(week.change, -3);
    await prepareDays(db, testSettings, [{ day }]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const client = newClient(testBookings);
    await serverClock.set(week.clockAt);

    // Act 1-2: the client books 10:00 at the studio
    const grid = new GridClient(page, testBookings, ownerPhone);
    await grid.showOffer(service.name, day.iso);
    const row = await grid.sendAccepted('10:00', client, day.iso, '11:00');
    const views = new TermViews(page);

    // Assert: the confirmation shows the day and 10:00
    await views.expectTerm(new BookingPage(page).confirmationValue('Termín'), day, ['10:00']);

    // Act 3: the overview row is 10:00-11:00
    await signInOwner(page, ownerPassword, testOwner);
    const overview = await views.openOverview(day.iso);
    await expect(overview.bookingRow(client.name)).toHaveCount(1);
    await expect(overview.bookingRow(client.name)).toHaveText(/^10:00–11:00 ·/);

    // Act 4: the detail shows 10:00-11:00
    await new OwnerBookingDetailPage(page).open(row.id);
    await views.expectTerm(views.detailTerm, day, ['10:00', '11:00']);

    // Assert: the database holds 08:00 UTC of the same day
    expect(await utcStartOf(db, row.id)).toBe(`${day.iso} 08:00`);
  },
);
