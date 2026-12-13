// The owner's actions on the detail of one booking (/sprava/rezervace/<id>) for the batch TK-06: confirm (with the choice of the client),
// edit, cancel, delete in two steps and assign the client. Every action returns the answer of the server to this click (the waiting
// starts together with the click), so a test reads the result from its own answer. The behaviour of the page is tested by US-10, US-12.
// Locators by role and name (row 2 of the order); texts from app_src/src/texts/cs.ts (texts.admin).
import type { Locator, Page } from '@playwright/test';
import { expect } from '../support/fixtures';
import { ActionAnswer } from './action-answer';
import { isSubmission } from './booking-submission';

export type EditedValues = { name: string; phone: string; address: string; note: string };

export class Tk06BookingActions {
  constructor(private readonly page: Page) {}

  // A full load of the detail, so every action works with the version the page shows now.
  async open(bookingId: string): Promise<void> {
    await this.page.goto(`/sprava/rezervace/${bookingId}`);
    await expect(this.page.getByTestId('booking-detail').filter({ visible: true })).toBeVisible();
  }

  private form(name: string): Locator {
    return this.page.getByRole('form', { name, exact: true }).filter({ visible: true });
  }

  private async send(button: Locator): Promise<ActionAnswer> {
    const [response] = await Promise.all([this.page.waitForResponse((answered) => isSubmission(answered.request())), button.click()]);
    return ActionAnswer.of(response);
  }

  // --- the client of the card file (the field is named "Klient: <name of the booking>") ---

  async chooseClient(customerName: string, value: string): Promise<void> {
    await this.page.getByRole('combobox', { name: `Klient: ${customerName}`, exact: true }).selectOption({ value });
  }

  // "Potvrdit: <name>" with the client chosen before.
  async confirm(customerName: string): Promise<ActionAnswer> {
    return this.send(this.page.getByRole('button', { name: `Potvrdit: ${customerName}`, exact: true }));
  }

  // "Uložit klienta" of a confirmed booking.
  async saveClient(): Promise<ActionAnswer> {
    return this.send(this.form('Uložit klienta').getByRole('button', { name: 'Uložit klienta', exact: true }));
  }

  // --- edit ---

  async edit(values: EditedValues): Promise<ActionAnswer> {
    const form = this.form('Upravit rezervaci');
    await form.getByLabel('Jméno', { exact: true }).fill(values.name);
    await form.getByLabel('Telefon', { exact: true }).fill(values.phone);
    await form.getByLabel('Adresa', { exact: true }).fill(values.address);
    await form.getByLabel('Poznámka', { exact: true }).fill(values.note);
    return this.send(form.getByRole('button', { name: 'Uložit změny', exact: true }));
  }

  // --- cancel with the reason "Ruším já" ---

  async cancelByOwner(): Promise<ActionAnswer> {
    const form = this.form('Zrušit rezervaci');
    await form.getByRole('radio', { name: 'Ruším já', exact: true }).check();
    return this.send(form.getByRole('button', { name: 'Zrušit rezervaci', exact: true }));
  }

  // --- delete: the first click deletes nothing and offers "Smazat natrvalo" ---

  async askToDelete(): Promise<ActionAnswer> {
    return this.send(this.form('Smazat rezervaci').getByRole('button', { name: 'Smazat rezervaci', exact: true }));
  }

  get deleteForGoodButton(): Locator {
    return this.form('Smazat rezervaci').getByRole('button', { name: 'Smazat natrvalo', exact: true });
  }

  async deleteForGood(): Promise<ActionAnswer> {
    return this.send(this.deleteForGoodButton);
  }
}
