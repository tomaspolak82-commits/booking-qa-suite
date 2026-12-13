// TK-08 AK1 and AK2: every page of the client and of the administration has the footer with the sentence about the demo
// (spec R-19). Test cases: docs/test-cases/TK-08-jazyk-paticka-repozitar.md (TC-08-61 to TC-08-66).
import { FOOTER_SENTENCE, ADMIN_PAGES, NOT_FOUND_HEADING } from '../../data/tk08-language-footer';
import { TEST_SERVICE } from '../../data/booking-data';
import { BookingPage } from '../../pages/booking-page';
import { OwnerAdminPage } from '../../pages/owner-admin-page';
import { OwnerDetailPages } from '../../pages/owner-detail-pages';
import { OwnerLoginPage } from '../../pages/owner-login-page';
import { SitePage } from '../../pages/site-page';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { missingBookingPath, missingPagePath } from '../../support/missing-page';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { expect, test } from '../../support/tk08-fixtures';

// TC-08-61
// TK-08/AK1: Když se otevře stránka klienta (úvodní stránka, potvrzení po odeslání, chybová stránka), pak je v patičce věta
// „Ukázkový projekt – rezervace nejsou skutečné.“ (zdroj: R-19)
test('the home page has one footer with the demo sentence', { tag: ['@TK-08', '@TK-08/AK1', '@R-19', '@TC-08-61'] }, async ({ page }) => {
  // Act
  const booking = new BookingPage(page);
  await booking.open();

  // Assert: one footer, visible, with exactly the sentence, and the sentence appears once on the whole page
  const site = new SitePage(page);
  await expect(site.footer).toHaveCount(1);
  await expect(site.footer).toBeVisible();
  await expect(site.footer).toHaveText(FOOTER_SENTENCE);
  await expect(site.footerSentence(FOOTER_SENTENCE)).toHaveCount(1);
});

// TC-08-62
// TK-08/AK1: Když se otevře stránka klienta (úvodní stránka, potvrzení po odeslání, chybová stránka), pak je v patičce věta
// „Ukázkový projekt – rezervace nejsou skutečné.“ (zdroj: R-19) Tady potvrzení po odeslání rezervace.
test(
  'the confirmation after sending a booking still has the footer with the demo sentence',
  { tag: ['@TK-08', '@TK-08/AK1', '@R-19', '@TC-08-62'] },
  async ({ page, testServices, testBookings }) => {
    // Arrange: own service, own client, first open day from the day after tomorrow
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();

    // Act: send a valid booking at the studio
    const booking = new BookingPage(page);
    await booking.open();
    await booking.showOffer('U nás', service.name, day.iso);
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, uniquePhone());
    await booking.submit();

    // Assert: the confirmation first (otherwise the footer of the form before sending would be checked), then the footer
    await expect(booking.confirmationHeading).toBeVisible();
    await new SitePage(page).expectFooter(FOOTER_SENTENCE);
  },
);

// TC-08-63
// TK-08/AK1: Když se otevře stránka klienta (úvodní stránka, potvrzení po odeslání, chybová stránka), pak je v patičce věta
// „Ukázkový projekt – rezervace nejsou skutečné.“ (zdroj: R-19) Tady chybová stránka „nenalezeno“.
test('the page "not found" has the footer with the demo sentence', { tag: ['@TK-08', '@TK-08/AK1', '@R-19', '@TC-08-63'] }, async ({ page }) => {
  // Act: an address that exists nowhere
  const site = new SitePage(page);
  const answer = await site.goto(missingPagePath());

  // Assert: the server answers 404, the page is the Czech page "nenalezeno" and has the footer
  expect(answer.status()).toBe(404);
  await expect(site.notFoundHeading(NOT_FOUND_HEADING)).toBeVisible();
  await site.expectFooter(FOOTER_SENTENCE);
});

// TC-08-64
// TK-08/AK2: Když se otevře přihlašovací stránka správy a kterákoli stránka správy po přihlášení, pak je v patičce věta
// „Ukázkový projekt – rezervace nejsou skutečné.“ (zdroj: R-19) Tady přihlašovací stránka.
test('the login page of the administration has the footer with the demo sentence', { tag: ['@TK-08', '@TK-08/AK2', '@R-19', '@TC-08-64'] }, async ({ page }) => {
  // Act: a new browser without a login opens the administration
  const login = new OwnerLoginPage(page);
  await login.open();

  // Assert: the login form is shown (heading "Přihlášení" and the field "Heslo"), then the footer
  await login.expectFormShown();
  const site = new SitePage(page);
  await expect(site.footer).toHaveCount(1);
  await expect(site.footer).toBeVisible();
  await expect(site.footer).toHaveText(FOOTER_SENTENCE);
  await expect(site.footerSentence(FOOTER_SENTENCE)).toHaveCount(1);
});

// TC-08-65
// TK-08/AK2: Když se otevře přihlašovací stránka správy a kterákoli stránka správy po přihlášení, pak je v patičce věta
// „Ukázkový projekt – rezervace nejsou skutečné.“ (zdroj: R-19) Tady všech osm hlavních stránek po přihlášení.
test(
  'each of the eight main pages of the administration has the footer with the demo sentence',
  { tag: ['@TK-08', '@TK-08/AK2', '@R-19', '@TC-08-65'] },
  async ({ page, ownerPassword, testOwner }) => {
    // Arrange: the owner signs in
    const login = new OwnerLoginPage(page);
    const admin = new OwnerAdminPage(page);
    const site = new SitePage(page);
    await login.open();
    await login.expectFormShown();
    await login.signIn(ownerPassword, testOwner);

    // Act and assert: every page one by one; the navigation proves the owner is signed in (a redirect to the login would show the
    // form, which has a footer too), then the footer
    for (const adminPage of ADMIN_PAGES) {
      await test.step(`page ${adminPage.path} (${adminPage.name})`, async () => {
        await admin.open(adminPage.path);
        await site.expectPath(adminPage.path);
        await expect(site.pageHeading(adminPage.heading)).toBeVisible();
        await admin.expectNavigationShown();
        await login.expectFormAbsentInDocument();
        await site.expectFooter(FOOTER_SENTENCE);
      });
    }
  },
);

// TC-08-66
// TK-08/AK2: Když se otevře přihlašovací stránka správy a kterákoli stránka správy po přihlášení, pak je v patičce věta
// „Ukázkový projekt – rezervace nejsou skutečné.“ (zdroj: R-19) Tady detail rezervace, karta klienta a neexistující rezervace.
test(
  'the detail of a booking, the card of a client and the page "not found" in the administration have the footer',
  { tag: ['@TK-08', '@TK-08/AK2', '@R-19', '@TC-08-66'] },
  async ({ page, ownerPassword, testOwner, testServices, testBookings, testClientCards }) => {
    // Arrange: own service and booking, own client card; the owner signs in
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const bookingClientName = uniqueName('QA Klient');
    const bookingId = await testBookings.insertOccupying({
      service,
      isoDay: firstOpenDayFromDayAfterTomorrow().iso,
      from: '10:00',
      to: '11:00',
      status: 'pending',
      location: 'studio',
      address: null,
      customerName: bookingClientName,
      customerPhone: uniquePhone(),
    });
    const cardName = uniqueName('QA Karta');
    const cardId = await testClientCards.create(cardName, uniquePhone());

    const login = new OwnerLoginPage(page);
    const detail = new OwnerDetailPages(page);
    const site = new SitePage(page);
    await login.open();
    await login.expectFormShown();
    await login.signIn(ownerPassword, testOwner);

    // Act and assert 1: the detail of the booking shows the name of the prepared client and has the footer
    await detail.openBooking(bookingId);
    await expect(detail.bookingDetail).toContainText(bookingClientName);
    await site.expectFooter(FOOTER_SENTENCE);

    // Act and assert 2: the card shows the name of the prepared client and has the footer
    await detail.openClientCard(cardId);
    await expect(detail.clientCardHeading).toContainText(cardName);
    await site.expectFooter(FOOTER_SENTENCE);

    // Act and assert 3: a booking that does not exist gives the page "nenalezeno" with the footer
    await site.goto(missingBookingPath());
    await expect(site.notFoundHeading(NOT_FOUND_HEADING)).toBeVisible();
    await site.expectFooter(FOOTER_SENTENCE);
  },
);
