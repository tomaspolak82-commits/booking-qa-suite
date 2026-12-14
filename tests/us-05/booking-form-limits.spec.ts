// US-05 AK8, AK9, AK10, AK12, AK13, AK20, AK21: what the form "U vás doma" accepts and refuses (address, name, note, phone spelling).
// Test cases: docs/test-cases/US-05-formular-a-kontroly.md (TC-05-17 to TC-05-23, TC-05-25 to TC-05-27).
// Refused values are sent with the browser's own checks switched off in this page (the "Zásah do formuláře" of the batch), and each
// such test shows the request really carried the value and that the checks stayed off, so the server did the refusing.
import {
  ADDRESS_200,
  ADDRESS_201,
  ADDRESS_3,
  ADDRESS_4,
  ADDRESS_5,
  ADDRESS_6_SPACES,
  CLIENT_HOME_PLACE,
  CLIENT_NOTE,
  EMPTY_TEXT,
  ERROR_TEXT,
  NAME_5_SPACES,
  NAME_LENGTH_MAX,
  NOTE_500,
  NOTE_501,
  NOTE_5_SPACES,
  ONE_CHARACTER_NAME,
  TEST_SERVICE,
  VALID_ADDRESS,
  textOfLength,
} from '../../data/booking-data';
import { BookingPage } from '../../pages/booking-page';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { OTHER_ACCEPTED_PHONE_SPELLINGS, uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';

// TC-05-17
// US-05/AK8: Když klient zvolí místo „U vás doma“ a adresu nechá prázdnou, napíše jen mezery nebo zadá méně než 5 znaků,
// pak odeslání neprojde. (zdroj: R-09, R-09/AK1)
test(
  'an empty address, an address of spaces and an address of 3 characters are refused at the client home; a valid address then goes through',
  { tag: ['@US-05', '@US-05/AK8', '@R-09/AK1', '@TC-05-17'] },
  async ({ page, testServices, testBookings }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();

    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer(CLIENT_HOME_PLACE, service.name, day.iso);
    await booking.switchOffBrowserChecks();
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, phone);
    await booking.fillNote(CLIENT_NOTE);

    for (const refused of [EMPTY_TEXT, ADDRESS_6_SPACES, ADDRESS_3]) {
      await booking.fillAddress(refused);
      const sent = await booking.submitAndWaitForReply();
      expect(sent.fieldValue('address')).toBe(refused);
      await expect(booking.errorAlert).toBeVisible();
      // Refused by the application's own check of the address, not only by the database behind it.
      await expect(booking.errorAlert).toContainText(ERROR_TEXT.INVALID_ADDRESS);
      await expect(booking.confirmation).toBeHidden();
      expect(await booking.browserChecksAreOff()).toBe(true);
    }

    // The same page, only the address corrected: the address was the reason.
    await booking.fillAddress(VALID_ADDRESS);
    await booking.submit();
    await expect(booking.confirmationHeading).toBeVisible();
    const rows = await testBookings.findByCustomerName(clientName);
    expect(rows).toHaveLength(1);
    expect(rows[0].customerAddress).toBe(VALID_ADDRESS);
  },
);

// TC-05-18
// US-05/AK9: Když klient u místa „U vás doma“ zadá adresu o 4 znacích, pak odeslání neprojde; adresa o 5 znacích projde. (zdroj: R-09/AK1)
test(
  'an address of 4 characters is refused at the client home and an address of 5 characters goes through',
  { tag: ['@US-05', '@US-05/AK9', '@R-09/AK1', '@TC-05-18', '@core'] },
  async ({ page, testServices, testBookings }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();

    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer(CLIENT_HOME_PLACE, service.name, day.iso);
    await booking.switchOffBrowserChecks();
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, uniquePhone());
    await booking.fillAddress(ADDRESS_4);
    const sent = await booking.submitAndWaitForReply();

    expect(sent.fieldValue('address')).toHaveLength(4);
    await expect(booking.errorAlert).toBeVisible();
    await expect(booking.errorAlert).toContainText(ERROR_TEXT.INVALID_ADDRESS);
    await expect(booking.confirmation).toBeHidden();
    expect(await booking.browserChecksAreOff()).toBe(true);

    await booking.fillAddress(ADDRESS_5);
    await booking.submit();
    await expect(booking.confirmationHeading).toBeVisible();
    const rows = await testBookings.findByCustomerName(clientName);
    expect(rows).toHaveLength(1);
    expect(rows[0].customerAddress).toBe(ADDRESS_5);
    expect(rows[0].customerAddress).toHaveLength(5);
  },
);

// TC-05-19
// US-05/AK10: Když klient u místa „U vás doma“ zadá adresu o 200 znacích, pak projde; o 201 znacích neprojde. (zdroj: R-09/AK1)
// The order is reversed (201 first) so only one booking is saved.
test(
  'an address of 201 characters is refused at the client home and an address of 200 characters goes through',
  { tag: ['@US-05', '@US-05/AK10', '@R-09/AK1', '@TC-05-19'] },
  async ({ page, testServices, testBookings }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();

    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer(CLIENT_HOME_PLACE, service.name, day.iso);
    await booking.switchOffBrowserChecks();
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, uniquePhone());
    await booking.fillAddress(ADDRESS_201);
    const sent = await booking.submitAndWaitForReply();

    expect(sent.fieldValue('address')).toHaveLength(201);
    await expect(booking.errorAlert).toBeVisible();
    await expect(booking.errorAlert).toContainText(ERROR_TEXT.INVALID_ADDRESS);
    await expect(booking.confirmation).toBeHidden();
    expect(await booking.browserChecksAreOff()).toBe(true);

    await booking.fillAddress(ADDRESS_200);
    await booking.submit();
    await expect(booking.confirmationHeading).toBeVisible();
    const rows = await testBookings.findByCustomerName(clientName);
    expect(rows).toHaveLength(1);
    expect(rows[0].customerAddress).toBe(ADDRESS_200);
    expect(rows[0].customerAddress).toHaveLength(200);
  },
);

// TC-05-20
// US-05/AK8, US-05/AK12: Prázdné jméno ani prázdná adresa se neodešlou; klient u pole vidí, že chybí. (zdroj: R-09/AK1)
// No intervention in the form: this is what a real client sees.
test(
  'an empty name and an empty address stop the form in the browser, nothing reaches the server',
  { tag: ['@US-05', '@US-05/AK8', '@US-05/AK12', '@R-09/AK1', '@TC-05-20'] },
  async ({ page, testServices, testBookings }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();

    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer(CLIENT_HOME_PLACE, service.name, day.iso);
    const watch = await booking.watchSubmissions();

    // Empty name, the other fields filled
    await booking.chooseFirstTime();
    await booking.fillPhone(phone);
    await booking.fillAddress(VALID_ADDRESS);
    await booking.fillNote(CLIENT_NOTE);
    await booking.clickSubmit();
    expect(await booking.browserValidity(booking.nameField)).toEqual({ valueMissing: true, invalid: true });
    expect(await watch.submitEvents()).toBe(0);
    expect(watch.requests()).toBe(0);
    await expect(booking.confirmation).toBeHidden();

    // Name filled, empty address
    await booking.fillClient(clientName, phone);
    await booking.fillAddress(EMPTY_TEXT);
    await booking.clickSubmit();
    expect(await booking.browserValidity(booking.addressField)).toEqual({ valueMissing: true, invalid: true });
    expect(await watch.submitEvents()).toBe(0);
    expect(watch.requests()).toBe(0);
    await expect(booking.confirmation).toBeHidden();

    expect(await testBookings.findByCustomerName(clientName)).toHaveLength(0);

    // Check of the counters: the same form, fully filled, does go to the server and is counted, so the zeros above are not
    // a broken counter.
    await booking.fillAddress(VALID_ADDRESS);
    await booking.submitAndWaitForReply();
    await expect(booking.confirmationHeading).toBeVisible();
    expect(watch.requests()).toBe(1);
    expect(await watch.submitEvents()).toBe(1);
    expect(await testBookings.findByCustomerName(clientName)).toHaveLength(1);
  },
);

// TC-05-21
// US-05/AK12: Když klient vyplní jméno o 1 až 100 znacích, pak projde; prázdné jméno a jméno o 101 znacích neprojde. (zdroj: R-09/AK1)
test(
  'an empty name and a name of 101 characters are refused; a name of 100 characters goes through',
  { tag: ['@US-05', '@US-05/AK12', '@R-09/AK1', '@TC-05-21'] },
  async ({ page, testServices, testBookings }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const start = uniqueName('QA Klient');
    const name100 = textOfLength(NAME_LENGTH_MAX, start);
    const name101 = textOfLength(NAME_LENGTH_MAX + 1, start);
    const phone = uniquePhone();
    testBookings.track(name100);
    testBookings.track(name101);
    // An empty name is not unique, so a row of this run is found (and removed) by the unique phone.
    testBookings.trackPhone(phone);
    const day = firstOpenDayFromDayAfterTomorrow();

    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer(CLIENT_HOME_PLACE, service.name, day.iso);
    await booking.switchOffBrowserChecks();
    await booking.chooseFirstTime();
    await booking.fillPhone(phone);
    await booking.fillAddress(VALID_ADDRESS);
    await booking.fillNote(CLIENT_NOTE);

    for (const refused of [EMPTY_TEXT, name101]) {
      await booking.nameField.fill(refused);
      const sent = await booking.submitAndWaitForReply();
      expect(sent.fieldValue('name')).toBe(refused);
      await expect(booking.errorAlert).toBeVisible();
      await expect(booking.errorAlert).toContainText(ERROR_TEXT.INVALID_INPUT);
      await expect(booking.confirmation).toBeHidden();
      expect(await booking.browserChecksAreOff()).toBe(true);
      // Nothing of this run is stored, whatever the name (an empty name would not be found by the name).
      expect(await testBookings.findByPhone(phone)).toHaveLength(0);
    }

    await booking.nameField.fill(name100);
    await booking.submit();
    await expect(booking.confirmationHeading).toBeVisible();
    const saved = await testBookings.findByPhone(phone);
    expect(saved).toHaveLength(1);
    expect(saved[0].customerName).toBe(name100);
    expect(saved[0].customerName).toHaveLength(NAME_LENGTH_MAX);
  },
);

// TC-05-22
// US-05/AK12: Když klient vyplní jméno o 1 až 100 znacích, pak projde. (zdroj: R-09/AK1) Jméno o 1 a o 100 znacích, každé jeden běh.
// A one-character name is not unique, so the booking is found and removed by the unique phone.
const NAMES_THAT_GO_THROUGH = [
  { title: 'of 1 character', name: () => ONE_CHARACTER_NAME },
  { title: 'of 100 characters', name: () => textOfLength(NAME_LENGTH_MAX, uniqueName('QA Klient')) },
];
for (const accepted of NAMES_THAT_GO_THROUGH) {
  test(
    `a name ${accepted.title} goes through and is stored whole`,
    { tag: ['@US-05', '@US-05/AK12', '@R-09/AK1', '@TC-05-22'] },
    async ({ page, testServices, testBookings }) => {
      const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
      const name = accepted.name();
      const phone = uniquePhone();
      testBookings.trackPhone(phone);
      const day = firstOpenDayFromDayAfterTomorrow();

      const booking = new BookingPage(page);
      await booking.open();
      await booking.chooseOffer(CLIENT_HOME_PLACE, service.name, day.iso);
      await booking.chooseFirstTime();
      await booking.fillClient(name, phone);
      await booking.fillAddress(VALID_ADDRESS);
      await booking.submit();

      await expect(booking.confirmationHeading).toBeVisible();
      const rows = await testBookings.findByPhone(phone);
      expect(rows).toHaveLength(1);
      expect(rows[0].customerName).toBe(name);
    },
  );
}

// TC-05-23
// US-05/AK13: Když klient nechá poznámku prázdnou nebo ji vyplní do 500 znaků, pak projde; poznámka o 501 znacích neprojde. (zdroj: R-09/AK1)
// Three runs of one test: empty and 500 characters are saved, 501 is refused.
const NOTES_THAT_GO_THROUGH = [
  { title: 'empty', note: EMPTY_TEXT, stored: null },
  { title: 'of 500 characters', note: NOTE_500, stored: NOTE_500 },
];
for (const accepted of NOTES_THAT_GO_THROUGH) {
  test(
    `a note ${accepted.title} goes through and is stored as written`,
    { tag: ['@US-05', '@US-05/AK13', '@R-09/AK1', '@TC-05-23'] },
    async ({ page, testServices, testBookings }) => {
      const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
      const clientName = uniqueName('QA Klient');
      testBookings.track(clientName);
      const day = firstOpenDayFromDayAfterTomorrow();

      const booking = new BookingPage(page);
      await booking.open();
      await booking.chooseOffer(CLIENT_HOME_PLACE, service.name, day.iso);
      await booking.chooseFirstTime();
      await booking.fillClient(clientName, uniquePhone());
      await booking.fillAddress(VALID_ADDRESS);
      await booking.fillNote(accepted.note);
      await booking.submit();

      await expect(booking.confirmationHeading).toBeVisible();
      const rows = await testBookings.findByCustomerName(clientName);
      expect(rows).toHaveLength(1);
      expect(rows[0].note).toBe(accepted.stored);
    },
  );
}

test(
  'a note of 501 characters is refused',
  { tag: ['@US-05', '@US-05/AK13', '@R-09/AK1', '@TC-05-23'] },
  async ({ page, testServices, testBookings }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();

    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer(CLIENT_HOME_PLACE, service.name, day.iso);
    await booking.switchOffBrowserChecks();
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, uniquePhone());
    await booking.fillAddress(VALID_ADDRESS);
    await booking.fillNote(NOTE_501);
    const sent = await booking.submitAndWaitForReply();

    expect(sent.fieldValue('note')).toHaveLength(501);
    await expect(booking.errorAlert).toBeVisible();
    await expect(booking.errorAlert).toContainText(ERROR_TEXT.INVALID_INPUT);
    await expect(booking.confirmation).toBeHidden();
    expect(await booking.browserChecksAreOff()).toBe(true);
    expect(await testBookings.findByCustomerName(clientName)).toHaveLength(0);
  },
);

// TC-05-25
// US-05/AK20: Když klient zadá telefon s jiným rozestupem, například `777 123456`, nebo s mezerami před a za číslem, pak projde.
// (zdroj: R-08/AK1; kód: contracts.ts:8) Uložený telefon je ve tvaru „NNN NNN NNN“ bez mezer kolem.
for (const spelling of OTHER_ACCEPTED_PHONE_SPELLINGS) {
  test(
    `phone typed ${spelling.title} is accepted at the client home and stored as NNN NNN NNN`,
    { tag: ['@US-05', '@US-05/AK20', '@R-08/AK1', '@TC-05-25'] },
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

// TC-05-26
// US-05/AK21: Když klient zadá jméno jen z mezer, pak odeslání neprojde. (zdroj: R-09/AK1; kód: contracts.ts:19)
// The browser lets 5 spaces through (required is satisfied), so the form is not touched.
test(
  'a name of only spaces is refused and a proper name then goes through',
  { tag: ['@US-05', '@US-05/AK21', '@R-09/AK1', '@TC-05-26'] },
  async ({ page, testServices, testBookings }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    testBookings.trackPhone(phone);
    const day = firstOpenDayFromDayAfterTomorrow();

    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer(CLIENT_HOME_PLACE, service.name, day.iso);
    await booking.chooseFirstTime();
    await booking.fillClient(NAME_5_SPACES, phone);
    await booking.fillAddress(VALID_ADDRESS);
    const sent = await booking.submitAndWaitForReply();

    expect(sent.fieldValue('name')).toBe(NAME_5_SPACES);
    await expect(booking.errorAlert).toBeVisible();
    await expect(booking.errorAlert).toContainText(ERROR_TEXT.INVALID_INPUT);
    await expect(booking.confirmation).toBeHidden();

    await booking.nameField.fill(clientName);
    await booking.submit();
    await expect(booking.confirmationHeading).toBeVisible();
    const rows = await testBookings.findByPhone(phone);
    expect(rows).toHaveLength(1);
    expect(rows[0].customerName).toBe(clientName);
  },
);

// TC-05-27
// US-05/AK21: Když klient nechá poznámku jen z mezer, pak se rezervace uloží bez poznámky. (zdroj: R-09/AK1; kód: contracts.ts:22, api.ts:266)
test(
  'a note of only spaces is saved as no note',
  { tag: ['@US-05', '@US-05/AK21', '@R-09/AK1', '@TC-05-27'] },
  async ({ page, testServices, testBookings }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();

    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer(CLIENT_HOME_PLACE, service.name, day.iso);
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, uniquePhone());
    await booking.fillAddress(VALID_ADDRESS);
    await booking.fillNote(NOTE_5_SPACES);
    await booking.submit();

    await expect(booking.confirmationHeading).toBeVisible();
    const rows = await testBookings.findByCustomerName(clientName);
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('pending');
    expect(rows[0].note).toBeNull();
  },
);
