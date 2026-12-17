// TK-07 AK13: with the text enlarged to 200 % no text is cut off and no two texts lie over each other, on the pages of the client and of the
// administration, at the width 1280 px and 360 px. Test cases: docs/test-cases/TK-07-pristupnost.md (TC-07-72, TC-07-73).
// The enlargement is the base font of the page doubled before every load (pages/tk07-measure.ts, doubleTheText). The manual check TC-07-74 is
// not automated (layer "ruční").
import { textOfLength } from '../../data/booking-data';
import { MIN_BASE_FONT_PX } from '../../data/tk07-texts';
import { BookingPage } from '../../pages/booking-page';
import { Tk07Pages, type AdminPageName } from '../../pages/tk07-admin-pages';
import { doubleTheText, Tk07Measure } from '../../pages/tk07-measure';
import { signInOwner } from '../../support/overview-session';
import { uniqueName } from '../../support/services';
import { confirmForCardAndAudit } from '../../support/tk07-checks';
import { expect, prepareClientDay, prepareOwnerData, test } from '../../support/tk07-fixtures';

// The page has no cut-off text and no overlapping texts; the sideways scroll of the page is only written down (at 1280 px).
async function expectReadable(measure: Tk07Measure, label: string, width: number): Promise<void> {
  const problems = await measure.textProblems();
  const scroll = await measure.scroll();
  const info = width === 1280 ? `; the page ${scroll.contentWidth > scroll.windowWidth ? 'can' : 'cannot'} be moved sideways (${scroll.contentWidth} / ${scroll.windowWidth})` : '';
  console.log(`${label} at ${width} px: ${problems.texts} text lines measured${info}`);
  expect(problems.texts, `${label} at ${width} px: no text was measured`).toBeGreaterThan(0);
  // The text really is twice as large; a size fixed in pixels would stay and nothing would be proved
  const sizes = await measure.fontSizes();
  expect(sizes.count, `${label} at ${width} px: no font size was measured`).toBeGreaterThan(0);
  expect(sizes.base, `${label} at ${width} px: the font of the body`).toBeGreaterThanOrEqual(MIN_BASE_FONT_PX * 2);
  expect(sizes.smallest.size, `${label} at ${width} px: the smallest font (${sizes.smallest.label})`).toBeGreaterThanOrEqual(MIN_BASE_FONT_PX * 2);
  expect(problems.cutOff, `${label} at ${width} px: cut-off texts`).toEqual([]);
  expect(problems.overlapping, `${label} at ${width} px: overlapping texts`).toEqual([]);
}

for (const width of [1280, 360]) {
  // TC-07-72 (1280 px, 360 px)
  // TK-07/AK13: Když se text na stránce zvětší na 200 %, pak se žádný text neztratí a nic se nepřekryje, na stránkách klienta i správy.
  // (zdroj: N-2/AK4) Tady stránky klienta: úvodní stránka s formulářem a chybová hláška.
  test(
    `with the text at 200 % the home page and its error message stay readable at ${width} px`,
    { tag: ['@TK-07', '@TK-07/AK13', '@N-2/AK4', '@TC-07-72'] },
    async ({ page, db, testServices, testBookings }) => {
      // Arrange: own service and day D; the text doubled before every load
      const { service, day } = await prepareClientDay({ db, testServices });
      const clientName = uniqueName('QA Klient');
      testBookings.track(clientName);
      await doubleTheText(page);
      await page.setViewportSize({ width, height: 720 });
      const booking = new BookingPage(page);
      const measure = new Tk07Measure(page);

      // Act and assert 1: the form at the studio
      await new Tk07Pages(page).openHome(service.id, day.iso, 'studio');
      await expect(booking.timeOptions).not.toHaveCount(0);
      await expectReadable(measure, 'home page', width);

      // Act and assert 2: a phone that is too short; the error message is whole on the screen
      await booking.chooseFirstTime();
      await expect(booking.submitButton).toBeEnabled();
      await booking.fillClient(clientName, '123');
      await booking.submitAndWaitForReply();
      await expect(booking.errorAlert).toBeVisible();
      const box = await booking.errorAlert.boundingBox();
      expect(box, 'the error message has a box').not.toBeNull();
      expect(box!.x, 'the error message starts inside the window').toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width, 'the error message ends inside the window').toBeLessThanOrEqual(width + 1);
      await expectReadable(measure, 'error message', width);
    },
  );

  // TC-07-73 (1280 px, 360 px)
  // TK-07/AK13: (as above) Tady stránky správy: přehled dne D, Zapsat rezervaci, Služby, Nastavení a Audit.
  test(
    `with the text at 200 % the pages of the administration stay readable at ${width} px`,
    { tag: ['@TK-07', '@TK-07/AK13', '@N-2/AK4', '@TC-07-73'] },
    async ({ page, db, testServices, testBookings, tk07Cards, ownerPassword, testOwner }) => {
      // Arrange: a pending booking with a name of 60 characters without a space on D, a record of the audit; then the text is doubled
      const longName = textOfLength(60, uniqueName('QADlouhe').replace(' ', ''));
      const data = await prepareOwnerData({ db, testServices, testBookings }, { longName });
      expect(data.pending.name).toHaveLength(60);
      await signInOwner(page, ownerPassword, testOwner);
      await confirmForCardAndAudit(page, data, tk07Cards);
      await doubleTheText(page);
      await page.setViewportSize({ width, height: 720 });
      const pages = new Tk07Pages(page);
      const measure = new Tk07Measure(page);

      // Act and assert: the five pages one after another
      for (const name of ['day', 'manual', 'services', 'settings', 'audit'] as AdminPageName[]) {
        await pages.open(name, { isoDay: data.day.iso });
        await expectReadable(measure, name, width);
      }
    },
  );
}
