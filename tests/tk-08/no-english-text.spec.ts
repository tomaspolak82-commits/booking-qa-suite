// TK-08 AK4: no visible English text (headings, labels, buttons, alerts) on the pages of the client and of the administration.
// Test case: docs/test-cases/TK-08-jazyk-paticka-repozitar.md (TC-08-69). The case is one scenario with 12 steps; it runs as three
// tests with the same tag, one per part (client pages, login of the administration, signed-in pages), because the login limits
// the attempts per address and the three parts need different data. The search proves only the absence of the listed terms:
// completeness is the manual TC-08-70.
import { CLIENT_HOME_PLACE, ERROR_TEXT, NAME_5_SPACES, TEST_SERVICE, VALID_ADDRESS } from '../../data/booking-data';
import { ADMIN_PAGES, NOT_FOUND_HEADING } from '../../data/tk08-language-footer';
import { BookingPage } from '../../pages/booking-page';
import { OwnerAdminPage } from '../../pages/owner-admin-page';
import { OwnerDetailPages } from '../../pages/owner-detail-pages';
import { OwnerLoginPage } from '../../pages/owner-login-page';
import { SitePage } from '../../pages/site-page';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { expectNoEnglishText, proveSearchFindsSomething } from '../../support/english-check';
import { missingBookingPath, missingPagePath } from '../../support/missing-page';
import { randomPassword } from '../../support/owner';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { expect, test } from '../../support/tk08-fixtures';

// TC-08-69, part 1: steps 1 to 7 (the pages of the client)
// TK-08/AK4: Když se projdou stránky klienta i správy, pak v nich není viditelný anglický text (nadpisy, popisky, tlačítka,
// hlášky). (zdroj: N-4)
test(
  'no English term on the pages of the client: the home page, both offers, two error messages, the confirmation and "not found"',
  { tag: ['@TK-08', '@TK-08/AK4', '@N-4', '@TC-08-69'] },
  async ({ page, db, testServices, testBookings }) => {
    // Arrange: own service, own client, the first open day from the day after tomorrow without bookings of others
    proveSearchFindsSomething();
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();
    await requireEmptyDays(db, [day.iso]);
    const booking = new BookingPage(page);
    const site = new SitePage(page);

    // Step 1: the home page
    await booking.open();
    await expect(booking.sectionHeading).toBeVisible();
    await expectNoEnglishText(page, 'home page');

    // Step 2: the offer "U nás" with the booking form
    await booking.showOffer('U nás', service.name, day.iso);
    await expect(booking.submitButton).toBeVisible();
    await expectNoEnglishText(page, 'offer at the studio with the form');

    // Step 3: the offer "U vás doma" with the address field and its hint
    await booking.showOffer(CLIENT_HOME_PLACE, service.name, day.iso);
    await expect(booking.addressField).toBeVisible();
    const withAddress = await expectNoEnglishText(page, 'offer at the client home with the address field');
    expect(withAddress.hints.length, 'hints of the fields (phone and address) were read').toBeGreaterThanOrEqual(2);

    // Step 4: a valid name and the phone "123" are refused; read the alert
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, '123');
    await booking.fillAddress(VALID_ADDRESS);
    await booking.submitAndWaitForReply();
    await expect(booking.errorAlert).toContainText(ERROR_TEXT.INVALID_PHONE);
    const phoneError = await expectNoEnglishText(page, 'alert of the wrong phone');
    expect(phoneError.alerts.length, 'the alert of the wrong phone was read').toBeGreaterThan(0);

    // Step 5: a name of spaces and a valid phone are refused; read the alert
    await booking.fillClient(NAME_5_SPACES, uniquePhone());
    await booking.fillAddress(VALID_ADDRESS);
    await booking.submitAndWaitForReply();
    await expect(booking.errorAlert).toContainText(ERROR_TEXT.INVALID_INPUT);
    const nameError = await expectNoEnglishText(page, 'alert of the name made of spaces');
    expect(nameError.alerts.length, 'the alert of the name made of spaces was read').toBeGreaterThan(0);

    // Step 6: a valid booking; read the confirmation
    await booking.fillClient(clientName, uniquePhone());
    await booking.fillAddress(VALID_ADDRESS);
    await booking.submitAndWaitForReply();
    await expect(booking.confirmationHeading).toBeVisible();
    const confirmation = await expectNoEnglishText(page, 'confirmation of the booking');
    expect(confirmation.notices.length, 'the message of the confirmation was read').toBeGreaterThan(0);

    // Step 7: an address that does not exist; the term "404" is searched here too
    await site.goto(missingPagePath());
    await expect(site.notFoundHeading(NOT_FOUND_HEADING)).toBeVisible();
    const notFound = await expectNoEnglishText(page, 'page not found', { notFoundPage: true });
    expect(notFound.notices.length, 'the paragraph of the page not found was read').toBeGreaterThan(0);
    expect(notFound.links.length, 'the back link of the page not found was read').toBeGreaterThan(0);
  },
);

// TC-08-69, part 2: steps 8 and 9 (the login page of the administration)
// TK-08/AK4: Když se projdou stránky klienta i správy, pak v nich není viditelný anglický text (nadpisy, popisky, tlačítka,
// hlášky). (zdroj: N-4)
test(
  'no English term on the login page and in the message about a wrong password',
  { tag: ['@TK-08', '@TK-08/AK4', '@N-4', '@TC-08-69'] },
  async ({ page, testOwner }) => {
    // Arrange: the attempts of this test's address are cleaned by the fixture testOwner
    proveSearchFindsSomething();
    const login = new OwnerLoginPage(page);
    void testOwner;

    // Step 8: the login page
    await login.open();
    await login.expectFormShown();
    const form = await expectNoEnglishText(page, 'login page of the administration');
    expect(form.buttons.length, 'the button of the login form was read').toBeGreaterThan(0);

    // Step 9: a wrong password; read the alert
    await login.submitPassword(randomPassword(20));
    await expect(login.wrongPasswordAlert).toHaveText('Nesprávné heslo.');
    const wrong = await expectNoEnglishText(page, 'alert of the wrong password');
    expect(wrong.alerts.length, 'the alert of the wrong password was read').toBeGreaterThan(0);
  },
);

// TC-08-69, part 3: steps 10 and 11 (the pages of the administration after the login)
// TK-08/AK4: Když se projdou stránky klienta i správy, pak v nich není viditelný anglický text (nadpisy, popisky, tlačítka,
// hlášky). (zdroj: N-4)
test(
  'no English term on the eight main pages of the administration, the detail of a booking and the card of a client',
  { tag: ['@TK-08', '@TK-08/AK4', '@N-4', '@TC-08-69'] },
  async ({ page, ownerPassword, testOwner, testServices, testBookings, testClientCards }) => {
    // Arrange: own service, booking and client card; the owner signs in
    proveSearchFindsSomething();
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const bookingId = await testBookings.insertOccupying({
      service,
      isoDay: firstOpenDayFromDayAfterTomorrow().iso,
      from: '10:00',
      to: '11:00',
      status: 'pending',
      location: 'studio',
      address: null,
      customerName: uniqueName('QA Klient'),
      customerPhone: uniquePhone(),
    });
    const cardId = await testClientCards.create(uniqueName('QA Karta'), uniquePhone());
    const login = new OwnerLoginPage(page);
    const admin = new OwnerAdminPage(page);
    const detail = new OwnerDetailPages(page);
    const site = new SitePage(page);
    await login.open();
    await login.expectFormShown();
    await login.signIn(ownerPassword, testOwner);

    // Step 10: the eight main pages; the navigation proves the owner is signed in and the page is drawn
    for (const adminPage of ADMIN_PAGES) {
      await test.step(`page ${adminPage.path} (${adminPage.name})`, async () => {
        await admin.open(adminPage.path);
        await site.expectPath(adminPage.path);
        await expect(site.pageHeading(adminPage.heading)).toBeVisible();
        await admin.expectNavigationShown();
        await login.expectFormAbsentInDocument();
        const read = await expectNoEnglishText(page, `administration: ${adminPage.name}`);
        expect(read.links.length, `links of the navigation were read on ${adminPage.path}`).toBeGreaterThan(0);
      });
    }

    // Step 11: the detail of the booking and the card of the client
    await detail.openBooking(bookingId);
    await expect(detail.bookingDetail).toBeVisible();
    const bookingPage = await expectNoEnglishText(page, 'administration: detail of a booking');
    expect(bookingPage.terms.length, 'terms (dt) of the detail of a booking were read').toBeGreaterThan(0);
    await detail.openClientCard(cardId);
    await expect(detail.clientCardHeading).toBeVisible();
    await expectNoEnglishText(page, 'administration: card of a client');

    // The page "nenalezeno" of the administration (a booking that does not exist) is checked with the term "404" as well
    await site.goto(missingBookingPath());
    await expect(site.notFoundHeading(NOT_FOUND_HEADING)).toBeVisible();
    const adminNotFound = await expectNoEnglishText(page, 'administration: page not found', { notFoundPage: true });
    expect(adminNotFound.notices.length, 'the paragraph of the page not found was read').toBeGreaterThan(0);
    expect(adminNotFound.links.length, 'the back link of the page not found was read').toBeGreaterThan(0);
  },
);
