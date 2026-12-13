// TK-07 AK15: every field of the forms has a visible label tied to the field, and the error messages say in Czech what to correct.
// Test cases: docs/test-cases/TK-07-pristupnost.md (TC-07-79, TC-07-80). The judgement of a person (TC-07-80, step 9) is manual.
import { ERROR_TEXT } from '../../data/booking-data';
import { adminErrorText } from '../../data/tk07-texts';
import { BookingPage } from '../../pages/booking-page';
import { OwnerLoginPage } from '../../pages/owner-login-page';
import { OwnerServicesPage } from '../../pages/owner-services-page';
import { Tk07Pages, type AdminPageName } from '../../pages/tk07-admin-pages';
import { Tk07CancelDays } from '../../pages/tk07-cancel-days';
import { Tk07Measure } from '../../pages/tk07-measure';
import { daysAfter, firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { signInOwner } from '../../support/overview-session';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { confirmForCardAndAudit } from '../../support/tk07-checks';
import { expect, prepareClientDay, prepareOwnerData, test } from '../../support/tk07-fixtures';

// Every field of the page has a visible label, and a click on the label gives the field the focus or makes the choice.
async function expectLabelled(measure: Tk07Measure, label: string): Promise<number> {
  const fields = await measure.fieldLabels();
  console.log(`${label}: ${fields.length} fields`);
  const bad = fields
    .filter((field) => field.labelText === '' || !field.labelVisible || !field.reacted)
    .map((field) => `${field.label}: label "${field.labelText}", visible ${field.labelVisible}, reacts ${field.reacted}`);
  expect(bad, `${label}: fields without a working visible label`).toEqual([]);
  return fields.length;
}

// TC-07-79 (1 of 3)
// TK-07/AK15: Když se projdou všechna pole formulářů klienta a správy, pak má každé pole viditelný popisek spojený s polem a chybové hlášky
// říkají česky, co opravit. (zdroj: N-2) Tady formulář klienta „U vás doma“ a přihlášení.
test(
  'every field of the booking form at the client home and of the login has a visible label',
  { tag: ['@TK-07', '@TK-07/AK15', '@N-2', '@TC-07-79'] },
  async ({ page, db, testServices }) => {
    // Arrange: own service and free day D; nobody is logged in
    const { service, day } = await prepareClientDay({ db, testServices });
    const measure = new Tk07Measure(page);
    const booking = new BookingPage(page);

    // Act and assert 1: the form "U vás doma" (place, service, day, times, name, phone, address, note)
    await new Tk07Pages(page).openHome(service.id, day.iso, 'client_home');
    await expect(booking.timeOptions).not.toHaveCount(0);
    expect(await expectLabelled(measure, 'home page, U vás doma'), 'fields of the home page').toBeGreaterThan(0);

    // Act and assert 2: the login form
    const login = new OwnerLoginPage(page);
    await login.open();
    await login.expectFormShown();
    expect(await expectLabelled(measure, 'login'), 'fields of the login').toBeGreaterThan(0);
  },
);

// TC-07-79 (2 of 3)
// TK-07/AK15: (as above) Tady přehled týdne, přehled dne D (výběr klienta u čekající rezervace), Zapsat rezervaci, detail rezervace, Blokace.
test(
  'every field of the overview, the manual booking, the detail and the blocks has a visible label',
  { tag: ['@TK-07', '@TK-07/AK15', '@N-2', '@TC-07-79'] },
  async ({ page, db, testServices, testBookings, ownerPassword, testOwner }) => {
    // Arrange: a pending booking of the test on D; the owner logs in
    const data = await prepareOwnerData({ db, testServices, testBookings });
    await signInOwner(page, ownerPassword, testOwner);
    const pages = new Tk07Pages(page);
    const measure = new Tk07Measure(page);

    // Act and assert: the pages one after another; the overview of the day D has the field "Klient" of the pending booking
    let total = 0;
    for (const name of ['week', 'day', 'manual', 'detail', 'blocks'] as AdminPageName[]) {
      await pages.open(name, { isoDay: data.day.iso, bookingId: data.pending.id });
      total += await expectLabelled(measure, name);
    }
    expect(total, 'fields of the five pages').toBeGreaterThan(0);
  },
);

// TC-07-79 (3 of 3)
// TK-07/AK15: (as above) Tady Zrušit dny, Klienti, karta klienta, Audit, Služby a Nastavení.
test(
  'every field of the cancel days, the clients, the card, the audit, the services and the settings has a visible label',
  { tag: ['@TK-07', '@TK-07/AK15', '@N-2', '@TC-07-79'] },
  async ({ page, db, testServices, testBookings, tk07Cards, ownerPassword, testOwner }) => {
    // Arrange: a card and a record of the audit made by the owner's confirmation of the second booking
    const data = await prepareOwnerData({ db, testServices, testBookings });
    await signInOwner(page, ownerPassword, testOwner);
    const cardId = await confirmForCardAndAudit(page, data, tk07Cards);
    const pages = new Tk07Pages(page);
    const measure = new Tk07Measure(page);

    // Act and assert: the pages one after another
    let total = 0;
    for (const name of ['cancel-days', 'clients', 'card', 'audit', 'services', 'settings'] as AdminPageName[]) {
      await pages.open(name, { cardId });
      total += await expectLabelled(measure, name);
    }
    expect(total, 'fields of the six pages').toBeGreaterThan(0);
  },
);

// TC-07-80 (1 of 4)
// TK-07/AK15: (as above) Tady hláška o telefonu: česky a jmenuje telefon.
test(
  'the error message of a wrong phone is in Czech and names the phone',
  { tag: ['@TK-07', '@TK-07/AK15', '@N-2', '@TC-07-80'] },
  async ({ page, db, testServices, testBookings }) => {
    // Arrange: own service and free day D
    const { service, day } = await prepareClientDay({ db, testServices });
    const clientName = uniqueName('QA Klient');
    testBookings.track(clientName);
    const booking = new BookingPage(page);
    await new Tk07Pages(page).openHome(service.id, day.iso, 'studio');
    await expect(booking.submitButton).toBeEnabled();

    // Act: a valid name, the phone "123"
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, '123');
    await booking.submitAndWaitForReply();

    // Assert: a Czech sentence that says it is about the phone
    await expect(booking.errorAlert).toContainText(ERROR_TEXT.INVALID_PHONE);
    const text = await booking.errorAlert.innerText();
    console.log(`message about the phone: ${text}`);
    expect(text).toMatch(/[áéíóúůýčďěňřšťž]/i);
    expect(text).toMatch(/telefon/i);
  },
);

// TC-07-80 (2 of 4)
// TK-07/AK15: (as above) Tady hláška o jménu z mezer: jmenuje jméno. Podle kódu aplikace hláška jméno nejmenuje (nález z docs/decisions.md).
test(
  'the error message of a name of spaces says that the name is empty or missing',
  { tag: ['@TK-07', '@TK-07/AK15', '@N-2', '@TC-07-80'] },
  async ({ page, db, testServices, testBookings }) => {
    // Arrange
    const { service, day } = await prepareClientDay({ db, testServices });
    const booking = new BookingPage(page);
    await new Tk07Pages(page).openHome(service.id, day.iso, 'studio');
    await expect(booking.submitButton).toBeEnabled();
    testBookings.track('   ');

    // Act: the name of spaces, a valid phone
    await booking.chooseFirstTime();
    await booking.fillClient('   ', uniquePhone());
    await booking.submitAndWaitForReply();

    // Assert: a Czech sentence that names the name and says it is empty or missing (AK15)
    await expect(booking.errorAlert).toBeVisible();
    const text = await booking.errorAlert.innerText();
    console.log(`message about the name: ${text}`);
    expect(text).toMatch(/[áéíóúůýčďěňřšťž]/i);
    expect(text).toMatch(/jmén/i);
    expect(text).toMatch(/prázdn|chyb|vyplň|napiš/i);
  },
);

// TC-07-80 (3 of 4)
// TK-07/AK15: (as above) Tady hláška o délce služby 17 minut: jmenuje délku a povolené hodnoty. Podle kódu aplikace je hláška obecná.
test(
  'the error message of a service length of 17 minutes names the length and the allowed values',
  { tag: ['@TK-07', '@TK-07/AK15', '@N-2', '@TC-07-80'] },
  async ({ page, testServices, ownerPassword, testOwner }) => {
    // Arrange: an own service; the owner is logged in
    const service = await testServices.create({ name: uniqueName('QA Sluzba'), description: 'Test.', durationMinutes: 60, priceCzk: 700, active: true });
    await signInOwner(page, ownerPassword, testOwner);
    const services = new OwnerServicesPage(page);
    await services.open();
    const area = services.serviceByName(service.name);

    // Act: the length 17 minutes
    await area.fill({ durationMinutes: '17' });
    await area.submit();

    // Assert: the message names the length and says what is allowed (15 to 240 minutes)
    await expect(area.errorMessage).toBeVisible();
    const text = await area.errorMessage.innerText();
    console.log(`message about the length (the general message is "${adminErrorText('INVALID_INPUT')}"): ${text}`);
    expect(text).toMatch(/[áéíóúůýčďěňřšťž]/i);
    expect(text).toMatch(/délk/i);
    expect(text).toMatch(/15/);
    expect(text).toMatch(/240/);
  },
);

// TC-07-80 (4 of 4)
// TK-07/AK15: (as above) Tady hláška o dnech: poslední den nesmí být dřív než první.
test(
  'the error message of a last day before the first day says so',
  { tag: ['@TK-07', '@TK-07/AK15', '@N-2', '@TC-07-80'] },
  async ({ page, ownerPassword, testOwner }) => {
    // Arrange: the owner is logged in; the days are in the future and the first is after the last, so nothing can be affected
    await signInOwner(page, ownerPassword, testOwner);
    await new Tk07Pages(page).open('cancel-days');
    const cancel = new Tk07CancelDays(page);
    const lastDay = firstOpenDayFromDayAfterTomorrow();

    // Act: the last day is a day before the first
    await cancel.send(daysAfter(lastDay, 1).iso, lastDay.iso);

    // Assert: the message says that the last day must not be before the first
    await expect(cancel.error).toBeVisible();
    const text = await cancel.error.innerText();
    console.log(`message about the days: ${text}`);
    expect(text).toMatch(/[áéíóúůýčďěňřšťž]/i);
    expect(text).toContain(adminErrorText('RANGE_ENDS_BEFORE_START'));
  },
);
