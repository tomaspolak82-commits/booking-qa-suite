// The owner's forms of the administration as the batch TK-02 (docs/test-cases/TK-02-opravneni-spravy.md) needs them: every method drives the
// real form of the owner in the browser (with her session cookie), sends it for real on a sample record and hands over the request of the
// server action as a Copy (support/tk02-http.ts), so a test can send copies of it with other fields and other cookies
// ("Požadavek mimo prohlížeč"). Nothing here asserts a result of the application: the sample record only serves to get the request.
// The only place with locators for this batch; the locators of existing page objects are used where they exist.
import type { Locator, Page } from '@playwright/test';
import { expect } from '../support/fixtures';
import { Copy } from '../support/tk02-http';
import { isSubmission } from './booking-submission';
import { OwnerBookingDetailPage } from './owner-booking-detail-page';
import { OwnerClientCardPage } from './owner-client-card-page';
import { OwnerOverviewPage } from './owner-overview-page';
import { OwnerServicesPage } from './owner-services-page';
import { OwnerSettingsPage } from './owner-settings-page';
import type { ServiceValues } from './service-area';
import { BlockForm } from './us13-block-form';
import { type ManualValues, Us12ManualForm } from './us12-manual-form';

// Reverse Windows-1252 -> UTF-8 double-encoding produced by Chromium CDP for `text/x-component` without a charset.
const CP1252_BYTES = new Map<number, number>([
  [0x20ac, 0x80], [0x201a, 0x82], [0x0192, 0x83], [0x201e, 0x84], [0x2026, 0x85], [0x2020, 0x86], [0x2021, 0x87],
  [0x02c6, 0x88], [0x2030, 0x89], [0x0160, 0x8a], [0x2039, 0x8b], [0x0152, 0x8c], [0x017d, 0x8e], [0x2018, 0x91],
  [0x2019, 0x92], [0x201c, 0x93], [0x201d, 0x94], [0x2022, 0x95], [0x2013, 0x96], [0x2014, 0x97], [0x02dc, 0x98],
  [0x2122, 0x99], [0x0161, 0x9a], [0x203a, 0x9b], [0x0153, 0x9c], [0x017e, 0x9e], [0x0178, 0x9f],
]);

function decodeCp1252Utf8(raw: string, contentType: string | undefined): string {
  if (!contentType?.includes('text/x-component') || /charset=/i.test(contentType)) return raw;
  const bytes: number[] = [];
  for (const ch of raw) {
    const code = ch.codePointAt(0) ?? 0x3f;
    if (code < 256) bytes.push(code);
    else {
      const mapped = CP1252_BYTES.get(code);
      if (mapped === undefined) throw new Error('BLOKOVÁNO: unexpected character outside CP1252 in response');
      bytes.push(mapped);
    }
  }
  const decoded = Buffer.from(bytes).toString('utf8');
  if (decoded.includes('\uFFFD')) throw new Error('BLOKOVÁNO: invalid UTF-8 sequence after CP1252 decoding');
  return decoded;
}

// The captured request and the text of the answer to it (the answer is read only where a test needs it).
export type Captured = { copy: Copy; answer: string };

// The request of the first sending of a form that asks first and the request of the second one ("Smazat natrvalo", "Zrušit vše").
export type TwoSteps = { first: Copy; second: Copy };

export class Tk02PermOwner {
  private readonly detailPage: OwnerBookingDetailPage;
  private readonly clientCard: OwnerClientCardPage;
  private readonly blocks: BlockForm;
  private readonly manual: Us12ManualForm;

  // `address` is the x-forwarded-for of the test (fixtures.ts, extraHTTPHeaders): copies come from the same address as the browser.
  constructor(
    private readonly page: Page,
    private readonly address: string,
  ) {
    this.detailPage = new OwnerBookingDetailPage(page);
    this.clientCard = new OwnerClientCardPage(page);
    this.blocks = new BlockForm(page);
    this.manual = new Us12ManualForm(page);
  }

  // --- the session ---

  // The administration is shown for the cookie the test put into the browser; when it is not, the browser did not use the cookie (BLOKOVÁNO).
  async requireLoggedIn(): Promise<void> {
    await this.page.goto('/sprava');
    await expect(this.page.getByRole('navigation', { name: 'Správa', exact: true }).filter({ visible: true }), 'BLOKOVÁNO: the browser did not use the session cookie of the test').toBeVisible();
  }

  get logoutButton(): Locator {
    return this.page.getByRole('button', { name: 'Odhlásit', exact: true }).filter({ visible: true });
  }

  get loginHeading(): Locator {
    return this.page.getByRole('heading', { name: 'Přihlášení', exact: true }).filter({ visible: true });
  }

  // Opens the overview (the only page with the button), clicks "Odhlásit" and waits for the form of the login.
  async signOut(): Promise<void> {
    await this.page.goto('/sprava');
    await expect(this.logoutButton).toBeVisible();
    await this.logoutButton.click();
    await expect(this.loginHeading).toBeVisible();
  }

  // --- the sending of a form ---

  // The click and the waiting for the request start together, so the request cannot be missed. The copy is made before the page moves on.
  // The answer is awaited too, so the sample record is settled before the test goes on (the page may move on after it).
  private async send(button: Locator): Promise<Copy> {
    const [request] = await Promise.all([this.page.waitForRequest(isSubmission), this.page.waitForResponse((answered) => isSubmission(answered.request())), button.click()]);
    return Copy.of(request, this.address);
  }

  // The same with the text of the answer of the server (its body is read before the page moves on).
  private async sendReadingAnswer(button: Locator): Promise<Captured> {
    const [request, response] = await Promise.all([this.page.waitForRequest(isSubmission), this.page.waitForResponse((answered) => isSubmission(answered.request())), button.click()]);
    const copy = await Copy.of(request, this.address);
    const raw = (await response.body()).toString('utf8');
    return { copy, answer: decodeCp1252Utf8(raw, response.headers()['content-type']) };
  }

  // A form that stays on the page after the answer: its button is usable again when the answer is on the page.
  private async sendAndSettle(button: Locator): Promise<Copy> {
    const copy = await this.send(button);
    await expect(button).toBeEnabled();
    return copy;
  }

  // --- the overview and the detail of a booking ---

  // "Potvrdit: <name>" in the bar of pending bookings (confirmAction).
  async confirmFromBar(customerName: string): Promise<Captured> {
    const overview = new OwnerOverviewPage(this.page);
    await overview.open();
    await expect(overview.confirmInBar(customerName)).toBeVisible();
    return this.sendReadingAnswer(overview.confirmInBar(customerName));
  }

  async confirmFromDetail(bookingId: string, customerName: string): Promise<Copy> {
    await this.detailPage.open(bookingId);
    await expect(this.detailPage.confirmButton(customerName)).toBeVisible();
    const copy = await this.send(this.detailPage.confirmButton(customerName));
    // The booking is confirmed now, so its form of the confirmation is gone from the page.
    await expect(this.detailPage.confirmButton(customerName)).toHaveCount(0);
    return copy;
  }

  private bookingForm(name: string): Locator {
    return this.page.getByRole('form', { name, exact: true }).filter({ visible: true });
  }

  // "Zrušit rezervaci" with the reason "Ruším já".
  async cancelBooking(bookingId: string): Promise<Copy> {
    await this.detailPage.open(bookingId);
    const form = this.bookingForm('Zrušit rezervaci');
    await form.getByRole('radio', { name: 'Ruším já', exact: true }).check();
    return this.send(form.getByRole('button', { name: 'Zrušit rezervaci', exact: true }));
  }

  // "Uložit změny" of the edit form with a new name.
  async updateBooking(bookingId: string, newName: string): Promise<Copy> {
    await this.detailPage.open(bookingId);
    const form = this.bookingForm('Upravit rezervaci');
    await form.getByLabel('Jméno', { exact: true }).fill(newName);
    return this.sendAndSettle(form.getByRole('button', { name: 'Uložit změny', exact: true }));
  }

  // "Smazat rezervaci" (asks) and then "Smazat natrvalo" (deletes the sample booking).
  async deleteBooking(bookingId: string): Promise<TwoSteps> {
    await this.detailPage.open(bookingId);
    const form = this.bookingForm('Smazat rezervaci');
    const first = await this.send(form.getByRole('button', { name: 'Smazat rezervaci', exact: true }));
    // The question replaces the button "Smazat rezervaci" with "Smazat natrvalo".
    await expect(form.getByRole('button', { name: 'Smazat natrvalo', exact: true })).toBeVisible();
    const second = await this.send(form.getByRole('button', { name: 'Smazat natrvalo', exact: true }));
    await expect(this.page).toHaveURL(/\/sprava$/);
    return { first, second };
  }

  // "Uložit klienta" of a confirmed booking.
  async assignClient(bookingId: string): Promise<Copy> {
    await this.detailPage.open(bookingId);
    await expect(this.detailPage.assignButton).toBeVisible();
    return this.sendAndSettle(this.detailPage.assignButton);
  }

  // --- the booking written by the owner ---

  // "Zapsat rezervaci" with a time the rules accept: the booking is saved and the page moves to its detail.
  async writeBooking(values: ManualValues): Promise<Copy> {
    await this.manual.open();
    await this.manual.fill(values);
    const copy = await this.send(this.manual.saveButton);
    await this.manual.waitForSavedBooking();
    return copy;
  }

  // The first sending of a time outside the grid only warns; "Přesto uložit" is the second sending and saves the booking.
  async writeBookingOutsideGrid(values: ManualValues): Promise<TwoSteps> {
    await this.manual.open();
    await this.manual.fill(values);
    const first = await this.send(this.manual.saveButton);
    await expect(this.manual.saveAnywayButton).toBeVisible();
    const second = await this.send(this.manual.saveAnywayButton);
    await this.manual.waitForSavedBooking();
    return { first, second };
  }

  // --- blocks ---

  async addBlock(isoDay: string, from: string, to: string): Promise<Copy> {
    await this.blocks.open();
    await this.blocks.fillBlock(isoDay, from, to);
    return this.sendAndSettle(this.blocks.saveButton);
  }

  async addWholeDayBlock(isoDay: string): Promise<Copy> {
    await this.blocks.open();
    await this.blocks.fillWholeDay(isoDay);
    return this.sendAndSettle(this.blocks.saveButton);
  }

  // "Odstranit" in the row of the block (a whole-day one when `to` is undefined).
  async removeBlock(isoDay: string, hours?: { from: string; to: string }): Promise<Copy> {
    await this.blocks.open();
    const row = hours === undefined ? this.blocks.rowOfWholeDay(isoDay) : this.blocks.rowOfBlock(isoDay, hours.from, hours.to);
    await expect(row).toBeVisible();
    return this.send(row.getByRole('button', { name: 'Odstranit' }));
  }

  // --- cancelling and deleting whole days ---

  private async range(formName: string, showButton: string, finalButton: string, isoDay: string): Promise<TwoSteps> {
    await this.page.goto('/sprava/zrusit-dny');
    const form = this.page.getByRole('form', { name: formName, exact: true }).filter({ visible: true });
    await form.getByLabel('První den', { exact: true }).fill(isoDay);
    const show = form.getByRole('button', { name: showButton, exact: true });
    const first = await this.sendAndSettle(show);
    const final = form.getByRole('button', { name: finalButton, exact: true });
    await expect(final).toBeVisible();
    // The final button is gone with the answer; the form is ready again when the first button is usable.
    const second = await this.send(final);
    await expect(show).toBeEnabled();
    return { first, second };
  }

  // "Ukázat rezervace" and "Zrušit vše" (cancels the bookings of the sample day).
  cancelRange(isoDay: string): Promise<TwoSteps> {
    return this.range('Zrušit rezervace ve dnech', 'Ukázat rezervace', 'Zrušit vše', isoDay);
  }

  // "Ukázat zrušené rezervace" and "Smazat natrvalo" (deletes the cancelled bookings of the sample day).
  deleteRange(isoDay: string): Promise<TwoSteps> {
    return this.range('Smazat zrušené rezervace natrvalo', 'Ukázat zrušené rezervace', 'Smazat natrvalo', isoDay);
  }

  // --- services ---

  async addService(values: Required<ServiceValues>): Promise<Copy> {
    const services = new OwnerServicesPage(this.page);
    await services.open();
    await services.newService.fill(values);
    return this.sendAndSettle(services.newService.addButton);
  }

  async editService(serviceName: string, values: ServiceValues): Promise<Copy> {
    const services = new OwnerServicesPage(this.page);
    await services.open();
    const area = services.serviceByName(serviceName);
    await area.fill(values);
    const copy = await this.send(area.saveButton);
    // When the name changes, the heading of the service card changes to values.name.
    await expect(services.serviceByName(values.name ?? serviceName).saveButton).toBeEnabled();
    return copy;
  }

  async deactivateService(serviceName: string): Promise<Copy> {
    const services = new OwnerServicesPage(this.page);
    await services.open();
    return this.send(services.serviceByName(serviceName).deactivateButton);
  }

  async activateService(serviceName: string): Promise<Copy> {
    const services = new OwnerServicesPage(this.page);
    await services.open();
    return this.send(services.serviceByName(serviceName).activateButton);
  }

  async deleteService(serviceName: string): Promise<Copy> {
    const services = new OwnerServicesPage(this.page);
    await services.open();
    return this.send(services.serviceByName(serviceName).deleteButton);
  }

  // --- settings: the sample sending keeps the stored values ---

  async saveSchedule(): Promise<Copy> {
    const settings = new OwnerSettingsPage(this.page);
    await settings.open();
    return this.sendAndSettle(settings.scheduleSaveButton);
  }

  async saveRules(): Promise<Copy> {
    const settings = new OwnerSettingsPage(this.page);
    await settings.open();
    return this.sendAndSettle(settings.rulesSaveButton);
  }

  async saveContact(): Promise<Copy> {
    const settings = new OwnerSettingsPage(this.page);
    await settings.open();
    return this.sendAndSettle(settings.contactSaveButton);
  }

  // --- the card file ---

  async updateClient(clientId: string, newName: string): Promise<Copy> {
    await this.clientCard.open(clientId);
    await this.clientCard.fillContacts({ name: newName });
    return this.sendAndSettle(this.clientCard.saveContactsButton);
  }

  async addNote(clientId: string, text: string): Promise<Copy> {
    await this.clientCard.open(clientId);
    await this.clientCard.newNoteTextField.fill(text);
    return this.sendAndSettle(this.clientCard.addNoteButton);
  }

  async updateNote(clientId: string, noteId: string, text: string): Promise<Copy> {
    await this.clientCard.open(clientId);
    await this.clientCard.noteTextField(noteId).fill(text);
    return this.sendAndSettle(this.clientCard.saveNoteButton(noteId));
  }

  async deleteNote(clientId: string, noteId: string): Promise<Copy> {
    await this.clientCard.open(clientId);
    return this.send(this.clientCard.deleteNoteButton(noteId));
  }

  // "Smazat klienta" (asks) and then "Smazat natrvalo" (deletes the sample card).
  async deleteClient(clientId: string): Promise<TwoSteps> {
    await this.clientCard.open(clientId);
    const first = await this.sendAndSettle(this.clientCard.deleteButton);
    await expect(this.clientCard.deleteForGoodButton).toBeVisible();
    const second = await this.send(this.clientCard.deleteForGoodButton);
    await expect(this.page).toHaveURL(/\/sprava\/klienti$/);
    return { first, second };
  }
}
