// US-15 AK27 and AK28: the contact phone of the owner: a valid Czech number is saved and shown on the confirmation of the next booking;
// an invalid one is refused and the confirmation keeps the old number.
// Test cases: docs/test-cases/US-15-pravidla-a-kontakt.md (TC-15-57 to TC-15-60).
import { TEST_SERVICE } from '../../data/booking-data';
import { CANCEL_CONTACT_TEXT, CONTACT_PHONE_BEFORE, CONTACT_PHONE_NEW, INVALID_INPUT_TEXT, SAVED_TEXT } from '../../data/us15';
import { ClientOfferView } from '../../pages/client-offer-view';
import { newClient } from '../../support/clients';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { uniqueName } from '../../support/services';
import { expect, openSettingsAsOwner, test } from '../../support/us15-fixtures';

// TC-15-57
// US-15/AK27: Když majitelka změní kontaktní telefon na platné české číslo, pak se nové číslo ukáže na obrazovce potvrzení další rezervace jako telefon pro zrušení. (zdroj: M-8/AK4)
test(
  'a new contact phone is shown on the confirmation of the next booking',
  { tag: ['@US-15', '@US-15/AK27', '@M-8/AK4', '@TC-15-57'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, testServices, testBookings, settingsGuard }) => {
    // Arrange: another phone before the change, default rules, day D open 09:00-17:00 and empty, a service and a client of the test
    await settingsGuard.writePhone(CONTACT_PHONE_BEFORE);
    await settingsGuard.useRules();
    const dayD = firstOpenDayFromDayAfterTomorrow();
    await requireEmptyDays(db, [dayD.iso]);
    await settingsGuard.openWeekdayOf(dayD, '09:00', '17:00');
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const client = newClient(testBookings);
    const view = new ClientOfferView(clientPage);

    // Steps 1 and 2: the owner writes the new phone and saves
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);
    await settings.contactPhone.fill(CONTACT_PHONE_NEW);
    await settings.saveContact();
    await expect(settings.contactStatus).toHaveText(SAVED_TEXT);

    // Steps 3 and 4: the client books the first offered time; the page is opened after the save, so it reads the new phone
    const time = await view.bookFirstTime(service.name, dayD.iso, client);

    // Assert: the confirmation shows the new phone and not the old one
    await expect(view.booking.confirmationHeading).toBeVisible();
    await expect(view.booking.confirmation).toContainText(CANCEL_CONTACT_TEXT);
    await expect(view.booking.cancelContactLink).toHaveText(CONTACT_PHONE_NEW);
    await expect(view.booking.confirmation).not.toContainText(CONTACT_PHONE_BEFORE);

    // Assert: the database has the new phone and the booking of the client
    expect(await settingsGuard.phone()).toBe(CONTACT_PHONE_NEW);
    const stored = await testBookings.findByCustomerName(client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ startsOnDay: dayD.iso, startsAtTime: time, customerPhone: client.phone });
  },
);

// TC-15-58
// US-15/AK27: Když majitelka změní kontaktní telefon na platné české číslo, pak se nové číslo ukáže na obrazovce potvrzení další rezervace jako telefon pro zrušení. (zdroj: M-8/AK4)
// Hraniční případ: čtyři běžné zápisy čísla.
test(
  'a valid Czech number is saved in each of the four usual spellings, as it was written',
  { tag: ['@US-15', '@US-15/AK27', '@M-8/AK4', '@TC-15-58'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    await settingsGuard.writePhone(CONTACT_PHONE_BEFORE);
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    for (const written of ['777123456', '777 123 456', '+420777123456', '+420 777 123 456']) {
      await settings.contactPhone.fill(written);
      await settings.saveContact();
      await expect(settings.contactStatus, `after ${written}`).toHaveText(SAVED_TEXT);
      expect(await settingsGuard.phone(), `stored after ${written}`).toBe(written);
    }
  },
);

// TC-15-59
// US-15/AK28: Když majitelka zadá kontaktní telefon v neplatném formátu (např. osm číslic nebo písmena), pak se neuloží a obrazovka potvrzení ukazuje původní číslo. (zdroj: M-8/AK4)
test(
  'a number of eight digits is refused and the confirmation keeps showing the old phone',
  { tag: ['@US-15', '@US-15/AK28', '@M-8/AK4', '@TC-15-59'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, testServices, testBookings, settingsGuard }) => {
    await settingsGuard.writePhone(CONTACT_PHONE_BEFORE);
    await settingsGuard.useRules();
    const dayD = firstOpenDayFromDayAfterTomorrow();
    await requireEmptyDays(db, [dayD.iso]);
    await settingsGuard.openWeekdayOf(dayD, '09:00', '17:00');
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const client = newClient(testBookings);
    const view = new ClientOfferView(clientPage);

    // Steps 1 and 2: eight digits are refused
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);
    await settings.contactPhone.fill('77712345');
    await settings.saveContact();
    await expect(settings.contactError).toHaveText(INVALID_INPUT_TEXT);
    expect(await settingsGuard.phone()).toBe(CONTACT_PHONE_BEFORE);

    // Steps 3 and 4: the confirmation of a new booking shows the old phone
    await view.bookFirstTime(service.name, dayD.iso, client);
    await expect(view.booking.confirmationHeading).toBeVisible();
    await expect(view.booking.cancelContactLink).toHaveText(CONTACT_PHONE_BEFORE);
    expect(await testBookings.findByCustomerName(client.name)).toHaveLength(1);
  },
);

// TC-15-60
// US-15/AK28: Když majitelka zadá kontaktní telefon v neplatném formátu (např. osm číslic nebo písmena), pak se neuloží a obrazovka potvrzení ukazuje původní číslo. (zdroj: M-8/AK4)
test(
  'letters, ten digits, a leading zero and a foreign or long prefix are refused as a contact phone',
  { tag: ['@US-15', '@US-15/AK28', '@M-8/AK4', '@TC-15-60'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    await settingsGuard.writePhone(CONTACT_PHONE_BEFORE);
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    const refused = ['abcdefghi', '777 12a 456', '7771234567', '0777123456', '+421777123456', '00420777123456'];
    for (const written of refused) {
      await settings.contactPhone.fill(written);
      await settings.saveContact();
      await expect(settings.contactError, `after ${written}`).toHaveText(INVALID_INPUT_TEXT);
      expect(await settingsGuard.phone(), `stored after ${written}`).toBe(CONTACT_PHONE_BEFORE);
    }
  },
);
