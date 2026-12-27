// The owner's page of blocks (/sprava/blokace) for the batches US-13: the form "Zablokovat čas", its messages, the list of affected bookings
// with the button "Přesto zablokovat", the list of blocks with "Odstranit". Every click that sends a form returns the answer of the
// server to that very click (the waiting starts together with the click); the page keeps the message of the previous answer until a
// new one comes (useActionState), so what the page shows is read only after the answer (docs/decisions.md, 2026-12-12).
import type { Locator, Page } from '@playwright/test';
import { expect } from '../support/fixtures';
import { wholeDayLabel } from './owner-blocks-page';
import { isSubmission } from './booking-submission';
import { OwnerReply } from './us13-reply';

// How the lists write a day: "21. 12. 2026" inside "pondělí 21. 12. 2026 13:00", built from the day the test chose, not read from the page.
// Returned as the source of a regular expression; the separators between the parts may be spaces of any kind.
// No digit may stand before the day: "5. 2. 2027" is also the end of "15. 2. 2027".
export function dayPattern(isoDay: string): string {
  const [year, month, day] = isoDay.split('-').map(Number);
  return `(?<!\\d)${day}\\.\\s${month}\\.\\s${year}`;
}

// The line of the list of affected bookings: "<day and start>–<end>, <name>, <phone>" (affected-bookings.tsx).
export function affectedLine(isoDay: string, from: string, to: string, booking: { name: string; phone: string }): RegExp {
  return new RegExp(`^\\S+\\s${dayPattern(isoDay)}\\D+${from}–${to}, ${booking.name}, ${booking.phone}$`);
}

export class BlockForm {
  constructor(private readonly page: Page) {}

  async open(): Promise<void> {
    await this.page.goto('/sprava/blokace');
    await expect(this.saveButton).toBeVisible();
  }

  // Row 2: the form by its name (the heading "Zablokovat čas"), fields by their labels, buttons by their names.
  get form(): Locator {
    return this.page.getByRole('form', { name: 'Zablokovat čas', exact: true }).filter({ visible: true });
  }

  get dateField(): Locator {
    return this.form.getByLabel('Den', { exact: true });
  }

  get wholeDayCheckbox(): Locator {
    return this.form.getByRole('checkbox', { name: 'Celý den', exact: true });
  }

  get fromField(): Locator {
    return this.form.getByLabel('Od (po 5 minutách)', { exact: true });
  }

  get toField(): Locator {
    return this.form.getByLabel('Do (po 5 minutách)', { exact: true });
  }

  get saveButton(): Locator {
    return this.form.getByRole('button', { name: 'Zablokovat', exact: true });
  }

  get confirmButton(): Locator {
    return this.form.getByRole('button', { name: 'Přesto zablokovat', exact: true });
  }

  // "Uloženo." (a paragraph with the role status).
  get status(): Locator {
    return this.form.getByRole('status');
  }

  // The message of an error: the paragraph with the role alert (the list of affected bookings has the role alert too, so it is left out).
  get errorMessage(): Locator {
    return this.form.getByRole('alert').and(this.form.locator('p'));
  }

  // Anything with the role alert in the form: the message of an error and the list of affected bookings.
  get anyAlert(): Locator {
    return this.form.getByRole('alert');
  }

  // Row 1: the app's own test id of the list of affected bookings; its lines are list items.
  get affected(): Locator {
    return this.form.getByTestId('affected');
  }

  get affectedLines(): Locator {
    return this.affected.getByRole('listitem');
  }

  async fillBlock(isoDay: string, from: string, to: string): Promise<void> {
    await this.wholeDayCheckbox.setChecked(false);
    await this.dateField.fill(isoDay);
    await this.fromField.fill(from);
    await this.toField.fill(to);
  }

  async fillWholeDay(isoDay: string): Promise<void> {
    await this.dateField.fill(isoDay);
    await this.wholeDayCheckbox.setChecked(true);
  }

  // Clicks "Zablokovat" and returns the answer of the server to this click.
  async submit(): Promise<OwnerReply> {
    return this.send(this.saveButton);
  }

  // Clicks "Přesto zablokovat" and returns the answer of the server to this click.
  async confirm(): Promise<OwnerReply> {
    return this.send(this.confirmButton);
  }

  async submitBlock(isoDay: string, from: string, to: string): Promise<OwnerReply> {
    await this.fillBlock(isoDay, from, to);
    return this.submit();
  }

  async submitWholeDay(isoDay: string): Promise<OwnerReply> {
    await this.fillWholeDay(isoDay);
    return this.submit();
  }

  // The button is disabled while the action runs and enabled again when the answer is on the page, so the next fill never meets
  // fields that the page is about to replace with the values of the answer.
  private async send(button: Locator): Promise<OwnerReply> {
    const [response] = await Promise.all([this.page.waitForResponse((answered) => isSubmission(answered.request())), button.click()]);
    const reply = await OwnerReply.of(response);
    await expect(this.saveButton).toBeEnabled();
    return reply;
  }

  // --- what the browser itself says about the form (TC-13-04) ---

  async fromStepMismatch(): Promise<boolean> {
    return this.fromField.evaluate((field) => (field as HTMLInputElement).validity.stepMismatch);
  }

  async browserAcceptsForm(): Promise<boolean> {
    return this.form.evaluate((form) => (form as HTMLFormElement).checkValidity());
  }

  // The browser's own check would stop a refused value before it reaches the server, so the test switches it off in this page only
  // (the application is not changed).
  async switchOffBrowserChecks(): Promise<void> {
    await this.form.evaluate((form) => {
      (form as HTMLFormElement).noValidate = true;
    });
  }

  // --- the list "Naplánované blokace" ---

  // Row 1: the app's own test id; the visible ones only (a page left by a client-side navigation stays in the DOM, hidden).
  get rows(): Locator {
    return this.page.getByTestId('block-row').filter({ visible: true });
  }

  // Row 6: the row narrowed to the block of one day and times, as the list writes them: "<day> <from>–<to>".
  rowOfBlock(isoDay: string, from: string, to: string): Locator {
    return this.rows.filter({ hasText: new RegExp(`${dayPattern(isoDay)}\\D+${from}–${to}`) });
  }

  rowOfWholeDay(isoDay: string): Locator {
    return this.rows.filter({ hasText: wholeDayLabel(isoDay) });
  }

  // Clicks "Odstranit" in the row and returns the answer of the server to this click.
  async remove(row: Locator): Promise<OwnerReply> {
    const [response] = await Promise.all([this.page.waitForResponse((answered) => isSubmission(answered.request())), row.getByRole('button', { name: 'Odstranit' }).click()]);
    return OwnerReply.of(response);
  }
}
