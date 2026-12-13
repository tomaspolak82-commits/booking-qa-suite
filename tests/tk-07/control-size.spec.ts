// TK-07 AK2: at the width 360 px every control is at least 24 x 24 px, and the buttons and choices of the client are at least 44 px high.
// Test cases: docs/test-cases/TK-07-responzivita-a-uvodni-stranka.md (TC-07-86, TC-07-87).
import { PLACE_CLIENT_HOME, PLACE_STUDIO } from '../../data/tk07-texts';
import { BookingPage } from '../../pages/booking-page';
import { OwnerLoginPage } from '../../pages/owner-login-page';
import { ADMIN_PAGE_LABELS, Tk07Pages, type AdminPageName, type AdminTarget } from '../../pages/tk07-admin-pages';
import { Tk07Measure } from '../../pages/tk07-measure';
import { missingPagePath } from '../../support/missing-page';
import { signInOwner } from '../../support/overview-session';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { confirmForCardAndAudit, expectControlSizes } from '../../support/tk07-checks';
import { expect, prepareClientDay, prepareOwnerData, test } from '../../support/tk07-fixtures';

type PageOf = Parameters<typeof signInOwner>[0];

async function sizesOnPages(page: PageOf, names: AdminPageName[], target: AdminTarget): Promise<void> {
  const pages = new Tk07Pages(page);
  const measure = new Tk07Measure(page);
  for (const name of names) {
    await pages.open(name, target);
    await expectControlSizes(measure, ADMIN_PAGE_LABELS[name], false);
  }
}

// TC-07-86
// TK-07/AK2: Když se na šířce 360 px změří ovládací prvky stránek, pak každý má cíl dotyku aspoň 24 × 24 px a tlačítka a volby klienta jsou
// vysoká aspoň 44 px. (zdroj: N-1/AK1) Tady stránky klienta.
test(
  'the controls of the client are big enough at 360 px',
  { tag: ['@TK-07', '@TK-07/AK2', '@N-1/AK1', '@TC-07-86'] },
  async ({ page, db, testServices, testBookings }) => {
    // Arrange: window 360 px; own service, day D, name and phone
    await page.setViewportSize({ width: 360, height: 800 });
    const { service, day } = await prepareClientDay({ db, testServices });
    const clientName = uniqueName('QA Klient');
    testBookings.track(clientName);
    const booking = new BookingPage(page);
    const measure = new Tk07Measure(page);

    // Act and assert 1: the home page before a place is chosen
    await new Tk07Pages(page).openHome(service.id, day.iso);
    await expectControlSizes(measure, 'home page', true);

    // Act and assert 2: the form at the client home with the times and the fields
    await booking.showOffer(PLACE_CLIENT_HOME, service.name, day.iso);
    await expect(booking.addressField).toBeVisible();
    await expectControlSizes(measure, 'form U vás doma', true);

    // Act and assert 3: a valid booking at the studio; the confirmation with the link to the phone
    await booking.showOffer(PLACE_STUDIO, service.name, day.iso);
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, uniquePhone());
    await booking.submit();
    await expect(booking.confirmationHeading).toBeVisible();
    await expectControlSizes(measure, 'confirmation', true);

    // Act and assert 4: the page "not found"
    await new Tk07Pages(page).openNotFound(missingPagePath());
    await expectControlSizes(measure, 'page not found', true);

    // Assert 5: the confirmation was real
    expect(await testBookings.findByCustomerName(clientName)).toHaveLength(1);
  },
);

// TC-07-87 (1 of 3)
// TK-07/AK2: (as above) Tady stránky správy: přihlášení, přehled týdne, přehled dne D.
test(
  'the controls of the login and of the overviews are big enough at 360 px',
  { tag: ['@TK-07', '@TK-07/AK2', '@N-1/AK1', '@TC-07-87'] },
  async ({ page, db, testServices, testBookings, ownerPassword, testOwner }) => {
    // Arrange
    await page.setViewportSize({ width: 360, height: 800 });
    const data = await prepareOwnerData({ db, testServices, testBookings });
    const login = new OwnerLoginPage(page);

    // Act and assert
    await login.open();
    await login.expectFormShown();
    await expect(expectControlSizes(new Tk07Measure(page), 'login', false)).resolves.toBeUndefined();
    await signInOwner(page, ownerPassword, testOwner);
    await sizesOnPages(page, ['week', 'day'], { isoDay: data.day.iso });
  },
);

// TC-07-87 (2 of 3)
// TK-07/AK2: (as above) Tady Zapsat rezervaci, detail rezervace, Blokace a Zrušit dny.
test(
  'the controls of the forms of the administration are big enough at 360 px',
  { tag: ['@TK-07', '@TK-07/AK2', '@N-1/AK1', '@TC-07-87'] },
  async ({ page, db, testServices, testBookings, ownerPassword, testOwner }) => {
    // Arrange
    await page.setViewportSize({ width: 360, height: 800 });
    const data = await prepareOwnerData({ db, testServices, testBookings });
    await signInOwner(page, ownerPassword, testOwner);

    // Act and assert
    await expect(sizesOnPages(page, ['manual', 'detail', 'blocks', 'cancel-days'], { bookingId: data.pending.id })).resolves.toBeUndefined();
  },
);

// TC-07-87 (3 of 3)
// TK-07/AK2: (as above) Tady Klienti, karta klienta, Audit, Služby a Nastavení (zaškrtávací políčka „Zavřeno“, pole data a času).
test(
  'the controls of the lists and of the settings of the administration are big enough at 360 px',
  { tag: ['@TK-07', '@TK-07/AK2', '@N-1/AK1', '@TC-07-87'] },
  async ({ page, db, testServices, testBookings, tk07Cards, ownerPassword, testOwner }) => {
    // Arrange: a card and a record of the audit made by the owner's confirmation
    await page.setViewportSize({ width: 360, height: 800 });
    const data = await prepareOwnerData({ db, testServices, testBookings });
    await signInOwner(page, ownerPassword, testOwner);
    const cardId = await confirmForCardAndAudit(page, data, tk07Cards);

    // Act and assert
    await expect(sizesOnPages(page, ['clients', 'card', 'audit', 'services', 'settings'], { cardId })).resolves.toBeUndefined();
  },
);
