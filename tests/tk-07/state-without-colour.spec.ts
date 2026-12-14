// TK-07 AK14: the states of a booking, the error messages and the chosen choices are known also without colour (a word, a role, a shape).
// Test cases: docs/test-cases/TK-07-pristupnost.md (TC-07-75, TC-07-76, TC-07-77). TC-07-78 is manual.
import { ERROR_TEXT } from '../../data/booking-data';
import { PLACE_CLIENT_HOME, PLACE_STUDIO, STATUS_WORDS } from '../../data/tk07-texts';
import { BookingPage } from '../../pages/booking-page';
import { OwnerLoginPage } from '../../pages/owner-login-page';
import { OwnerOverviewPage } from '../../pages/owner-overview-page';
import { choiceStyle, placeRadio } from '../../pages/tk07-choice-style';
import { signInOwner } from '../../support/overview-session';
import { uniqueName } from '../../support/services';
import { expect, prepareClientDay, prepareOwnerData, test, writeThreeStates } from '../../support/tk07-fixtures';

// TC-07-75
// TK-07/AK14: Když se projdou stavy rezervace, chybové hlášky a vybrané volby (místo, čas), pak se každý z nich pozná i bez barvy (vždy je i
// text nebo tvar, např. slovo „čeká na potvrzení“). (zdroj: N-2/AK5) Tady stav rezervace jako slovo v řádku.
test(
  'the state of a booking is told by a word in its row',
  { tag: ['@TK-07', '@TK-07/AK14', '@N-2/AK5', '@TC-07-75'] },
  async ({ page, db, testServices, testBookings, ownerPassword, testOwner }) => {
    // Arrange: three bookings of the test on D (pending, confirmed, cancelled); the owner is logged in
    const data = await prepareClientDay({ db, testServices });
    const names = await writeThreeStates(data, testBookings);
    await signInOwner(page, ownerPassword, testOwner);

    // Act: the overview of the day D
    const overview = new OwnerOverviewPage(page);
    expect(await overview.open(`/sprava?pohled=den&den=${data.day.iso}`)).toBe(200);
    await expect(overview.bookingRow(names.pending)).toBeVisible();

    // Assert: the row of every booking says its state in words, and the database holds the same states
    await expect(overview.bookingStatus(names.pending)).toHaveText(STATUS_WORDS.pending);
    await expect(overview.bookingStatus(names.confirmed)).toHaveText(STATUS_WORDS.confirmed);
    await expect(overview.bookingStatus(names.cancelled)).toHaveText(STATUS_WORDS.cancelled);
    expect((await testBookings.findByCustomerName(names.pending))[0].status).toBe('pending');
    expect((await testBookings.findByCustomerName(names.confirmed))[0].status).toBe('confirmed');
    expect((await testBookings.findByCustomerName(names.cancelled))[0].status).toBe('cancelled');
  },
);

// TC-07-76
// TK-07/AK14: (as above) Tady chybová hláška je věta a má roli alert.
// Also TK-07/AK15 and TC-07-80 for the phone message (Czech, names the phone): the former TC-07-80 part 1, removed as a duplicate on 2026-12-14.
test(
  'an error message is a sentence with the role alert, on the booking form and on the login',
  { tag: ['@TK-07', '@TK-07/AK14', '@TK-07/AK15', '@N-2/AK5', '@TC-07-76', '@TC-07-80'] },
  async ({ page, db, testServices, testBookings, ownerPassword, testOwner }) => {
    void testOwner;
    // Arrange: own service and free day D; the owner is not logged in
    const { service, day } = await prepareClientDay({ db, testServices });
    const clientName = uniqueName('QA Klient');
    testBookings.track(clientName);
    const booking = new BookingPage(page);
    await booking.open();
    await booking.showOffer(PLACE_STUDIO, service.name, day.iso);
    await expect(booking.submitButton).toBeEnabled();

    // Act and assert 1: a phone that is too short; the message is a visible sentence in an element with the role alert
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, '123');
    await booking.submitAndWaitForReply();
    await expect(booking.errorAlert).toBeVisible();
    await expect(booking.errorAlert).toContainText(ERROR_TEXT.INVALID_PHONE);
    console.log(`message about the phone: ${await booking.errorAlert.innerText()}`);

    // Act and assert 2: a wrong password on the login; the message is a visible sentence in an element with the role alert
    const login = new OwnerLoginPage(page);
    await login.open();
    await login.expectFormShown();
    await login.submitPassword(`${ownerPassword}-wrong`);
    await expect(login.wrongPasswordAlert).toBeVisible();
    await expect(login.wrongPasswordAlert).toHaveText('Nesprávné heslo.');
  },
);

// TC-07-77
// TK-07/AK14: (as above) Tady vybrané místo a vybraný čas se liší od nevybraných tvarem nebo tučností písma.
test(
  'the chosen place and the chosen time differ from the others by weight or border, not only by colour',
  { tag: ['@TK-07', '@TK-07/AK14', '@N-2/AK5', '@TC-07-77'] },
  async ({ page, db, testServices }) => {
    // Arrange: own service and free day D with at least two free times
    const { service, day } = await prepareClientDay({ db, testServices });
    const booking = new BookingPage(page);
    await booking.open();

    // Act: the place "U nás", the free times, the first time
    await booking.showOffer(PLACE_STUDIO, service.name, day.iso);
    await expect(booking.bookingForm).toBeVisible();
    expect(await booking.timeOptions.count(), 'free times of the day D').toBeGreaterThanOrEqual(2);
    const chosenTime = await booking.chooseFirstTime();

    // Assert 1: the chosen time is checked, and bolder or with a thicker border than an unchosen one
    const chosen = await choiceStyle(booking.timeOptions.first());
    const other = await choiceStyle(booking.timeOptions.last());
    expect(chosenTime).not.toBe('');
    expect(chosen.checked).toBe(true);
    expect(other.checked).toBe(false);
    expect(chosen.fontWeight > other.fontWeight || chosen.borderWidth > other.borderWidth, `time: chosen ${JSON.stringify(chosen)}, other ${JSON.stringify(other)}`).toBe(true);

    // Assert 2: the same for the place
    const place = await choiceStyle(placeRadio(page, PLACE_STUDIO));
    const otherPlace = await choiceStyle(placeRadio(page, PLACE_CLIENT_HOME));
    expect(place.checked).toBe(true);
    expect(otherPlace.checked).toBe(false);
    expect(place.fontWeight > otherPlace.fontWeight || place.borderWidth > otherPlace.borderWidth, `place: chosen ${JSON.stringify(place)}, other ${JSON.stringify(otherPlace)}`).toBe(true);
  },
);
