// TK-07 AK8 and AK9: the automatic check axe-core (WCAG 2.0, 2.1, 2.2, levels A and AA) finds no violation on the pages of the client,
// also with an error message. Test cases: docs/test-cases/TK-07-pristupnost.md (TC-07-61, TC-07-62, TC-07-64).
import { ERROR_TEXT } from '../../data/booking-data';
import { BookingPage } from '../../pages/booking-page';
import { Tk07Pages } from '../../pages/tk07-admin-pages';
import { missingPagePath } from '../../support/missing-page';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { expectNoAxeViolations } from '../../support/tk07-axe';
import { expect, prepareClientDay, test } from '../../support/tk07-fixtures';

// TC-07-61
// TK-07/AK8: Když se spustí automatická kontrola axe-core (pravidla WCAG 2.0, 2.1 a 2.2, úroveň A a AA) na každé stránce klienta i správy,
// pak nenajde žádné porušení. (zdroj: N-2/AK1) Tady úvodní stránka bez místa, s místem „U nás“ a s místem „U vás doma“.
test(
  'the home page of the client passes the axe check without a place, at the studio and at the client home',
  { tag: ['@TK-07', '@TK-07/AK8', '@N-2/AK1', '@TC-07-61'] },
  async ({ page, db, testServices }) => {
    // Arrange: own active service and own free day D
    const { service, day } = await prepareClientDay({ db, testServices });
    const booking = new BookingPage(page);

    // Act and assert 1: the home page before a place is chosen
    await booking.open();
    await expect(booking.sectionHeading).toBeVisible();
    await expectNoAxeViolations(page, 'home page without a place');

    // Act and assert 2: the place "U nás" with the free times
    await booking.showOffer('U nás', service.name, day.iso);
    await expect(booking.bookingForm).toBeVisible();
    await expect(booking.timeOptions).not.toHaveCount(0);
    await expectNoAxeViolations(page, 'home page, U nás', true);

    // Act and assert 3: the place "U vás doma" with the free times and the field for the address
    await booking.showOffer('U vás doma (přijedeme za vámi)', service.name, day.iso);
    await expect(booking.bookingForm).toBeVisible();
    await expect(booking.timeOptions).not.toHaveCount(0);
    await expect(booking.addressField).toBeVisible();
    await expectNoAxeViolations(page, 'home page, U vás doma', true);
  },
);

// TC-07-62
// TK-07/AK8: Když se spustí automatická kontrola axe-core (pravidla WCAG 2.0, 2.1 a 2.2, úroveň A a AA) na každé stránce klienta i správy,
// pak nenajde žádné porušení. (zdroj: N-2/AK1) Tady potvrzení po odeslání a stránka „Stránka nenalezena“.
test(
  'the confirmation of a booking and the page "not found" pass the axe check',
  { tag: ['@TK-07', '@TK-07/AK8', '@N-2/AK1', '@TC-07-62'] },
  async ({ page, db, testServices, testBookings }) => {
    // Arrange
    const { service, day } = await prepareClientDay({ db, testServices });
    const clientName = uniqueName('QA Klient');
    testBookings.track(clientName);
    const booking = new BookingPage(page);
    await booking.open();
    await booking.showOffer('U nás', service.name, day.iso);

    // Act 1: a valid booking at the studio
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, uniquePhone());
    await booking.submit();

    // Assert 1: the confirmation says the booking waits for confirmation, and axe finds nothing; the booking is really in the database
    await expect(booking.confirmationHeading).toBeVisible();
    await expect(booking.pendingSentence).toBeVisible();
    await expectNoAxeViolations(page, 'confirmation');
    expect(await testBookings.findByCustomerName(clientName)).toHaveLength(1);

    // Act and assert 2: an address that exists nowhere
    await new Tk07Pages(page).openNotFound(missingPagePath());
    await expectNoAxeViolations(page, 'page not found');
  },
);

// TC-07-64
// TK-07/AK9: Když se stejná kontrola spustí na stránce klienta i správy ve stavu s chybovou hláškou (např. odeslání s prázdným jménem),
// pak také nenajde žádné porušení. (zdroj: N-2/AK1) Tady formulář klienta s hláškou o jménu a potom o telefonu.
test(
  'the booking form with an error message passes the axe check, for the name and for the phone',
  { tag: ['@TK-07', '@TK-07/AK9', '@N-2/AK1', '@TC-07-64'] },
  async ({ page, db, testServices, testBookings }) => {
    // Arrange: the first name is only spaces (the browser lets it through, the server refuses it); the second is valid
    const { service, day } = await prepareClientDay({ db, testServices });
    const spacesName = '   ';
    const validName = uniqueName('QA Klient');
    testBookings.track(validName);
    const booking = new BookingPage(page);
    await booking.open();
    await booking.showOffer('U nás', service.name, day.iso);
    await expect(booking.submitButton).toBeEnabled();

    // Act 1: a name of spaces, a valid phone
    await booking.chooseFirstTime();
    await booking.fillClient(spacesName, uniquePhone());
    await booking.submitAndWaitForReply();

    // Assert 1: an error message is on the page, and axe finds nothing
    await expect(booking.errorAlert).toBeVisible();
    const nameError = (await booking.errorAlert.innerText()).trim();
    expect(nameError).not.toBe('');
    await expectNoAxeViolations(page, 'error about the name', true);

    // Act 2: a valid name, the phone "123"
    await booking.fillClient(validName, '123');
    await booking.submitAndWaitForReply();

    // Assert 2: a new error about the phone, other than the first, and axe finds nothing
    await expect(booking.errorAlert).toContainText(ERROR_TEXT.INVALID_PHONE);
    expect((await booking.errorAlert.innerText()).trim()).not.toBe(nameError);
    await expectNoAxeViolations(page, 'error about the phone', true);

    // Assert 3: nothing was saved
    expect(await testBookings.findByCustomerName(validName)).toHaveLength(0);
    expect(await testBookings.findByCustomerName(spacesName)).toHaveLength(0);
  },
);
