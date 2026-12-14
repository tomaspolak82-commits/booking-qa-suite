// US-05 AK1, AK3, AK5, AK6, AK7: the booking form "U vás doma" and the checks of the phone.
// Test cases: docs/test-cases/US-05-formular-a-kontroly.md (TC-05-10 to TC-05-16).
import {
  CLIENT_HOME_PLACE,
  CLIENT_NOTE,
  ERROR_TEXT,
  errorAlertText,
  MIGRATION_CONTACT_PHONE,
  OWNER_CONTACT_PHONE,
  PHONE_10_DIGITS,
  PHONE_8_DIGITS,
  PHONE_WITH_LETTERS,
  REFUSED_PHONES,
  TEST_SERVICE,
  VALID_ADDRESS,
} from '../../data/booking-data';
import { BookingPage } from '../../pages/booking-page';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { ACCEPTED_PHONE_SPELLINGS, uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';

// TC-05-10
// US-05/AK1: Když klient zvolí místo „U vás doma“, pak formulář obsahuje jméno, telefon, adresu a poznámku. (zdroj: F-4, F-4/AK1)
test(
  'the form at the client home has name, phone, address and note, and the booking is saved with address and note',
  { tag: ['@US-05', '@US-05/AK1', '@F-4/AK1', '@TC-05-10', '@core'] },
  async ({ page, testServices, testBookings }) => {
    // Arrange: own service, own client, first open day from the day after tomorrow
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();

    // Act
    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer(CLIENT_HOME_PLACE, service.name, day.iso);

    // Assert 1: the four fields of the form (found by their labels)
    await expect(booking.nameField).toBeVisible();
    await expect(booking.phoneField).toBeVisible();
    await expect(booking.addressField).toBeVisible();
    await expect(booking.noteField).toBeVisible();

    const time = await booking.chooseFirstTime();
    await booking.fillClient(clientName, phone);
    await booking.fillAddress(VALID_ADDRESS);
    await booking.fillNote(CLIENT_NOTE);
    await booking.submit();

    // Assert 2: exactly one pending booking at the client's home with the address and note as written
    await expect(booking.confirmationHeading).toBeVisible();
    const stored = await testBookings.findByCustomerName(clientName);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      status: 'pending',
      location: 'client_home',
      customerAddress: VALID_ADDRESS,
      note: CLIENT_NOTE,
      startsOnDay: day.iso,
      startsAtTime: time,
    });
  },
);

// TC-05-11
// US-05/AK3: Když se rezervace neuloží, pak formulář ukáže hlášku a hodnoty, které klient odeslal (jméno, telefon, adresa, poznámka),
// ne prázdná pole. (zdroj: F-4/AK2) Tady se rezervace neuloží kvůli neplatnému telefonu.
test(
  'after a refusal for an invalid phone the form keeps name, phone, address, note and the chosen time',
  { tag: ['@US-05', '@US-05/AK3', '@F-4/AK2', '@TC-05-11'] },
  async ({ page, testServices, testBookings }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();

    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer(CLIENT_HOME_PLACE, service.name, day.iso);
    const time = await booking.chooseFirstTime();
    await booking.fillClient(clientName, PHONE_WITH_LETTERS);
    await booking.fillAddress(VALID_ADDRESS);
    await booking.fillNote(CLIENT_NOTE);
    const sent = await booking.submitAndWaitForReply();

    // The refusal came from the typed phone: the request carried it as typed.
    expect(sent.fieldValue('phone')).toBe(PHONE_WITH_LETTERS);
    await expect(booking.errorAlert).toBeVisible();
    await expect(booking.confirmation).toBeHidden();
    await expect(booking.nameField).toHaveValue(clientName);
    await expect(booking.phoneField).toHaveValue(PHONE_WITH_LETTERS);
    await expect(booking.addressField).toHaveValue(VALID_ADDRESS);
    await expect(booking.noteField).toHaveValue(CLIENT_NOTE);
    await expect(booking.selectedTimeOption).toHaveValue(time);
    expect(await testBookings.findByCustomerName(clientName)).toHaveLength(0);
  },
);

// TC-05-12
// US-05/AK3: Když se rezervace neuloží, pak formulář ukáže hlášku a hodnoty, které klient odeslal (jméno, telefon, adresa, poznámka),
// ne prázdná pole. (zdroj: F-4/AK2) Tady se rezervace neuloží, protože čas mezitím obsadil někdo jiný.
test(
  'after a refusal because the time was taken meanwhile the form keeps name, phone, address, note and the chosen time',
  { tag: ['@US-05', '@US-05/AK3', '@F-4/AK2', '@TC-05-12'] },
  async ({ page, testServices, testBookings }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const otherName = uniqueName('QA Cizí');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();

    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer(CLIENT_HOME_PLACE, service.name, day.iso);
    const time = await booking.chooseFirstTime();

    // Somebody else books the same time after the form was shown (written straight into the table, cleaned up by the fixture).
    await testBookings.insertForeign({
      service,
      isoDay: day.iso,
      time,
      customerName: otherName,
      customerPhone: uniquePhone(),
      address: VALID_ADDRESS,
    });

    await booking.fillClient(clientName, phone);
    await booking.fillAddress(VALID_ADDRESS);
    await booking.fillNote(CLIENT_NOTE);
    const sent = await booking.submitAndWaitForReply();

    expect(sent.fieldValue('phone')).toBe(phone);
    await expect(booking.errorAlert).toBeVisible();
    // The message of the time rule (the time is taken), not of the checks of the data and not the general error.
    await expect(booking.errorAlert).toContainText(ERROR_TEXT.SLOT_TAKEN);
    await expect(booking.confirmation).toBeHidden();
    await expect(booking.nameField).toHaveValue(clientName);
    await expect(booking.phoneField).toHaveValue(phone);
    await expect(booking.addressField).toHaveValue(VALID_ADDRESS);
    await expect(booking.noteField).toHaveValue(CLIENT_NOTE);
    await expect(booking.selectedTimeOption).toHaveValue(time);
    expect(await testBookings.findByCustomerName(clientName)).toHaveLength(0);
    expect(await testBookings.findByCustomerName(otherName)).toHaveLength(1);
  },
);

// TC-05-13
// US-05/AK5: Když klient zadá telefon `777123456`, `777 123 456`, `+420777123456` nebo `+420 777 123 456`, pak projde. (zdroj: R-08, R-08/AK1)
// Uložený telefon je v jednotném tvaru „NNN NNN NNN“ (zdroj: F-6/AK2). Každý zápis je jeden běh s vlastním jménem a telefonem.
for (const spelling of ACCEPTED_PHONE_SPELLINGS) {
  test(
    `phone typed ${spelling.title} is accepted at the client home and stored as NNN NNN NNN`,
    { tag: ['@US-05', '@US-05/AK5', '@R-08/AK1', '@F-6/AK2', '@TC-05-13'] },
    async ({ page, testServices, testBookings }) => {
      const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
      const clientName = uniqueName('QA Klient');
      const stored = uniquePhone();
      testBookings.track(clientName);
      const day = firstOpenDayFromDayAfterTomorrow();

      const booking = new BookingPage(page);
      await booking.open();
      await booking.chooseOffer(CLIENT_HOME_PLACE, service.name, day.iso);
      await booking.chooseFirstTime();
      await booking.fillClient(clientName, spelling.write(stored));
      await booking.fillAddress(VALID_ADDRESS);
      await booking.submit();

      await expect(booking.confirmationHeading).toBeVisible();
      const rows = await testBookings.findByCustomerName(clientName);
      expect(rows).toHaveLength(1);
      expect(rows[0].status).toBe('pending');
      expect(rows[0].customerPhone).toMatch(/^\d{3} \d{3} \d{3}$/);
      expect(rows[0].customerPhone).toBe(stored);
    },
  );
}

// TC-05-14
// US-05/AK6: Když klient zadá telefon s 8 číslicemi, s 10 číslicemi, s předvolbou `00420`, s předvolbou `+421`, s první číslicí 0
// nebo s písmeny, pak neprojde. (zdroj: R-08/AK1) Tady předvolba 00420, předvolba +421, první číslice 0 a písmena.
test(
  'phone with the prefix 00420, with +421, with a leading 0 or with letters is refused; a valid phone then goes through',
  { tag: ['@US-05', '@US-05/AK6', '@R-08/AK1', '@TC-05-14', '@core'] },
  async ({ page, testServices, testBookings }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const validPhone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();

    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer(CLIENT_HOME_PLACE, service.name, day.iso);
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, REFUSED_PHONES[0]);
    await booking.fillAddress(VALID_ADDRESS);

    for (const refused of REFUSED_PHONES) {
      await booking.fillPhone(refused);
      const sent = await booking.submitAndWaitForReply();
      expect(sent.fieldValue('phone')).toBe(refused);
      await expect(booking.errorAlert).toBeVisible();
      // The message of the phone check, not the general error of a value the database refused.
      await expect(booking.errorAlert).toContainText(ERROR_TEXT.INVALID_PHONE);
      await expect(booking.confirmation).toBeHidden();
    }

    // The same page, the other fields unchanged: only the phone is corrected, so the phone was the reason.
    await booking.fillPhone(validPhone);
    await booking.submit();
    await expect(booking.confirmationHeading).toBeVisible();
    const rows = await testBookings.findByCustomerName(clientName);
    expect(rows).toHaveLength(1);
    expect(rows[0].customerPhone).toBe(validPhone);
  },
);

// TC-05-15
// US-05/AK6: Když klient zadá telefon s 8 číslicemi, s 10 číslicemi, s předvolbou `00420`, s předvolbou `+421`, s první číslicí 0
// nebo s písmeny, pak neprojde. (zdroj: R-08/AK1) Tady hranice: 8 a 10 číslic neprojde, 9 projde.
test(
  'phone with 8 or 10 digits is refused and with 9 digits goes through',
  { tag: ['@US-05', '@US-05/AK6', '@R-08/AK1', '@TC-05-15'] },
  async ({ page, testServices, testBookings }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const validPhone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();

    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer(CLIENT_HOME_PLACE, service.name, day.iso);
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, PHONE_8_DIGITS);
    await booking.fillAddress(VALID_ADDRESS);

    for (const refused of [PHONE_8_DIGITS, PHONE_10_DIGITS]) {
      await booking.fillPhone(refused);
      const sent = await booking.submitAndWaitForReply();
      expect(sent.fieldValue('phone')).toBe(refused);
      await expect(booking.errorAlert).toBeVisible();
      // The message of the phone check, not the general error of a value the database refused.
      await expect(booking.errorAlert).toContainText(ERROR_TEXT.INVALID_PHONE);
      await expect(booking.confirmation).toBeHidden();
    }

    await booking.fillPhone(validPhone.replaceAll(' ', ''));
    await booking.submit();
    await expect(booking.confirmationHeading).toBeVisible();
    const rows = await testBookings.findByCustomerName(clientName);
    expect(rows).toHaveLength(1);
    expect(rows[0].customerPhone).toBe(validPhone);
  },
);

// TC-05-16
// US-05/AK7: Když klient zadá neplatný telefon, pak hláška obsahuje kontaktní telefon majitelky. (zdroj: R-08, R-08/AK1)
test(
  'the error for an invalid phone shows the owner contact phone from her settings',
  { tag: ['@US-05', '@US-05/AK7', '@R-08/AK1', '@TC-05-16'] },
  async ({ page, testServices, testBookings, testContact }) => {
    // Arrange: the owner's phone is a value of our own, different from the migration default (the fixture puts the original back)
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();
    await testContact.set(OWNER_CONTACT_PHONE);
    const ownerPhone = await testContact.current();
    expect(ownerPhone).toBe(OWNER_CONTACT_PHONE);
    expect(ownerPhone).not.toBe(MIGRATION_CONTACT_PHONE);

    // Act
    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer(CLIENT_HOME_PLACE, service.name, day.iso);
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, PHONE_WITH_LETTERS);
    await booking.fillAddress(VALID_ADDRESS);
    const sent = await booking.submitAndWaitForReply();

    // Assert: refused for the phone, the link in the error shows and dials the owner's phone, not the default
    expect(sent.fieldValue('phone')).toBe(PHONE_WITH_LETTERS);
    await expect(booking.errorAlert).toHaveText(errorAlertText('INVALID_PHONE', ownerPhone));
    await expect(booking.errorContactLink).toHaveText(ownerPhone);
    await expect(booking.errorContactLink).toHaveAttribute('href', `tel:${ownerPhone.replaceAll(' ', '')}`);
    await expect(booking.errorContactLink).not.toHaveText(MIGRATION_CONTACT_PHONE);
    expect(await testBookings.findByCustomerName(clientName)).toHaveLength(0);
  },
);
