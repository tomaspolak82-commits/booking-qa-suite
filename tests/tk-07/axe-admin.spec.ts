// TK-07 AK8 and AK9: the automatic check axe-core finds no violation on the pages of the administration, also with an error message.
// Test cases: docs/test-cases/TK-07-pristupnost.md (TC-07-63, TC-07-65). TC-07-63 is three tests (login and overview; forms; lists and cards),
// so no test is longer than the 30 seconds the suite allows.
import { adminErrorText } from '../../data/tk07-texts';
import { OwnerLoginPage } from '../../pages/owner-login-page';
import { OwnerOverviewPage } from '../../pages/owner-overview-page';
import { OwnerServicesPage } from '../../pages/owner-services-page';
import { ADMIN_PAGE_LABELS, Tk07Pages, type AdminPageName, type AdminTarget } from '../../pages/tk07-admin-pages';
import { signInOwner } from '../../support/overview-session';
import { uniqueName } from '../../support/services';
import { expectNoAxeViolations } from '../../support/tk07-axe';
import { expect, prepareOwnerData, storedDuration, test } from '../../support/tk07-fixtures';

// Opens the pages one by one and runs axe on each; returns the list of the pages that were checked.
async function checkPages(pages: Tk07Pages, page: Parameters<typeof expectNoAxeViolations>[0], names: AdminPageName[], target: AdminTarget): Promise<string[]> {
  const checked: string[] = [];
  for (const name of names) {
    await pages.open(name, target);
    await expectNoAxeViolations(page, ADMIN_PAGE_LABELS[name]);
    checked.push(ADMIN_PAGE_LABELS[name]);
  }
  return checked;
}

// TC-07-63 (1 of 3)
// TK-07/AK8: Když se spustí automatická kontrola axe-core (pravidla WCAG 2.0, 2.1 a 2.2, úroveň A a AA) na každé stránce klienta i správy,
// pak nenajde žádné porušení. (zdroj: N-2/AK1) Tady přihlášení, přehled týdne a přehled dne D.
test(
  'the login, the overview of the week and the overview of the day D pass the axe check',
  { tag: ['@TK-07', '@TK-07/AK8', '@N-2/AK1', '@TC-07-63'] },
  async ({ page, db, testServices, testBookings, ownerPassword, testOwner }) => {
    // Arrange: a pending booking of the test on D
    const data = await prepareOwnerData({ db, testServices, testBookings });
    const pages = new Tk07Pages(page);
    const login = new OwnerLoginPage(page);

    // Act and assert 1: nobody is logged in, the login is shown
    await login.open();
    await login.expectFormShown();
    await expectNoAxeViolations(page, 'login');

    // Act and assert 2: the owner logs in; the overview of the week, then of the day D
    await signInOwner(page, ownerPassword, testOwner);
    const checked = ['přihlášení', ...(await checkPages(pages, page, ['week', 'day'], { isoDay: data.day.iso }))];
    console.log(`pages checked: ${checked.join(', ')}`);
    expect(checked).toHaveLength(3);
  },
);

// TC-07-63 (2 of 3)
// TK-07/AK8: (as above) Tady Zapsat rezervaci, detail rezervace, Blokace a Zrušit dny.
test(
  'the forms of the administration (manual booking, detail, blocks, cancel days) pass the axe check',
  { tag: ['@TK-07', '@TK-07/AK8', '@N-2/AK1', '@TC-07-63'] },
  async ({ page, db, testServices, testBookings, ownerPassword, testOwner }) => {
    // Arrange
    const data = await prepareOwnerData({ db, testServices, testBookings });
    await signInOwner(page, ownerPassword, testOwner);

    // Act and assert: the four pages one after another, axe right after each is open
    const checked = await checkPages(new Tk07Pages(page), page, ['manual', 'detail', 'blocks', 'cancel-days'], { bookingId: data.pending.id });
    console.log(`pages checked: ${checked.join(', ')}`);
    expect(checked).toHaveLength(4);
  },
);

// TC-07-63 (3 of 3)
// TK-07/AK8: (as above) Tady Klienti, karta klienta, Audit, Služby a Nastavení. Karta a záznam auditu vzniknou potvrzením rezervace.
test(
  'the clients, the card, the audit, the services and the settings pass the axe check',
  { tag: ['@TK-07', '@TK-07/AK8', '@N-2/AK1', '@TC-07-63'] },
  async ({ page, db, testServices, testBookings, tk07Cards, ownerPassword, testOwner }) => {
    // Arrange: two pending bookings; the owner confirms the second one with "Nový klient", which writes a card and an audit record
    const data = await prepareOwnerData({ db, testServices, testBookings });
    tk07Cards.trackName(data.second.name);
    await signInOwner(page, ownerPassword, testOwner);
    const overview = new OwnerOverviewPage(page);
    await overview.confirmFromBar(data.second.name);
    await expect(overview.pendingRow(data.second.name)).toHaveCount(0);
    const cardId = await tk07Cards.idOf(data.second.name);

    // Act and assert: the five pages one after another
    const checked = await checkPages(new Tk07Pages(page), page, ['clients', 'card', 'audit', 'services', 'settings'], { cardId });
    console.log(`pages checked: ${checked.join(', ')}`);
    expect(checked).toHaveLength(5);
  },
);

// TC-07-65
// TK-07/AK9: Když se stejná kontrola spustí na stránce klienta i správy ve stavu s chybovou hláškou (např. odeslání s prázdným jménem),
// pak také nenajde žádné porušení. (zdroj: N-2/AK1) Tady přihlášení se špatným heslem a správa služeb s chybnou délkou.
test(
  'the login with a wrong password and the services with a wrong length pass the axe check',
  { tag: ['@TK-07', '@TK-07/AK9', '@N-2/AK1', '@TC-07-65'] },
  async ({ page, db, testServices, ownerPassword, testOwner }) => {
    // Arrange: an own active service
    const service = await testServices.create({ name: uniqueName('QA Sluzba'), description: 'Test.', durationMinutes: 60, priceCzk: 700, active: true });
    const login = new OwnerLoginPage(page);

    // Act and assert 1: one wrong password; the message is shown and axe finds nothing
    await login.open();
    await login.expectFormShown();
    await login.submitPassword(`${ownerPassword}-wrong`);
    await expect(login.wrongPasswordAlert).toBeVisible();
    await expectNoAxeViolations(page, 'login with a wrong password');

    // Act 2: the right password, the services, the length 17 minutes of the own service
    await login.signIn(ownerPassword, testOwner);
    const services = new OwnerServicesPage(page);
    await services.open();
    const area = services.serviceByName(service.name);
    await area.fill({ durationMinutes: '17' });
    await area.submit();

    // Assert 2: the error message is shown, axe finds nothing, and the service has its old length
    await expect(area.errorMessage).toBeVisible();
    await expect(area.errorMessage).toHaveText(adminErrorText('INVALID_INPUT'));
    await expectNoAxeViolations(page, 'services with an error');
    expect(await storedDuration(db, service.id)).toBe(60);
  },
);
