// US-05 AK4, AK11, AK18, AK22: the empty address at the studio, the check against robots (ALTCHA) and the double click.
// Test cases: docs/test-cases/US-05-odolnost-odeslani.md, part A (TC-05-28 to TC-05-31 and TC-05-36).
import { ERROR_TEXT, PHONE_WITH_LETTERS, TEST_SERVICE, VERIFYING_TEXT_START } from '../../data/booking-data';
import { BookingPage } from '../../pages/booking-page';
import { clientAddressOf } from '../../support/audit';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';

// TC-05-28
// US-05/AK11: Když klient zvolí místo „U nás“, pak se adresa nevyžaduje a prázdná adresa odeslání nebrání. (zdroj: R-09, R-09/AK1)
test(
  'an empty address field sent with the form at the studio does not block the booking and no address is saved',
  { tag: ['@US-05', '@US-05/AK11', '@R-09/AK1', '@TC-05-28'] },
  async ({ page, testServices, testBookings }) => {
    // Arrange: own service, own client, first open day from the day after tomorrow
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();

    // Act: the form gets the field "address" with an empty value (the same intervention as in TC-05-03, without text)
    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer('U nás', service.name, day.iso);
    await booking.addHiddenAddress('');
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, phone);
    const sent = await booking.submit();

    // Assert: the request really carried the field, empty (without it the scenario is not what the test case describes)
    expect(sent.fieldValue('address')).toBe('');
    await expect(booking.confirmationHeading).toBeVisible();
    const stored = await testBookings.findByCustomerName(clientName);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ status: 'pending', location: 'studio', customerAddress: null });
  },
);

// TC-05-29
// US-05/AK4: Když klient otevře formulář, pak se ověření ALTCHA vyřeší samo bez kliknutí na hádanku a během výpočtu formulář ukazuje „Ověřujeme…“. (zdroj: F-5, F-5/AK1)
// Tady část o vyřešení bez zásahu klienta.
test(
  'the check against robots solves itself: no checkbox to tick and one click on submit saves the booking',
  { tag: ['@US-05', '@US-05/AK4', '@F-5/AK1', '@TC-05-29'] },
  async ({ page, testServices, testBookings }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();

    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer('U nás', service.name, day.iso);
    // The form is on the page (its fields are there), and nothing in it is a checkbox for the client to tick.
    await expect(booking.timeOptions.first()).toBeVisible();
    await expect(booking.visibleCheckboxes).toHaveCount(0);
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, phone);
    const sent = await booking.submit();

    // The widget's solution travelled with the form, although the client did nothing but send it.
    const solution = sent.fieldValue('altcha');
    expect(solution).toBeDefined();
    expect(solution).not.toBe('');
    await expect(booking.confirmationHeading).toBeVisible();
    const stored = await testBookings.findByCustomerName(clientName);
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe('pending');
  },
);

// TC-05-30
// US-05/AK4: Když klient otevře formulář, pak se ověření ALTCHA vyřeší samo bez kliknutí na hádanku a během výpočtu formulář ukazuje „Ověřujeme…“. (zdroj: F-5, F-5/AK1)
// US-05/AK22: Když probíhá ověření ALTCHA, pak je tlačítko Odeslat vypnuté a ukazuje se text začínající „Ověřujeme“. (zdroj: F-5/AK1)
test(
  'while the check against robots runs the submit button is disabled and the form shows "Ověřujeme", then the form is sent by itself',
  { tag: ['@US-05', '@US-05/AK4', '@US-05/AK22', '@F-5/AK1', '@TC-05-30'] },
  async ({ page, testServices, testBookings }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();

    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer('U nás', service.name, day.iso);
    // The network is slow: the answer to the widget's request for a challenge is held, so the check lasts until released.
    const releaseChallenge = await booking.holdAltchaChallenge();
    const requests = booking.watchSubmissionAnswers();
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, phone);

    // Before the click the button is enabled and the text is not there, so the click caused what follows.
    await expect(booking.submitButton).toBeEnabled();
    await expect(booking.verifyingText(VERIFYING_TEXT_START)).toHaveCount(0);

    await booking.clickSubmit();

    // During the check: button disabled, text shown, nothing sent, nothing saved.
    await expect(booking.submitButton).toBeDisabled();
    await expect(booking.verifyingText(VERIFYING_TEXT_START)).toBeVisible();
    expect(requests.sent()).toBe(0);
    expect(await testBookings.findByCustomerName(clientName)).toHaveLength(0);

    // The check ends: the form is sent by itself and the booking is saved.
    releaseChallenge();
    await expect(booking.confirmationHeading).toBeVisible();
    expect(requests.sent()).toBe(1);
    const stored = await testBookings.findByCustomerName(clientName);
    expect(stored).toHaveLength(1);
  },
);

// TC-05-31
// US-05/AK22: Když probíhá ověření ALTCHA, pak je tlačítko Odeslat vypnuté a ukazuje se text začínající „Ověřujeme“. (zdroj: F-5/AK1)
// Tady část o konci ověření: tlačítko zase povolené a text pryč, i když aplikace údaje odmítla.
test(
  'after the check against robots ends the button is enabled again and "Ověřujeme" is gone, also after a refusal',
  { tag: ['@US-05', '@US-05/AK22', '@F-5/AK1', '@TC-05-31'] },
  async ({ page, testServices, testBookings }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();

    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer('U nás', service.name, day.iso);
    const releaseChallenge = await booking.holdAltchaChallenge();
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, PHONE_WITH_LETTERS);
    await booking.clickSubmit();
    await expect(booking.submitButton).toBeDisabled();
    await expect(booking.verifyingText(VERIFYING_TEXT_START)).toBeVisible();

    // The check ends and the application refuses the phone. No refusal is on the page before this answer, so the
    // alert is the answer to this submission.
    releaseChallenge();
    await expect(booking.errorAlert).toContainText(ERROR_TEXT.INVALID_PHONE);
    await expect(booking.submitButton).toBeEnabled();
    await expect(booking.verifyingText(VERIFYING_TEXT_START)).toHaveCount(0);
    await expect(booking.confirmation).toBeHidden();

    // The form is still usable: the corrected phone is saved (the challenge is not held any more).
    await booking.fillPhone(phone);
    await booking.submitAndWaitForReply();
    await expect(booking.confirmationHeading).toBeVisible();
    const stored = await testBookings.findByCustomerName(clientName);
    expect(stored).toHaveLength(1);
    expect(stored[0].customerPhone).toBe(phone);
  },
);

// TC-05-36
// US-05/AK18: Když klient udělá dvojklik na odeslání nebo odešle tentýž formulář opakovaně, pak se uloží jediná rezervace. (zdroj: F-6/AK3)
test(
  'a double click on submit saves a single booking and the client sees the confirmation',
  { tag: ['@US-05', '@US-05/AK18', '@F-6/AK3', '@TC-05-36'] },
  async ({ page, extraHTTPHeaders, testServices, testBookings, testAudit }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();
    const clientAddress = clientAddressOf(extraHTTPHeaders);
    const submissionsBefore = await testAudit.submissionsFor(clientAddress);

    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer('U nás', service.name, day.iso);
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, phone);
    const requests = booking.watchSubmissionAnswers();
    await booking.doubleClickSubmit();

    // The outcome: the confirmation, and after every request that left has been answered it is still the confirmation
    // (a second answer with an error would replace it). The number of requests (1 or 2) is not prescribed, only recorded.
    await expect(booking.confirmationHeading).toBeVisible();
    await expect.poll(() => requests.unanswered()).toBe(0);
    const sentAtConfirmation = requests.sent();
    await test.info().attach('submission-requests', { body: String(sentAtConfirmation), contentType: 'text/plain' });
    await expect(booking.confirmationHeading).toBeVisible();
    await expect(booking.pageErrorAlert).toHaveCount(0);

    // Exactly one booking, one audit record and one counted submission for this client's address.
    const byName = await testBookings.findByCustomerName(clientName);
    expect(byName).toHaveLength(1);
    expect(await testBookings.findByPhone(phone)).toHaveLength(1);
    expect(await testAudit.bookingCreatedFor(byName[0].id)).toBe(1);
    expect((await testAudit.submissionsFor(clientAddress)) - submissionsBefore).toBe(1);

    // Nothing was sent after the confirmation appeared (a late second send would show up here, not before): same number
    // of requests, none unanswered, the confirmation still on the page and no error.
    expect(requests.sent()).toBe(sentAtConfirmation);
    expect(requests.unanswered()).toBe(0);
    await expect(booking.confirmationHeading).toBeVisible();
    await expect(booking.pageErrorAlert).toHaveCount(0);
  },
);
