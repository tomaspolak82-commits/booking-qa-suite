// The texts a visitor reads on a page that are made by the application itself (batch TK-08, TC-08-69): headings, labels,
// buttons, links of the navigation, alerts and statuses, hints of fields and names of landmarks. Only what is visible now.
// Data rows are not read (audit, bookings, clients, services, the detail and the card): they hold names and texts of earlier
// tests, so the search would fail or pass by chance. Of a data row only the text of its buttons is read.
// Nothing here is a locator of a test; it reads the page as a whole, like pages/page-contents.ts.
import type { Page } from '@playwright/test';

export type ReadTexts = {
  headings: string[];
  labels: string[];
  buttons: string[];
  links: string[];
  alerts: string[];
  notices: string[];
  terms: string[];
  names: string[];
  hints: string[];
  landmarks: string[];
  // Table headers (th), options of selects, spans and small texts (pager, hints), summary/caption/figcaption,
  // cells and list items that are not data, and the title of the document.
  columns: string[];
  options: string[];
  inlines: string[];
  captions: string[];
  cells: string[];
  titles: string[];
};

export const allTexts = (read: ReadTexts): string[] => [
  ...read.headings,
  ...read.labels,
  ...read.buttons,
  ...read.links,
  ...read.alerts,
  ...read.notices,
  ...read.terms,
  ...read.names,
  ...read.hints,
  ...read.landmarks,
  ...read.columns,
  ...read.options,
  ...read.inlines,
  ...read.captions,
  ...read.cells,
  ...read.titles,
];

// One line of counts for the report of a test, so a zero count cannot pass for "nothing found".
export const countsOf = (read: ReadTexts): string =>
  `headings ${read.headings.length}, labels ${read.labels.length}, buttons ${read.buttons.length}, links ${read.links.length}, ` +
  `alerts ${read.alerts.length}, notices ${read.notices.length}, terms ${read.terms.length}, names ${read.names.length}, hints ${read.hints.length}, landmarks ${read.landmarks.length}, ` +
  `columns ${read.columns.length}, options ${read.options.length}, inlines ${read.inlines.length}, captions ${read.captions.length}, cells ${read.cells.length}, titles ${read.titles.length}`;

export class PageTexts {
  constructor(private readonly page: Page) {}

  async read(): Promise<ReadTexts> {
    return this.page.evaluate(() => {
      // Test ids of the application's own data rows and of the places that show data of the bookings and the clients.
      const dataSelector = [
        'audit-row',
        'booking-row',
        'pending-row',
        'block-row',
        'client-list',
        'client-history',
        'client-note',
        'client-heading',
        'service',
        'managed-service',
        'booking-client',
        'audit-client',
      ]
        .map((id) => `[data-testid="${id}"]`)
        // The detail of a booking: its terms (dt) are the application's own and are read, its values (dd) are data of the test.
        .concat('[data-testid="booking-detail"] dd')
        // The list of the affected bookings (time, name and phone of a client) in the warnings of the forms.
        .concat('[data-testid="affected"] li')
        .join(',');
      // Selects whose options are names of services or clients (data of the test): booking-section "sluzba", booking-fields
      // "serviceId", client-select "client". Of them only the placeholder option with an empty value is the application's own.
      const dataSelects = ['sluzba', 'serviceId', 'client'];
      const isVisible = (element: Element): boolean => {
        const checkable = element as Element & { checkVisibility?: () => boolean };
        if (typeof checkable.checkVisibility !== 'function') throw new Error('BLOKOVÁNO: the browser has no checkVisibility, hidden texts cannot be left out');
        return checkable.checkVisibility();
      };
      const textOf = (element: Element): string => (element.textContent ?? '').replace(/\s+/g, ' ').trim();
      const inData = (element: Element): boolean => element.closest(dataSelector) !== null;
      const visible = (selector: string, allowedInData = false): Element[] =>
        Array.from(document.querySelectorAll(selector)).filter((element) => isVisible(element) && (allowedInData || !inData(element)));
      const nonEmpty = (texts: string[]): string[] => texts.filter((text) => text !== '');

      const fields = visible('input, select, textarea');
      const describedBy = fields.flatMap((field) => (field.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((id) => id !== ''));
      const hintElements = describedBy.map((id) => document.getElementById(id)).filter((element): element is HTMLElement => element !== null && isVisible(element));

      return {
        headings: nonEmpty(visible('h1, h2, h3, h4, h5, h6').map(textOf)),
        labels: nonEmpty(visible('label, legend').map(textOf)),
        // Buttons also inside a data row: the text of the button is the application's own, not data.
        buttons: nonEmpty(
          visible('button, input[type="submit"], input[type="button"]', true).map((element) =>
            element instanceof HTMLInputElement ? element.value.trim() : textOf(element),
          ),
        ),
        // Every link outside the data (navigation, "Zpět na rezervaci", "Zpět na přehled" ...).
        links: nonEmpty(visible('a').map(textOf)),
        alerts: nonEmpty(visible('[role="alert"], [role="status"]').map(textOf)),
        // The paragraphs of the page (the text of "nenalezeno", the cancelled note, the intros) and of the confirmation after sending.
        // Also paragraphs outside <main>.
        notices: nonEmpty(visible('p').map(textOf)),
        // The terms of the pairs (dt): the confirmation and the detail of a booking. Their values (dd) are not read.
        terms: nonEmpty(visible('dt').map(textOf)),
        // Accessible names given by attributes: aria-label of links, buttons and fields, and the placeholder of fields.
        names: nonEmpty(
          visible('a, button, input, select, textarea').flatMap((element) => [
            (element.getAttribute('aria-label') ?? '').trim(),
            (element.getAttribute('placeholder') ?? '').trim(),
          ]),
        ),
        hints: nonEmpty(hintElements.map(textOf)),
        landmarks: nonEmpty(visible('nav[aria-label], section[aria-label], form[aria-label]').map((element) => (element.getAttribute('aria-label') ?? '').trim())),
        // Column headers of the tables (audit).
        columns: nonEmpty(visible('th').map(textOf)),
        // Options of selects. An option is read when its select is visible (an option of a closed select has no box of its own).
        options: nonEmpty(
          Array.from(document.querySelectorAll('option'))
            .filter((option) => {
              const select = option.closest('select');
              if (select === null || !isVisible(select) || inData(select)) return false;
              return !dataSelects.includes(select.name) || option.value === '';
            })
            .map(textOf),
        ),
        // Spans and small texts: the pager of the audit ("Strana 1"), hints, the status of a booking.
        inlines: nonEmpty(visible('span, small').map(textOf)),
        captions: nonEmpty(visible('summary, caption, figcaption').map(textOf)),
        // Table cells and list items that are not data rows (the navigation, the warnings of the forms).
        cells: nonEmpty(visible('td, li').map(textOf)),
        titles: nonEmpty([document.title.replace(/\s+/g, ' ').trim()]),
      };
    });
  }
}
