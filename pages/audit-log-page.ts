// The owner's audit log (/sprava/audit): the filter, the table of entries, the paging, the message about a wrong filter, and the links to
// the log from the detail of a booking, the card of a client and the navigation. The only place with these locators for the batches
// US-18 (plan, section 2). Texts are from data/us18.ts (app_src/src/texts/cs.ts, oddil audit).
// With Cache Components Next.js keeps pages the owner came from in the document, hidden, after a client-side navigation (see
// owner-login-page.ts), so every locator here means "the one that is visible".
// The cells of a row have no test id, role name or label of their own; the only anchor the application gives them is the attribute
// data-label with the name of the column (it is the label of the cell on a narrow screen), so a cell is found by it (row 5 of the order).
// Finding for the developer: data-testid="audit-cell-<column>" on the four cells would make these locators row 1.
import type { Locator, Page } from '@playwright/test';
import {
  ANY_CLIENT_TEXT,
  AUDIT_HEADING,
  FILTER_HEADING,
  HISTORY_OF_BOOKING_TEXT,
  HISTORY_OF_CLIENT_TEXT,
  INVALID_FILTER_TEXT,
  NEWER_TEXT,
  OLDER_TEXT,
  pageLabel,
  type Column,
} from '../data/us18';
import { expect } from '../support/fixtures';

export class AuditLogPage {
  constructor(private readonly page: Page) {}

  // --- getting there ---

  // The link "Audit" of the navigation "Správa" (row 2), as the owner opens the page from the menu.
  async openFromNav(): Promise<void> {
    await this.page.getByRole('navigation', { name: 'Správa', exact: true }).getByRole('link', { name: 'Audit', exact: true }).filter({ visible: true }).click();
    await expect(this.filterForm).toBeVisible();
  }

  // Opens the address as a new document; returns the HTTP status of the answer. `query` is the part from "?" (or empty).
  async open(query = ''): Promise<number> {
    const response = await this.page.goto(`/sprava/audit${query}`);
    if (!response) throw new Error(`the address /sprava/audit${query} gave no answer to the document request`);
    return response.status();
  }

  async reload(): Promise<void> {
    await this.page.reload();
  }

  // The link "Historie rezervace v auditu" of the detail of a booking, "Historie klienta v auditu" of the card of a client.
  async followBookingHistory(): Promise<void> {
    await this.page.getByRole('link', { name: HISTORY_OF_BOOKING_TEXT, exact: true }).filter({ visible: true }).click();
    await expect(this.filterForm).toBeVisible();
  }

  async followClientHistory(): Promise<void> {
    await this.page.getByRole('link', { name: HISTORY_OF_CLIENT_TEXT, exact: true }).filter({ visible: true }).click();
    await expect(this.filterForm).toBeVisible();
  }

  // "Všichni klienti" next to the chosen client of the filter.
  async followAnyClient(): Promise<void> {
    await this.page.getByRole('link', { name: ANY_CLIENT_TEXT, exact: true }).filter({ visible: true }).click();
    await expect(this.filterForm).toBeVisible();
  }

  // --- page and filter ---

  get heading(): Locator {
    return this.page.getByRole('heading', { name: AUDIT_HEADING, exact: true, level: 1 }).filter({ visible: true });
  }

  // Row 2: the form is a landmark named by its heading "Filtr" (aria-labelledby).
  get filterForm(): Locator {
    return this.page.getByRole('form', { name: FILTER_HEADING, exact: true }).filter({ visible: true });
  }

  get fromField(): Locator {
    return this.filterForm.getByLabel('Od dne', { exact: true });
  }

  get toField(): Locator {
    return this.filterForm.getByLabel('Do dne', { exact: true });
  }

  get actionSelect(): Locator {
    return this.filterForm.getByLabel('Typ záznamu', { exact: true });
  }

  get bookingIdField(): Locator {
    return this.filterForm.getByLabel('ID rezervace', { exact: true });
  }

  get showButton(): Locator {
    return this.filterForm.getByRole('button', { name: 'Zobrazit', exact: true });
  }

  // The texts of the options of the choice of the type, in the order of the page.
  async actionOptionTexts(): Promise<string[]> {
    return this.actionSelect.getByRole('option').allInnerTexts();
  }

  async filterByBookingId(entityId: string): Promise<void> {
    await this.bookingIdField.fill(entityId);
    await this.showButton.click();
  }

  async filterByAction(actionText: string, entityId: string): Promise<void> {
    await this.bookingIdField.fill(entityId);
    await this.actionSelect.selectOption({ label: actionText });
    await this.showButton.click();
  }

  // Chooses the type by its Czech text and clicks "Zobrazit" (no other filter).
  async filterByActionOnly(actionText: string): Promise<void> {
    await this.actionSelect.selectOption({ label: actionText });
    await this.showButton.click();
  }

  // Writes the days ("YYYY-MM-DD", an empty text empties the field) and clicks "Zobrazit".
  async filterByPeriod(period: { from: string; to: string }): Promise<void> {
    await this.fromField.fill(period.from);
    await this.toField.fill(period.to);
    await this.showButton.click();
  }

  // The message about a wrong filter: Next.js has a route announcer with the role alert of its own, so the text picks the message.
  get invalidFilterAlert(): Locator {
    return this.page.getByRole('alert').filter({ hasText: INVALID_FILTER_TEXT }).filter({ visible: true });
  }

  // --- the table ---

  // Row 1: the test id of a row of the log.
  get rows(): Locator {
    return this.page.getByTestId('audit-row').filter({ visible: true });
  }

  // Row 2: the table is in a region named "Auditní log"; it exists only when there is something to show.
  get tableRegion(): Locator {
    return this.page.getByRole('region', { name: AUDIT_HEADING, exact: true }).filter({ visible: true });
  }

  get columnHeaders(): Locator {
    return this.tableRegion.getByRole('columnheader');
  }

  rowWith(text: string | RegExp): Locator {
    return this.rows.filter({ hasText: text });
  }

  // The row whose "Co" holds the link to the detail of this booking (row 5: the address of the link is its functional attribute).
  rowOfBooking(bookingId: string): Locator {
    return this.rows.filter({ has: this.page.locator(`a[href="/sprava/rezervace/${bookingId}"]`) });
  }

  // The place (from 0) of the row of this booking among the rows of the page, -1 when the booking has no row on the page.
  async positionOfBooking(bookingId: string): Promise<number> {
    return this.rows.evaluateAll((rows, href) => rows.findIndex((row) => row.querySelector(`a[href="${href}"]`) !== null), `/sprava/rezervace/${bookingId}`);
  }

  // The place of the first row whose text holds all the given texts, -1 when none does.
  async positionOfRow(...texts: string[]): Promise<number> {
    const all = await this.rows.allInnerTexts();
    return all.findIndex((rowText) => texts.every((text) => rowText.includes(text)));
  }

  cell(row: Locator, column: Column): Locator {
    return row.locator(`td[data-label="${column}"]`);
  }

  // The cells "Co" and "Změna" of a row: what the entry says, without the time of the cell "Kdy" (it holds a name of a day too).
  contentCells(row: Locator): Locator {
    return row.locator('td[data-label="Co"], td[data-label="Změna"]');
  }

  // The cells of one column of all rows, in the order of the page.
  cells(column: Column): Locator {
    return this.rows.locator(`td[data-label="${column}"]`);
  }

  changeLines(row: Locator): Locator {
    return this.cell(row, 'Změna').getByRole('listitem');
  }

  // The line of the column Změna of a row that holds this text.
  changeLine(row: Locator, text: string | RegExp): Locator {
    return this.changeLines(row).filter({ hasText: text });
  }

  // The link in the cell "Co" of a row (the name of the client of the booking or of the card).
  nameLinkIn(row: Locator): Locator {
    return this.cell(row, 'Co').getByRole('link');
  }

  // Everything the page shows, for a check that a text is nowhere on it.
  get wholePage(): Locator {
    return this.page.locator('body');
  }

  // --- paging ---

  // Row 2: the paging is a navigation named "Strana N".
  get paging(): Locator {
    return this.page.getByRole('navigation', { name: /^Strana \d+$/ }).filter({ visible: true });
  }

  pageNumber(page: number): Locator {
    return this.paging.getByText(pageLabel(page), { exact: true });
  }

  get olderLink(): Locator {
    return this.paging.getByRole('link', { name: OLDER_TEXT, exact: true });
  }

  get newerLink(): Locator {
    return this.paging.getByRole('link', { name: NEWER_TEXT, exact: true });
  }

  async followOlder(): Promise<void> {
    await this.olderLink.click();
  }
}
