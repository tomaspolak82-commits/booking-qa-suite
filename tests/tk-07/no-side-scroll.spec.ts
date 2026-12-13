// TK-07 AK1: at the width 360 px no page of the client or of the administration can be moved sideways; the wide audit list scrolls only in its
// own frame. Test cases: docs/test-cases/TK-07-responzivita-a-uvodni-stranka.md (TC-07-81 to TC-07-85).
import { NOTE_500, textOfLength, ERROR_TEXT } from '../../data/booking-data';
import { adminErrorText, PLACE_CLIENT_HOME, PLACE_STUDIO } from '../../data/tk07-texts';
import { BookingPage } from '../../pages/booking-page';
import { OwnerLoginPage } from '../../pages/owner-login-page';
import { OwnerServicesPage } from '../../pages/owner-services-page';
import { ADMIN_PAGE_LABELS, Tk07Pages, type AdminPageName, type AdminTarget } from '../../pages/tk07-admin-pages';
import { Tk07AuditRows } from '../../pages/tk07-audit-rows';
import { Tk07Measure } from '../../pages/tk07-measure';
import { missingPagePath } from '../../support/missing-page';
import { signInOwner } from '../../support/overview-session';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { confirmForCardAndAudit, expectNoSideScroll } from '../../support/tk07-checks';
import { expect, prepareClientDay, prepareOwnerData, storedDuration, test } from '../../support/tk07-fixtures';

type PageOf = Parameters<typeof signInOwner>[0];

// Opens the pages of the administration one by one and checks that none can be moved sideways; returns the pages that were checked.
async function noScrollOnPages(page: PageOf, names: AdminPageName[], target: AdminTarget): Promise<string[]> {
  const pages = new Tk07Pages(page);
  const measure = new Tk07Measure(page);
  const checked: string[] = [];
  for (const name of names) {
    await pages.open(name, target);
    await expectNoSideScroll(measure, ADMIN_PAGE_LABELS[name]);
    checked.push(ADMIN_PAGE_LABELS[name]);
  }
  return checked;
}

// TC-07-81
// TK-07/AK1: Když se otevře kterákoli stránka klienta nebo správy na šířce 360 px, pak stránka nemá vodorovný posuvník; široký obsah (výpis
// auditu) se posouvá jen uvnitř vlastního rámečku. (zdroj: N-1/AK1) Tady stránky klienta.
test(
  'the pages of the client have no sideways scroll at 360 px',
  { tag: ['@TK-07', '@TK-07/AK1', '@N-1/AK1', '@TC-07-81'] },
  async ({ page, db, testServices }) => {
    // Arrange: window 360 px; own service and free day D
    await page.setViewportSize({ width: 360, height: 800 });
    const { service, day } = await prepareClientDay({ db, testServices });
    const booking = new BookingPage(page);
    const measure = new Tk07Measure(page);

    // Act and assert: the home page, the form at the studio, the form at the client home, the page "not found"
    await booking.open();
    await expect(booking.sectionHeading).toBeVisible();
    await expectNoSideScroll(measure, 'home page');
    await booking.showOffer(PLACE_STUDIO, service.name, day.iso);
    await expect(booking.timeOptions).not.toHaveCount(0);
    await expectNoSideScroll(measure, 'form U nás');
    await booking.showOffer(PLACE_CLIENT_HOME, service.name, day.iso);
    await expect(booking.addressField).toBeVisible();
    await expectNoSideScroll(measure, 'form U vás doma');
    await new Tk07Pages(page).openNotFound(missingPagePath());
    await expectNoSideScroll(measure, 'page not found');
  },
);

// TC-07-82 (1 of 3)
// TK-07/AK1: (as above) Tady stránky správy: přihlášení, přehled týdne a přehled dne D.
test(
  'the login and the overviews have no sideways scroll at 360 px',
  { tag: ['@TK-07', '@TK-07/AK1', '@N-1/AK1', '@TC-07-82'] },
  async ({ page, db, testServices, testBookings, ownerPassword, testOwner }) => {
    // Arrange
    await page.setViewportSize({ width: 360, height: 800 });
    const data = await prepareOwnerData({ db, testServices, testBookings });
    const login = new OwnerLoginPage(page);

    // Act and assert
    await login.open();
    await login.expectFormShown();
    await expect(expectNoSideScroll(new Tk07Measure(page), 'login')).resolves.toBeUndefined();
    await signInOwner(page, ownerPassword, testOwner);
    const checked = await noScrollOnPages(page, ['week', 'day'], { isoDay: data.day.iso });
    console.log(`pages checked: login, ${checked.join(', ')}`);
  },
);

// TC-07-82 (2 of 3)
// TK-07/AK1: (as above) Tady Zapsat rezervaci, detail rezervace, Blokace a Zrušit dny.
test(
  'the forms of the administration have no sideways scroll at 360 px',
  { tag: ['@TK-07', '@TK-07/AK1', '@N-1/AK1', '@TC-07-82'] },
  async ({ page, db, testServices, testBookings, ownerPassword, testOwner }) => {
    // Arrange
    await page.setViewportSize({ width: 360, height: 800 });
    const data = await prepareOwnerData({ db, testServices, testBookings });
    await signInOwner(page, ownerPassword, testOwner);

    // Act and assert
    const checked = await noScrollOnPages(page, ['manual', 'detail', 'blocks', 'cancel-days'], { bookingId: data.pending.id });
    expect(checked).toHaveLength(4);
    console.log(`pages checked: ${checked.join(', ')}`);
  },
);

// TC-07-82 (3 of 3)
// TK-07/AK1: (as above) Tady Klienti, karta klienta, Audit, Služby a Nastavení.
test(
  'the lists and the settings of the administration have no sideways scroll at 360 px',
  { tag: ['@TK-07', '@TK-07/AK1', '@N-1/AK1', '@TC-07-82'] },
  async ({ page, db, testServices, testBookings, tk07Cards, ownerPassword, testOwner }) => {
    // Arrange: a card and a record of the audit made by the owner's confirmation
    await page.setViewportSize({ width: 360, height: 800 });
    const data = await prepareOwnerData({ db, testServices, testBookings });
    await signInOwner(page, ownerPassword, testOwner);
    const cardId = await confirmForCardAndAudit(page, data, tk07Cards);

    // Act and assert
    const checked = await noScrollOnPages(page, ['clients', 'card', 'audit', 'services', 'settings'], { cardId });
    expect(checked).toHaveLength(5);
    console.log(`pages checked: ${checked.join(', ')}`);
  },
);

// TC-07-83
// TK-07/AK1: (as above) Tady široký výpis auditu: na 360 px karty, na 700 px tabulka, která se posouvá jen v rámečku „Audit“.
test(
  'the wide audit list scrolls only inside its own frame',
  { tag: ['@TK-07', '@TK-07/AK1', '@N-1/AK1', '@TC-07-83'] },
  async ({ page, db, testServices, testBookings, tk07Cards, ownerPassword, testOwner }) => {
    // Arrange: the owner confirms a booking of the test, so the audit has a record of it
    const data = await prepareOwnerData({ db, testServices, testBookings });
    await signInOwner(page, ownerPassword, testOwner);
    await confirmForCardAndAudit(page, data, tk07Cards);
    const audit = new Tk07AuditRows(page);
    const measure = new Tk07Measure(page);

    // Act and assert 1: at 360 px the page does not move sideways and the record of the booking shows its data
    await page.setViewportSize({ width: 360, height: 800 });
    await audit.open(data.second.id);
    await expect(audit.rowOf(data.second.name)).toBeVisible();
    await expectNoSideScroll(measure, 'audit at 360 px');
    await expect(audit.rowOf(data.second.name)).toContainText('majitelka');
    await expect(audit.rowOf(data.second.name)).toContainText('Rezervace potvrzena');
    await expect(audit.rowOf(data.second.name)).toContainText('stav');
    await expect(audit.rowOf(data.second.name)).toContainText(/\d{1,2}:\d{2}/);

    // Act and assert 2: at 700 px the page does not move sideways, the list is wider than its frame and scrolls in it
    await page.setViewportSize({ width: 700, height: 800 });
    await audit.open(data.second.id);
    await expect(audit.rowOf(data.second.name)).toBeVisible();
    await expectNoSideScroll(measure, 'audit at 700 px');
    const frame = await audit.frameScroll();
    console.log(`frame of the audit at 700 px: content ${frame.contentWidth} px, frame ${frame.frameWidth} px, overflow-x ${frame.overflowX}`);
    expect(frame.contentWidth, 'the list is wider than its frame').toBeGreaterThan(frame.frameWidth);
    expect(['auto', 'scroll']).toContain(frame.overflowX);
  },
);

// TC-07-84
// TK-07/AK1: (as above) Tady dlouhé jméno bez mezer (100 znaků) a poznámka (500 znaků) v přehledu dne, v detailu a v auditu.
test(
  'a name of 100 characters without spaces does not widen the pages at 360 px',
  { tag: ['@TK-07', '@TK-07/AK1', '@N-1/AK1', '@TC-07-84'] },
  async ({ page, db, testServices, testBookings, ownerPassword, testOwner }) => {
    // Arrange: the booking of the client is sent by the form at 360 px (the audit record "Nová rezervace" is made by the application)
    await page.setViewportSize({ width: 360, height: 800 });
    const { service, day } = await prepareClientDay({ db, testServices });
    const longName = textOfLength(100, uniqueName('QADlouhe').replace(' ', ''));
    testBookings.track(longName);
    const booking = new BookingPage(page);
    await booking.open();
    await booking.showOffer(PLACE_STUDIO, service.name, day.iso);
    await booking.chooseFirstTime();
    await booking.fillClient(longName, uniquePhone());
    await booking.fillNote(NOTE_500);
    await booking.submit();
    await expect(booking.confirmationHeading).toBeVisible();
    const stored = await testBookings.findByCustomerName(longName);
    expect(stored).toHaveLength(1);

    // Act and assert: the owner opens the overview of the day D, the detail and the audit of the booking
    await signInOwner(page, ownerPassword, testOwner);
    const pages = new Tk07Pages(page);
    const measure = new Tk07Measure(page);
    await pages.open('day', { isoDay: day.iso });
    await expect(pages.body).toContainText(longName);
    await expectNoSideScroll(measure, 'overview of the day D');
    await pages.open('detail', { bookingId: stored[0].id });
    await expect(pages.body).toContainText(longName);
    await expectNoSideScroll(measure, 'detail');
    const audit = new Tk07AuditRows(page);
    await audit.open(stored[0].id);
    await expect(audit.rowOf(longName)).toBeVisible();
    await expect(audit.rowOf(longName)).toContainText('Nová rezervace');
    await expectNoSideScroll(measure, 'audit of the booking');
  },
);

// TC-07-85
// TK-07/AK1: (as above) Tady hláška o telefonu, potvrzení rezervace a hláška o délce služby.
test(
  'the error messages and the confirmation do not widen the pages at 360 px',
  { tag: ['@TK-07', '@TK-07/AK1', '@N-1/AK1', '@TC-07-85'] },
  async ({ page, db, testServices, testBookings, ownerPassword, testOwner }) => {
    // Arrange: window 360 px; own service and free day D
    await page.setViewportSize({ width: 360, height: 800 });
    const { service, day } = await prepareClientDay({ db, testServices });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const booking = new BookingPage(page);
    const measure = new Tk07Measure(page);
    await booking.open();
    await booking.showOffer(PLACE_STUDIO, service.name, day.iso);
    await expect(booking.submitButton).toBeEnabled();

    // Act and assert 1: the phone "123"; the message about the phone is whole on the page
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, '123');
    await booking.submitAndWaitForReply();
    await expect(booking.errorAlert).toContainText(ERROR_TEXT.INVALID_PHONE);
    await expectNoSideScroll(measure, 'message about the phone');

    // Act and assert 2: the phone is corrected; the confirmation
    await booking.fillPhone(phone);
    await booking.submit();
    await expect(booking.confirmationHeading).toBeVisible();
    await expectNoSideScroll(measure, 'confirmation');

    // Act and assert 3: the owner changes the length of the own service to 17 minutes; the message of the form
    await signInOwner(page, ownerPassword, testOwner);
    const services = new OwnerServicesPage(page);
    await services.open();
    const area = services.serviceByName(service.name);
    await area.fill({ durationMinutes: '17' });
    await area.submit();
    await expect(area.errorMessage).toHaveText(adminErrorText('INVALID_INPUT'));
    await expectNoSideScroll(measure, 'message about the length');

    // Assert 4: the booking is saved, the service has its old length
    expect(await testBookings.findByCustomerName(clientName)).toHaveLength(1);
    expect(await storedDuration(db, service.id)).toBe(service.durationMinutes);
  },
);
