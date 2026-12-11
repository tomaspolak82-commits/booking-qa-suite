// US-05 AK23: a page opened without JavaScript cannot finish a booking and shows the owner's contact phone.
// Test cases: docs/test-cases/US-05-odolnost-odeslani.md (TC-05-40 and TC-05-43; TC-05-43 follows Tomáš's answer to Q1: the
// phone must be on the page at once, not only inside the form).
import { NO_FREE_TIME_TEXT, NO_SCRIPT_TEXT, OWNER_CONTACT_PHONE, STUDIO_OPENING, TEST_SERVICE } from '../../data/booking-data';
import { BookingPage } from '../../pages/booking-page';
import { PageWithoutJavaScript } from '../../pages/page-without-javascript';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';

// TC-05-40
// US-05/AK23: Když klient otevře stránku bez JavaScriptu, pak rezervaci přes web nelze dokončit a stránka ukáže kontaktní telefon majitelky. (zdroj: F-5)
// Tady část o větě s telefonem ve formuláři a o nedokončené rezervaci.
test(
  'without JavaScript the form shows the sentence with the owner phone and the booking is not made, with JavaScript the same data is saved',
  { tag: ['@US-05', '@US-05/AK23', '@F-5', '@TC-05-40'] },
  async ({ page, browser, testServices, testBookings, testContact }) => {
    // Arrange: own service, client and owner's phone
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();
    await testContact.set(OWNER_CONTACT_PHONE);
    const ownerPhone = await testContact.current();

    // Act: a browser without JavaScript chooses the offer (a plain GET form) and fills in the form
    const withoutScript = await browser.newContext({ javaScriptEnabled: false });
    try {
      const plainPage = await withoutScript.newPage();
      const booking = new BookingPage(plainPage);
      const view = new PageWithoutJavaScript(plainPage);
      await booking.open();
      // The page with the booking section has loaded (without this check a missing section would only show as a long wait
      // for the first radio button).
      await expect(booking.sectionHeading).toBeVisible();
      await booking.chooseOffer('U nás', service.name, day.iso);

      // Assert: the sentence and the phone link that belongs to it
      await expect(view.noScriptParagraph(NO_SCRIPT_TEXT)).toBeVisible();
      await expect(view.noScriptPhoneLink(NO_SCRIPT_TEXT)).toHaveText(ownerPhone);
      await expect(view.noScriptPhoneLink(NO_SCRIPT_TEXT)).toHaveAttribute('href', `tel:${ownerPhone.replaceAll(' ', '')}`);

      // Act: the client tries to send the form anyway
      await booking.chooseFirstTime();
      await booking.fillClient(clientName, phone);
      await view.afterFormPost(() => booking.clickSubmit());

      // Assert: no booking and no confirmation
      await expect(booking.confirmation).toBeHidden();
      expect(await testBookings.findByCustomerName(clientName)).toHaveLength(0);
      expect(await testBookings.findByPhone(phone)).toHaveLength(0);
    } finally {
      await withoutScript.close();
    }

    // Control run: the same data with JavaScript is saved, so the reason above was the missing JavaScript, not the data
    const control = new BookingPage(page);
    await control.open();
    await control.chooseOffer('U nás', service.name, day.iso);
    await control.chooseFirstTime();
    await control.fillClient(clientName, phone);
    await control.submit();
    await expect(control.confirmationHeading).toBeVisible();
    expect(await testBookings.findByCustomerName(clientName)).toHaveLength(1);
  },
);

// TC-05-43
// US-05/AK23: Když klient otevře stránku bez JavaScriptu, pak rezervaci přes web nelze dokončit a stránka ukáže kontaktní telefon majitelky. (zdroj: F-5)
// Doslovné čtení podle odpovědi na Q1: telefon je vidět hned po otevření stránky a i ve dni bez volného času.
test(
  'without JavaScript the owner phone is on the page at once and also on a day without a free time',
  { tag: ['@US-05', '@US-05/AK23', '@F-5', '@TC-05-43'] },
  async ({ page, browser, testServices, testBookings, testContact }) => {
    // Arrange: own service, the owner's phone, and the day filled with own bookings so that it offers no time
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const day = firstOpenDayFromDayAfterTomorrow();
    await testContact.set(OWNER_CONTACT_PHONE);
    const ownerPhone = await testContact.current();
    const occupied = await testBookings.occupyDay({ service, isoDay: day.iso, ...STUDIO_OPENING });
    expect(occupied).toBeGreaterThan(0);

    // The precondition checked with the page as it is for everybody: the day really offers no time. When it does, the
    // test cannot say anything about this scenario (BLOKOVÁNO), which is not a failure of the application.
    const checker = new BookingPage(page);
    await checker.open();
    await checker.chooseOffer('U nás', service.name, day.iso);
    await expect(new PageWithoutJavaScript(page).noFreeTimeMessage(NO_FREE_TIME_TEXT), 'BLOKOVÁNO: the prepared day still offers a free time').toBeVisible();

    // Act: a browser without JavaScript opens the home page and chooses nothing
    const withoutScript = await browser.newContext({ javaScriptEnabled: false });
    try {
      const plainPage = await withoutScript.newPage();
      const booking = new BookingPage(plainPage);
      const view = new PageWithoutJavaScript(plainPage);
      await booking.open();

      // Assert: the phone is on the page at once (AK23, answer to Q1)
      await expect(view.phoneLink(ownerPhone)).toBeVisible();
      await expect(view.phoneLink(ownerPhone)).toHaveAttribute('href', `tel:${ownerPhone.replaceAll(' ', '')}`);

      // Act: the client chooses the day without a free time
      await booking.chooseOffer('U nás', service.name, day.iso);

      // Assert: the message about the day and, on that page too, the phone
      await expect(view.noFreeTimeMessage(NO_FREE_TIME_TEXT)).toBeVisible();
      await expect(view.phoneLink(ownerPhone)).toBeVisible();
      await expect(view.phoneLink(ownerPhone)).toHaveAttribute('href', `tel:${ownerPhone.replaceAll(' ', '')}`);
    } finally {
      await withoutScript.close();
    }
  },
);
