// TK-07 AK12: the base font is at least 18 px, and the pages download no font (only the font of the device).
// Test cases: docs/test-cases/TK-07-pristupnost.md (TC-07-70, TC-07-71).
import { MIN_BASE_FONT_PX } from '../../data/tk07-texts';
import { BookingPage } from '../../pages/booking-page';
import { Tk07Pages } from '../../pages/tk07-admin-pages';
import { Tk07Measure } from '../../pages/tk07-measure';
import { signInOwner } from '../../support/overview-session';
import { expect, prepareClientDay, test } from '../../support/tk07-fixtures';

// TC-07-70
// TK-07/AK12: Když se změří základní písmo, pak je aspoň 18 px a stránka nepoužívá stahované písmo (jen písmo zařízení). (zdroj: N-2/AK4)
// Tady velikost písma na úvodní stránce, v přehledu a ve správě služeb.
test(
  'the base font is at least 18 px on the home page, in the overview and in the services',
  { tag: ['@TK-07', '@TK-07/AK12', '@N-2/AK4', '@TC-07-70'] },
  async ({ page, db, testServices, ownerPassword, testOwner }) => {
    // Arrange: own service and free day D, so the form with fields and times is on the page
    const { service, day } = await prepareClientDay({ db, testServices });
    const measure = new Tk07Measure(page);
    const report: string[] = [];
    const check = async (label: string) => {
      const sizes = await measure.fontSizes();
      report.push(`${label}: body ${sizes.base}px, smallest ${sizes.smallest.size}px (${sizes.smallest.label}), ${sizes.count} elements, sizes ${sizes.sizes.join(' ')}`);
      expect(sizes.count, `${label}: no text was measured`).toBeGreaterThan(0);
      expect(sizes.base, `${label}: the font of the body`).toBeGreaterThanOrEqual(MIN_BASE_FONT_PX);
      expect(sizes.smallest.size, `${label}: the smallest font (${sizes.smallest.label})`).toBeGreaterThanOrEqual(MIN_BASE_FONT_PX);
    };

    // Act and assert 1: the home page with the form
    const booking = new BookingPage(page);
    await new Tk07Pages(page).openHome(service.id, day.iso, 'studio');
    await expect(booking.timeOptions).not.toHaveCount(0);
    await check('home page');

    // Act and assert 2: the overview and the services of the owner
    await signInOwner(page, ownerPassword, testOwner);
    const pages = new Tk07Pages(page);
    await pages.open('week');
    await check('overview');
    await pages.open('services');
    await check('services');
    console.log(report.join('\n'));
  },
);

// TC-07-71
// TK-07/AK12: Když se změří základní písmo, pak je aspoň 18 px a stránka nepoužívá stahované písmo (jen písmo zařízení). (zdroj: N-2/AK4)
// Tady nic se nestáhne jako písmo.
test(
  'the pages download no font file and use only the font of the device',
  { tag: ['@TK-07', '@TK-07/AK12', '@N-2/AK4', '@TC-07-71'] },
  async ({ page, ownerPassword, testOwner }) => {
    // Arrange: a new browser context has no stored files; record every request from the start
    const requests: { url: string; type: string }[] = [];
    page.on('request', (request) => requests.push({ url: request.url(), type: request.resourceType() }));
    const booking = new BookingPage(page);

    // Act: the home page, then the owner logs in and opens the overview
    await booking.open();
    await expect(booking.sectionHeading).toBeVisible();
    const clientFonts = await page.evaluate(() => Array.from(document.fonts).filter((font) => font.status === 'loaded').map((font) => font.family));
    await signInOwner(page, ownerPassword, testOwner);
    const ownerFonts = await page.evaluate(() => Array.from(document.fonts).filter((font) => font.status === 'loaded').map((font) => font.family));

    // Assert: no request for a font, no font file by its name, nothing from another address, no loaded font on either page
    const appOrigin = new URL(page.url()).origin;
    console.log(`requests recorded: ${requests.length}`);
    expect(requests.length, 'requests were recorded').toBeGreaterThan(0);
    expect(requests.filter((request) => request.type === 'font').map((request) => request.url), 'requests of the type font').toEqual([]);
    expect(requests.filter((request) => /\.(woff2?|ttf|otf|eot)(\?|$)/i.test(request.url)).map((request) => request.url), 'font files by name').toEqual([]);
    expect(requests.filter((request) => !request.url.startsWith(appOrigin) && !request.url.startsWith('data:')).map((request) => request.url), 'other addresses').toEqual([]);
    expect(clientFonts, 'fonts loaded on the home page').toEqual([]);
    expect(ownerFonts, 'fonts loaded in the overview').toEqual([]);
  },
);
