// US-07 AK2 to AK5: what the client sees on the confirmation after a booking at the studio.
// Test cases: docs/test-cases/US-05-rezervace-u-nas.md (TC-05-05 to TC-05-09).
import {
  CLIENT_PHONE_PLAIN,
  CLIENT_PHONE_SHOWN,
  CLIENT_PHONE_WITH_PREFIX,
  CLIENT_PHONE_WITH_PREFIX_AND_SPACES,
  OWNER_CONTACT_PHONE,
  TEST_SERVICE,
} from '../../data/booking-data';
import { BookingPage } from '../../pages/booking-page';
import { czechDatePattern, firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';

// TC-05-05
// US-07/AK2: Když se rezervace uloží, pak obrazovka potvrzení ukáže shrnutí: službu, den, čas, jméno a telefon klienta. (zdroj: F-6/AK2)
// US-07/AK3: Když se rezervace uloží, pak obrazovka ukáže větu „Rezervace čeká na potvrzení, ozveme se vám telefonicky“. (zdroj: F-6, F-6/AK2)
test(
  'confirmation shows the summary of the booking and the sentence about waiting for confirmation',
  { tag: ['@US-07', '@US-07/AK2', '@US-07/AK3', '@F-6/AK2', '@TC-05-05', '@core'] },
  async ({ page, testServices, testBookings }) => {
    // Arrange
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();

    // Act
    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer('U nás', service.name, day.iso);
    const time = await booking.chooseFirstTime();
    await booking.fillClient(clientName, phone);
    await booking.submit();

    // Assert: summary pairs, the sentence, and the same day and time in the database
    await expect(booking.confirmationHeading).toBeVisible();
    await expect(booking.confirmationValue('Služba')).toHaveText(service.name);
    await expect(booking.confirmationValue('Termín')).toContainText(czechDatePattern(day));
    await expect(booking.confirmationValue('Termín')).toContainText(time);
    await expect(booking.confirmationValue('Jméno')).toHaveText(clientName);
    await expect(booking.confirmationValue('Telefon')).toHaveText(phone);
    await expect(booking.pendingSentence).toBeVisible();

    const stored = await testBookings.findByCustomerName(clientName);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ serviceName: service.name, startsOnDay: day.iso, startsAtTime: time, customerName: clientName, customerPhone: phone });
  },
);

// TC-05-06
// US-07/AK4: Když se rezervace uloží, pak obrazovka ukáže kontaktní telefon pro zrušení, tedy telefon z nastavení majitelky. (zdroj: F-6, F-6/AK2)
test(
  'confirmation shows the contact phone from the owner settings',
  { tag: ['@US-07', '@US-07/AK4', '@F-6/AK2', '@TC-05-06'] },
  async ({ page, testServices, testBookings, testContact }) => {
    // Arrange: the owner's phone is a value of our own (the fixture puts the original back afterwards)
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();
    await testContact.set(OWNER_CONTACT_PHONE);

    // Act
    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer('U nás', service.name, day.iso);
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, phone);
    await booking.submit();

    // Assert: the link in the sentence about cancelling shows the owner's phone and dials it
    await expect(booking.confirmationHeading).toBeVisible();
    await expect(booking.cancelContactLink).toHaveText(OWNER_CONTACT_PHONE);
    await expect(booking.cancelContactLink).toHaveAttribute('href', `tel:${OWNER_CONTACT_PHONE.replaceAll(' ', '')}`);
  },
);

// TC-05-07 to TC-05-09
// US-07/AK5: Když klient zadal telefon jakkoli (například 777123456 nebo +420777123456), pak ho obrazovka potvrzení ukáže
// v uloženém tvaru 777 123 456. (zdroj: F-6/AK2)
const phoneSpellings = [
  { testCase: 'TC-05-07', typed: CLIENT_PHONE_PLAIN, title: 'without spaces' },
  { testCase: 'TC-05-08', typed: CLIENT_PHONE_WITH_PREFIX, title: 'with the +420 prefix' },
  { testCase: 'TC-05-09', typed: CLIENT_PHONE_SHOWN, title: 'already in the stored form, with spaces' },
  { testCase: 'TC-05-09', typed: CLIENT_PHONE_WITH_PREFIX_AND_SPACES, title: 'with the +420 prefix and spaces' },
];

for (const { testCase, typed, title } of phoneSpellings) {
  test(
    `phone typed ${title} is shown on the confirmation as 777 123 456`,
    { tag: ['@US-07', '@US-07/AK5', '@F-6/AK2', `@${testCase}`] },
    async ({ page, testServices, testBookings }) => {
      // Arrange: one booking per run; the fixture removes it afterwards
      const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
      const clientName = uniqueName('QA Klient');
      testBookings.track(clientName);
      const day = firstOpenDayFromDayAfterTomorrow();

      // Act
      const booking = new BookingPage(page);
      await booking.open();
      await booking.chooseOffer('U nás', service.name, day.iso);
      await booking.chooseFirstTime();
      await booking.fillClient(clientName, typed);
      await booking.submit();

      // Assert: the confirmation and the database show the stored form
      await expect(booking.confirmationHeading).toBeVisible();
      await expect(booking.confirmationValue('Telefon')).toHaveText(CLIENT_PHONE_SHOWN);
      const stored = await testBookings.findByCustomerName(clientName);
      expect(stored).toHaveLength(1);
      expect(stored[0].customerPhone).toBe(CLIENT_PHONE_SHOWN);
    },
  );
}
