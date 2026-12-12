// The overview of bookings on /sprava (US-09): the bar of pending bookings, the navigation of the overview, the days with their
// booking and block rows and the colours of the statuses. The only place with locators for these parts of the page (plan,
// section 2). The login itself is pages/owner-login-page.ts; the navigation "Správa" and the button "Odhlásit" are
// pages/owner-admin-page.ts. Texts come from data/overview.ts (app_src/src/texts/cs.ts).
//
// Locators by the order of docs: `data-testid` of the app (rows, days, statuses) first, then roles with a name (bar, navigation,
// links, buttons, headings). The button "Potvrdit" has no test id: its accessible name is "Potvrdit: <name>" (aria-label).
import type { BrowserContext, Locator, Page } from '@playwright/test';
import { overviewTexts } from '../data/overview';
import { expect } from '../support/fixtures';
import { czechDayLabel, czechDayPattern, squashSpaces } from '../support/overview-days';
import { ActionAnswer } from './action-answer';
import { isSubmission } from './booking-submission';

export type StatusColours = { background: string; text: string };

// A step of a walk through the links of the overview: the address of the link and the days the page showed after it.
export type Visit = { href: string; days: string[] };

// The effective background (the computed background of the element, or of the first ancestor whose background is not fully
// transparent; white when there is none) and the text colour of an element, both as "rgba(r,g,b,a)". Every colour goes through a
// canvas, so whatever notation the browser reports (rgb, oklch, color()) is compared as the same eight-bit values.
export async function coloursOf(element: Locator): Promise<StatusColours> {
  return element.evaluate((node) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('the browser gives no canvas to normalise colours with');
    const rgba = (css: string): number[] => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = '#010203';
      context.fillStyle = css;
      if (context.fillStyle === '#010203' && css.replace(/\s/g, '').toLowerCase() !== '#010203') throw new Error(`the colour ${css} is not understood by the canvas`);
      context.fillRect(0, 0, 1, 1);
      return Array.from(context.getImageData(0, 0, 1, 1).data);
    };
    let background = [255, 255, 255, 255];
    let holder: Element | null = node;
    while (holder) {
      const value = rgba(getComputedStyle(holder).backgroundColor);
      if (value[3] > 0) {
        background = value;
        break;
      }
      holder = holder.parentElement;
    }
    const text = rgba(getComputedStyle(node).color);
    return { background: `rgba(${background.join(',')})`, text: `rgba(${text.join(',')})` };
  });
}

// The reader of colours tried on a page made by hand (not the application): a text inside a parent with a background and no
// background of its own, a text in another colour than its own background, and a text in the colour of its own background. The
// page is opened in a tab of the given context and closed again.
export async function readColoursOfSamplePage(context: BrowserContext): Promise<{ inherited: StatusColours; readable: StatusColours; hidden: StatusColours }> {
  const sample = await context.newPage();
  try {
    await sample.setContent(
      '<div style="background:#336"><span id="inherited" style="color:#fff">a</span></div>' +
        '<span id="readable" style="background:#fff;color:#900">b</span>' +
        '<span id="hidden" style="background:#fff;color:#fff">c</span>',
    );
    return {
      inherited: await coloursOf(sample.locator('#inherited')),
      readable: await coloursOf(sample.locator('#readable')),
      hidden: await coloursOf(sample.locator('#hidden')),
    };
  } finally {
    await sample.close();
  }
}

// A text in the colour of its own background cannot be read (the specification gives no contrast limit, so nothing more is asked).
export const textDiffersFromBackground = (colours: StatusColours): boolean => colours.text !== colours.background;

// The names of `names` that the given row texts contain, in the order of the rows (a row names only its own client).
export function namesInOrder(rowTexts: string[], names: string[]): string[] {
  const found: string[] = [];
  for (const text of rowTexts) {
    const own = names.find((name) => text.includes(name));
    if (own !== undefined) found.push(own);
  }
  return found;
}

export class OwnerOverviewPage {
  private readonly visits: Visit[] = [];

  constructor(private readonly page: Page) {}

  // Opens the address with a full load and returns the HTTP status of the answer to the document request.
  async open(path = '/sprava'): Promise<number> {
    const response = await this.page.goto(path);
    if (!response) throw new Error(`the address ${path} gave no answer to the document request`);
    return response.status();
  }

  // --- the bar of pending bookings ---

  // Row 2: a section with an accessible name is a landmark "region".
  get pendingBar(): Locator {
    return this.page.getByRole('region', { name: overviewTexts.pendingHeading, exact: true });
  }

  get pendingRows(): Locator {
    return this.pendingBar.getByTestId('pending-row');
  }

  pendingRow(clientName: string): Locator {
    return this.pendingRows.filter({ hasText: clientName });
  }

  confirmInBar(clientName: string): Locator {
    return this.pendingBar.getByRole('button', { name: `${overviewTexts.confirm}: ${clientName}`, exact: true });
  }

  // Any button "Potvrdit: <name>" of the bar (for the check that the bar has none).
  get anyConfirmInBar(): Locator {
    return this.pendingBar.getByRole('button', { name: new RegExp(`^${overviewTexts.confirm}`) });
  }

  get pendingHeading(): Locator {
    return this.pendingBar.getByRole('heading', { name: overviewTexts.pendingHeading, exact: true });
  }

  get noPendingText(): Locator {
    return this.pendingBar.getByText(overviewTexts.noPending, { exact: true });
  }

  // Clicks "Potvrdit" of the bar for one client and returns the answer of the server action of this click (the waiting starts
  // together with the click, so the answer cannot be missed and an older one is never taken for it).
  async confirmFromBar(clientName: string): Promise<ActionAnswer> {
    const [response] = await Promise.all([this.page.waitForResponse((answered) => isSubmission(answered.request())), this.confirmInBar(clientName).click()]);
    return ActionAnswer.of(response);
  }

  // The whole text of the row of one client in the bar (term, service, name, phone and what the row holds), white space squashed.
  async pendingRowText(clientName: string): Promise<string> {
    await expect(this.pendingRow(clientName)).toHaveCount(1);
    return squashSpaces(await this.pendingRow(clientName).innerText());
  }

  async pendingRowTexts(): Promise<string[]> {
    return (await this.pendingRows.allTextContents()).map(squashSpaces);
  }

  // The names of `names` that have a row in the bar, in the order of the bar (foreign rows of other tests are not looked at).
  async ownNamesInBar(names: string[]): Promise<string[]> {
    return namesInOrder(await this.pendingRowTexts(), names);
  }

  // The bar stands before the navigation of the overview and before the first day, in the document and on the screen (the order of
  // nodes alone could be turned around by styles, the vertical position of what is drawn could not be faked by the order).
  async barAboveOverview(): Promise<{ inDocument: boolean; onScreen: boolean }> {
    const barHandle = await this.pendingBar.elementHandle();
    const navigationHandle = await this.navigation.elementHandle();
    const firstDayHandle = await this.days.first().elementHandle();
    const inDocument = await this.page.evaluate(
      ([bar, navigation, firstDay]) =>
        Boolean(bar.compareDocumentPosition(navigation) & Node.DOCUMENT_POSITION_FOLLOWING) && Boolean(bar.compareDocumentPosition(firstDay) & Node.DOCUMENT_POSITION_FOLLOWING),
      [barHandle, navigationHandle, firstDayHandle],
    );
    const barBox = await this.pendingBar.boundingBox();
    const navigationBox = await this.navigation.boundingBox();
    const firstDayBox = await this.days.first().boundingBox();
    if (!barBox || !navigationBox || !firstDayBox) throw new Error('the bar, the navigation or the first day is not drawn, so the positions cannot be compared');
    return { inDocument, onScreen: barBox.y < navigationBox.y && barBox.y < firstDayBox.y };
  }

  // --- the navigation of the overview ---

  get navigation(): Locator {
    return this.page.getByRole('navigation', { name: overviewTexts.overviewLabel, exact: true });
  }

  link(name: string): Locator {
    return this.navigation.getByRole('link', { name, exact: true });
  }

  // Clicks a link of the overview and proves the navigation: the link has the address the test expects, the address of the page is
  // that address (and not the address before), and the page shows the expected days. Records the step for expectFullLoads().
  // `day` is the value of `den` in the address, none for a link without it.
  async follow(linkName: string, expected: { view: 'den' | 'tyden'; day?: string; days: string[] }): Promise<void> {
    const href = `/sprava?pohled=${expected.view}${expected.day === undefined ? '' : `&den=${expected.day}`}`;
    const link = this.link(linkName);
    await expect(link).toHaveAttribute('href', href);
    const before = this.page.url();
    await link.click();
    await expect(this.page).toHaveURL(href);
    expect(this.page.url(), `the click on "${linkName}" did not change the address`).not.toBe(before);
    await this.expectDays(expected.days);
    this.visits.push({ href, days: expected.days });
  }

  // The addresses of the links that were followed are opened by a full load in a second tab of the same logged-in context: the
  // server answers with HTTP 200 and draws the same days (a click served from the cache of the browser would not show a stale link).
  async expectFullLoads(context: BrowserContext): Promise<void> {
    for (const visit of this.visits) {
      const tab = await context.newPage();
      try {
        const other = new OwnerOverviewPage(tab);
        expect(await other.open(visit.href), `full load of ${visit.href}`).toBe(200);
        await other.expectDays(visit.days);
      } finally {
        await tab.close();
      }
    }
  }

  // --- the days ---

  get days(): Locator {
    return this.page.getByTestId('overview-day');
  }

  get dayHeadings(): Locator {
    return this.days.getByRole('heading', { level: 2 });
  }

  // The headings of the shown days as text, white space squashed.
  async dayHeadingTexts(): Promise<string[]> {
    return (await this.dayHeadings.allTextContents()).map(squashSpaces);
  }

  // The page shows exactly these days, in this order (the count is part of the check of a list of texts).
  async expectDays(isoDays: string[]): Promise<void> {
    await expect(this.days).toHaveCount(isoDays.length);
    await expect(this.dayHeadings).toHaveText(isoDays.map(czechDayLabel));
  }

  // The section of one day; the heading names it (row 2).
  day(isoDay: string): Locator {
    return this.days.filter({ has: this.page.getByRole('heading', { name: czechDayPattern(isoDay) }) });
  }

  // Any element of the page with this text (for the proof that a unique client name is nowhere on the page).
  anywhereOnPage(text: string): Locator {
    return this.page.getByText(text);
  }

  get bookingRows(): Locator {
    return this.page.getByTestId('booking-row');
  }

  // The row of a booking anywhere in the shown days (the client name is unique).
  bookingRow(clientName: string): Locator {
    return this.bookingRows.filter({ hasText: clientName });
  }

  bookingRowIn(isoDay: string, clientName: string): Locator {
    return this.day(isoDay).getByTestId('booking-row').filter({ hasText: clientName });
  }

  bookingStatus(clientName: string): Locator {
    return this.bookingRow(clientName).getByTestId('booking-status');
  }

  confirmInDay(clientName: string): Locator {
    return this.bookingRow(clientName).getByRole('button', { name: `${overviewTexts.confirm}: ${clientName}`, exact: true });
  }

  // The sentence of a day without bookings and blocks.
  emptyDayText(isoDay: string): Locator {
    return this.day(isoDay).getByText(overviewTexts.dayEmpty, { exact: true });
  }

  get blockRows(): Locator {
    return this.page.getByTestId('block-row');
  }

  blockRowsIn(isoDay: string): Locator {
    return this.day(isoDay).getByTestId('block-row');
  }

  // The text of every block row of a day, white space squashed.
  async blockTextsIn(isoDay: string): Promise<string[]> {
    return (await this.blockRowsIn(isoDay).allTextContents()).map(squashSpaces);
  }

  // The names of `names` in the booking rows of one day, in the order of the rows.
  async ownNamesInDay(isoDay: string, names: string[]): Promise<string[]> {
    const texts = (await this.day(isoDay).getByTestId('booking-row').allTextContents()).map(squashSpaces);
    return namesInOrder(texts, names);
  }

  // Text of the status label of a booking, its visibility and its colours.
  async statusFacts(clientName: string): Promise<{ text: string; visible: boolean; colours: StatusColours }> {
    const label = this.bookingStatus(clientName);
    await expect(label).toBeVisible();
    return { text: squashSpaces(await label.innerText()), visible: await label.isVisible(), colours: await coloursOf(label) };
  }
}
