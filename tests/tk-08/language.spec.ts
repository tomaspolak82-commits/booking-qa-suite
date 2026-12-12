// TK-08 AK3: every page has the document language cs, and a browser with English settings shows the same Czech texts.
// Test cases: docs/test-cases/TK-08-jazyk-paticka-repozitar.md (TC-08-67 and TC-08-68).
import type { BrowserContext } from '@playwright/test';
import { TEST_SERVICE } from '../../data/booking-data';
import { FOOTER_SENTENCE, NOT_FOUND_HEADING } from '../../data/tk08-language-footer';
import { HomePage } from '../../pages/home-page';
import { OwnerAdminPage } from '../../pages/owner-admin-page';
import { OwnerLoginPage } from '../../pages/owner-login-page';
import { SitePage } from '../../pages/site-page';
import { newLocaleContext } from '../../support/locale-browsers';
import { missingPagePath } from '../../support/missing-page';
import type { TestOwner } from '../../support/owner';
import { uniqueName } from '../../support/services';
import { expect, test } from '../../support/tk08-fixtures';

// TC-08-67
// TK-08/AK3: Když se otevře kterákoli stránka, pak má dokument jazyk `cs` a prohlížeč s anglickým nastavením jazyka
// (Accept-Language en-US) ukáže stejné české texty. (zdroj: N-4) Tady jazyk dokumentu v odpovědi serveru.
test(
  'the document language is cs on the home, the login and the missing page even with Accept-Language en-US',
  { tag: ['@TK-08', '@TK-08/AK3', '@N-4', '@TC-08-67'] },
  async ({ request }) => {
    const pages = [
      { name: 'home page', path: '/', status: 200 },
      { name: 'login page of the administration', path: '/sprava', status: 200 },
      { name: 'address that does not exist', path: missingPagePath(), status: 404 },
    ];
    for (const page of pages) {
      await test.step(`${page.name} (${page.path})`, async () => {
        // Act: the same request with the English language of the browser
        const response = await request.get(page.path, { headers: { 'Accept-Language': 'en-US' } });

        // Assert: the page is the one asked for, and its document says cs
        expect(response.status()).toBe(page.status);
        expect(await response.text()).toMatch(/<html[^>]*\blang="cs"/);
      });
    }
  },
);

type PagesRead = { acceptLanguage: string; home: string; notFound: string; login: string; overview: string };

// Opens the four pages in one browser and returns the text of each as the visitor sees it. The language of every document is
// checked on the way. The owner signs in last (the login page is read before that).
async function readFourPages(context: BrowserContext, serviceName: string, ownerPassword: string, owner: TestOwner): Promise<PagesRead> {
  const page = await context.newPage();
  const site = new SitePage(page);
  const home = new HomePage(page);
  const login = new OwnerLoginPage(page);
  const admin = new OwnerAdminPage(page);

  const acceptLanguage = await site.openReadingAcceptLanguage('/');
  await expect(home.serviceCard(serviceName)).toBeVisible();
  await site.expectLanguage('cs');
  const homeText = await site.visibleText();

  const missing = missingPagePath();
  await site.goto(missing);
  await expect(site.notFoundHeading(NOT_FOUND_HEADING)).toBeVisible();
  await site.expectLanguage('cs');
  const notFoundText = await site.visibleText();

  await login.open();
  await login.expectFormShown();
  await site.expectLanguage('cs');
  const loginText = await site.visibleText();

  await login.signIn(ownerPassword, owner);
  await admin.expectOverviewShown();
  await site.expectLanguage('cs');
  const overviewText = await site.visibleText();

  return { acceptLanguage, home: homeText, notFound: notFoundText, login: loginText, overview: overviewText };
}

// TC-08-68
// TK-08/AK3: Když se otevře kterákoli stránka, pak má dokument jazyk `cs` a prohlížeč s anglickým nastavením jazyka
// (Accept-Language en-US) ukáže stejné české texty. (zdroj: N-4) Tady shoda textů čtyř stránek v českém a anglickém prohlížeči.
test(
  'a browser with English settings shows the same Czech texts as a browser with Czech settings',
  { tag: ['@TK-08', '@TK-08/AK3', '@N-4', '@TC-08-68'] },
  async ({ browser, baseURL, ownerPassword, testOwner, testServices }) => {
    // Arrange: an own active service, so the home page has content to compare
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const czech = await newLocaleContext(browser, baseURL, testOwner.address, 'cs-CZ');
    const english = await newLocaleContext(browser, baseURL, testOwner.address, 'en-US');

    try {
      // Act: the same four pages in both browsers
      const fromCzech = await readFourPages(czech, service.name, ownerPassword, testOwner);
      const fromEnglish = await readFourPages(english, service.name, ownerPassword, testOwner);

      // Assert: the browsers really differ in the language they send ...
      expect(fromCzech.acceptLanguage).toMatch(/^cs/);
      expect(fromEnglish.acceptLanguage).toMatch(/^en/);

      // ... and the pages were drawn (the footer is in the text, so it is not the text "Načítám…" of a page not finished) ...
      for (const [name, text] of Object.entries(fromCzech)) {
        if (name !== 'acceptLanguage') expect(text, `${name} in the Czech browser`).toContain(FOOTER_SENTENCE);
      }

      // ... and the texts are exactly the same on all four pages
      expect(fromEnglish.home, 'home page').toBe(fromCzech.home);
      expect(fromEnglish.notFound, 'page not found').toBe(fromCzech.notFound);
      expect(fromEnglish.login, 'login page').toBe(fromCzech.login);
      expect(fromEnglish.overview, 'overview of bookings').toBe(fromCzech.overview);
    } finally {
      await czech.close();
      await english.close();
    }
  },
);
