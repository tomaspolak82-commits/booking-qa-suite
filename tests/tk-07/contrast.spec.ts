// TK-07 AK10: the contrast computed from the real colours of the elements: normal text 4.5 : 1, large text, borders of fields and the outline of
// the focus 3 : 1. The colours are read in the browser (getComputedStyle), the ratio is computed by the WCAG formula in the test.
// Test cases: docs/test-cases/TK-07-pristupnost.md (TC-07-66, TC-07-67). The band with the photo is measured by TC-07-93.
import { STATUS_WORDS } from '../../data/tk07-texts';
import { BookingPage } from '../../pages/booking-page';
import { OwnerLoginPage } from '../../pages/owner-login-page';
import { Tk07Pages, type AdminPageName } from '../../pages/tk07-admin-pages';
import { readLook } from '../../pages/tk07-look';
import { TabWalk } from '../../pages/tk07-tab-walk';
import { missingPagePath } from '../../support/missing-page';
import { signInOwner } from '../../support/overview-session';
import { uniqueName } from '../../support/services';
import { confirmForCardAndAudit, expectLargeTextAndBorders, expectNormalTextContrast, expectOutlineContrast } from '../../support/tk07-checks';
import { expect, prepareClientDay, prepareOwnerData, test, writeThreeStates } from '../../support/tk07-fixtures';

// TC-07-66 (1 of 3)
// TK-07/AK10: Když se z hodnot vzhledu spočítá kontrast, pak běžný text má proti svému pozadí aspoň 4,5 : 1, velký text a hranice polí aspoň
// 3 : 1 a barva fokusu aspoň 3 : 1 proti pozadí. (zdroj: N-2/AK2) Tady úvodní stránka s formulářem, s chybovou hláškou a „nenalezeno“.
test(
  'normal text of the home page, of its error message and of the page "not found" has the contrast 4.5 : 1',
  { tag: ['@TK-07', '@TK-07/AK10', '@N-2/AK2', '@TC-07-66'] },
  async ({ page, db, testServices, testBookings }) => {
    // Arrange: own service and day D with three bookings (pending, confirmed, cancelled) and free times left
    const data = await prepareClientDay({ db, testServices });
    await writeThreeStates(data, testBookings);
    const clientName = uniqueName('QA Klient');
    testBookings.track(clientName);
    const pages = new Tk07Pages(page);
    const booking = new BookingPage(page);

    // Act and assert 1: the home page with the form at the studio
    await pages.openHome(data.service.id, data.day.iso, 'studio');
    await expect(booking.timeOptions).not.toHaveCount(0);
    await expectNormalTextContrast(await readLook(page), 'home page');

    // Act and assert 2: an error message of a phone that is too short
    await booking.chooseFirstTime();
    await expect(booking.submitButton).toBeEnabled();
    await booking.fillClient(clientName, '123');
    await booking.submitAndWaitForReply();
    await expect(booking.errorAlert).toBeVisible();
    await expectNormalTextContrast(await readLook(page), 'error message');

    // Act and assert 3: the page "not found"
    await pages.openNotFound(missingPagePath());
    await expectNormalTextContrast(await readLook(page), 'page not found');
  },
);

// TC-07-66 (2 of 3)
// TK-07/AK10: (as above) Tady přihlášení před přihlášením a přehled dne D se štítky stavu rezervací.
test(
  'normal text of the login and of the overview of the day D, with the labels of the states, has the contrast 4.5 : 1',
  { tag: ['@TK-07', '@TK-07/AK10', '@N-2/AK2', '@TC-07-66'] },
  async ({ page, db, testServices, testBookings, ownerPassword, testOwner }) => {
    // Arrange
    const data = await prepareClientDay({ db, testServices });
    await writeThreeStates(data, testBookings);

    // Act and assert 1: the login, nobody is logged in
    const login = new OwnerLoginPage(page);
    await login.open();
    await login.expectFormShown();
    await expectNormalTextContrast(await readLook(page), 'login');

    // Act and assert 2: the owner opens the overview of the day D; the labels of the three states are among the measured texts
    await signInOwner(page, ownerPassword, testOwner);
    await new Tk07Pages(page).open('day', { isoDay: data.day.iso });
    const look = await readLook(page);
    await expectNormalTextContrast(look, 'overview of the day D');
    for (const word of Object.values(STATUS_WORDS)) {
      expect(look.normal.some((item) => item.text === word), `the label of the state "${word}" was measured`).toBe(true);
    }
  },
);

// TC-07-66 (3 of 3)
// TK-07/AK10: (as above) Tady Audit, správa služeb a nastavení.
test(
  'normal text of the audit, of the services and of the settings has the contrast 4.5 : 1',
  { tag: ['@TK-07', '@TK-07/AK10', '@N-2/AK2', '@TC-07-66'] },
  async ({ page, db, testServices, testBookings, tk07Cards, ownerPassword, testOwner }) => {
    // Arrange: the second booking is confirmed by the owner, so the audit has a record of the test
    const data = await prepareOwnerData({ db, testServices, testBookings });
    await signInOwner(page, ownerPassword, testOwner);
    await confirmForCardAndAudit(page, data, tk07Cards);
    const pages = new Tk07Pages(page);

    // Act and assert: the three pages one after another
    for (const name of ['audit', 'services', 'settings'] as AdminPageName[]) {
      await pages.open(name);
      await expect(expectNormalTextContrast(await readLook(page), name)).resolves.toBeUndefined();
    }
  },
);

// TC-07-67 (1 of 3)
// TK-07/AK10: Když se z hodnot vzhledu spočítá kontrast, pak běžný text má proti svému pozadí aspoň 4,5 : 1, velký text a hranice polí aspoň
// 3 : 1 a barva fokusu aspoň 3 : 1 proti pozadí. (zdroj: N-2/AK2) Tady úvodní stránka s formulářem.
test(
  'large text, borders of fields and the outline of every stop of Tab have the contrast 3 : 1 on the home page',
  { tag: ['@TK-07', '@TK-07/AK10', '@N-2/AK2', '@TC-07-67'] },
  async ({ page, db, testServices }) => {
    // Arrange
    const data = await prepareClientDay({ db, testServices });
    const pages = new Tk07Pages(page);
    const booking = new BookingPage(page);
    await pages.openHome(data.service.id, data.day.iso, 'studio');
    await expect(booking.timeOptions).not.toHaveCount(0);
    await expect(booking.submitButton).toBeEnabled();

    // Act and assert 1: large text (headings) and borders of the fields and of the choices
    await expectLargeTextAndBorders(await readLook(page), 'home page');

    // Act and assert 2: the walk with Tab, the outline of every stop
    await expectOutlineContrast(await new TabWalk(page).walk(), 'home page');
  },
);

// TC-07-67 (2 of 3)
// TK-07/AK10: (as above) Tady přehled dne D v administraci.
test(
  'large text, borders and the outline of every stop of Tab have the contrast 3 : 1 in the overview of the day D',
  { tag: ['@TK-07', '@TK-07/AK10', '@N-2/AK2', '@TC-07-67'] },
  async ({ page, db, testServices, testBookings, ownerPassword, testOwner }) => {
    // Arrange: the owner is logged in; a pending booking of the test is on D
    const data = await prepareOwnerData({ db, testServices, testBookings });
    await signInOwner(page, ownerPassword, testOwner);
    await new Tk07Pages(page).open('day', { isoDay: data.day.iso });

    // Act and assert
    await expect(expectLargeTextAndBorders(await readLook(page), 'overview of the day D')).resolves.toBeUndefined();
    await expectOutlineContrast(await new TabWalk(page).walk(), 'overview of the day D');
  },
);

// TC-07-67 (3 of 3)
// TK-07/AK10: (as above) Tady Zapsat rezervaci a správa služeb.
test(
  'large text, borders and the outline of every stop of Tab have the contrast 3 : 1 in the manual booking and in the services',
  { tag: ['@TK-07', '@TK-07/AK10', '@N-2/AK2', '@TC-07-67'] },
  async ({ page, db, testServices, testBookings, ownerPassword, testOwner }) => {
    // Arrange
    await prepareOwnerData({ db, testServices, testBookings });
    await signInOwner(page, ownerPassword, testOwner);
    const pages = new Tk07Pages(page);

    // Act and assert: the two pages one after another
    for (const name of ['manual', 'services'] as AdminPageName[]) {
      await pages.open(name);
      await expect(expectLargeTextAndBorders(await readLook(page), name)).resolves.toBeUndefined();
      await expectOutlineContrast(await new TabWalk(page).walk(), name);
    }
  },
);
