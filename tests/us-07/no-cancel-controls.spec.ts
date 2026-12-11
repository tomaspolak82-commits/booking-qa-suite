// US-07 AK6: the client's pages have no control for cancelling or changing a booking; the confirmation has only the phone.
// Test cases: docs/test-cases/US-05-odolnost-odeslani.md (TC-05-41 and TC-05-42).
import { CLIENT_HOME_PLACE, OWNER_CONTACT_PHONE, TEST_SERVICE } from '../../data/booking-data';
import { BOOKING_FORM_PAGE_CONTROLS, CANCEL_OR_CHANGE_WORDS, HOME_PAGE_CONTROLS } from '../../data/page-controls';
import { BookingPage } from '../../pages/booking-page';
import { describeControls, PageControls } from '../../pages/page-controls';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';

// TC-05-41
// US-07/AK6: Když klient hledá na úvodní stránce nebo na stránce potvrzení způsob, jak rezervaci zrušit nebo změnit, pak tam žádné takové
// ovládání není; na potvrzení je jen telefon, na který má zavolat. (zdroj: R-10)
// Tady část o úvodní stránce a o stránce s formulářem.
test(
  'the home page and the booking form have no button or link for cancelling or changing a booking',
  { tag: ['@US-07', '@US-07/AK6', '@R-10', '@TC-05-41'] },
  async ({ page, testServices }) => {
    // Arrange: own service and the first open day
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const day = firstOpenDayFromDayAfterTomorrow();
    const controls = PageControls.ofPage(page);

    // Act and assert: the home page before anything is chosen
    const booking = new BookingPage(page);
    await booking.open();
    await expect(booking.sectionHeading).toBeVisible();
    const onHome = await controls.list();
    expect(onHome.filter((control) => CANCEL_OR_CHANGE_WORDS.test(control.name))).toEqual([]);
    expect(describeControls(onHome)).toEqual(describeControls(HOME_PAGE_CONTROLS));

    // Act and assert: the page with the booking form (a place chosen)
    await booking.chooseOffer(CLIENT_HOME_PLACE, service.name, day.iso);
    await expect(booking.submitButton).toBeVisible();
    const onForm = await controls.list();
    expect(onForm.filter((control) => CANCEL_OR_CHANGE_WORDS.test(control.name))).toEqual([]);
    expect(describeControls(onForm)).toEqual(describeControls(BOOKING_FORM_PAGE_CONTROLS));
  },
);

// TC-05-42
// US-07/AK6: Když klient hledá na úvodní stránce nebo na stránce potvrzení způsob, jak rezervaci zrušit nebo změnit, pak tam žádné takové
// ovládání není; na potvrzení je jen telefon, na který má zavolat. (zdroj: R-10)
// Tady část o potvrzení po uložení.
test(
  'the confirmation has no control for cancelling or changing a booking, only the phone link',
  { tag: ['@US-07', '@US-07/AK6', '@R-10', '@TC-05-42'] },
  async ({ page, testServices, testBookings, testContact }) => {
    // Arrange: own service, client and owner's phone
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();
    await testContact.set(OWNER_CONTACT_PHONE);
    const ownerPhone = await testContact.current();

    // Act: a booking at the studio is sent
    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer('U nás', service.name, day.iso);
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, phone);
    await booking.submit();
    await expect(booking.confirmationHeading).toBeVisible();

    // Assert: no form, field or button in the confirmation, and its only link is the phone
    const inConfirmation = new PageControls(booking.confirmation);
    await expect(inConfirmation.formElements).toHaveCount(0);
    const controls = await inConfirmation.list();
    expect(controls.filter((control) => control.role === 'button')).toEqual([]);
    expect(controls.filter((control) => CANCEL_OR_CHANGE_WORDS.test(control.name))).toEqual([]);
    expect(describeControls(controls)).toEqual(describeControls([{ role: 'link', name: ownerPhone, target: `tel:${ownerPhone.replaceAll(' ', '')}` }]));

    // Assert: the confirmation is after a real saving
    expect(await testBookings.findByCustomerName(clientName)).toHaveLength(1);
  },
);
