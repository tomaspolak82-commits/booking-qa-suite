// The form "Upravit rezervaci" in the detail of a booking, as far as the batch US-18 changes the personal values of a booking (TC-18-06), and
// the list of terms of the detail that shows the saved values. The behaviour of the form is tested by US-12; here it only prepares changes.
// Labels are from app_src/src/texts/cs.ts (texts.admin.detail).
import type { Locator, Page } from '@playwright/test';
import { ActionAnswer } from './action-answer';
import { isSubmission } from './booking-submission';

export class AuditBookingEdit {
  constructor(private readonly page: Page) {}

  async open(bookingId: string): Promise<void> {
    await this.page.goto(`/sprava/rezervace/${bookingId}`);
    await this.editForm.waitFor();
  }

  // Row 2: the form is a landmark named by its heading.
  get editForm(): Locator {
    return this.page.getByRole('form', { name: 'Upravit rezervaci', exact: true }).filter({ visible: true });
  }

  // Writes the given values; what is left out stays as it is.
  async fill(values: { name?: string; phone?: string; address?: string; note?: string }): Promise<void> {
    if (values.name !== undefined) await this.editForm.getByLabel('Jméno', { exact: true }).fill(values.name);
    if (values.phone !== undefined) await this.editForm.getByLabel('Telefon', { exact: true }).fill(values.phone);
    if (values.address !== undefined) await this.editForm.getByLabel('Adresa', { exact: true }).fill(values.address);
    if (values.note !== undefined) await this.editForm.getByLabel('Poznámka', { exact: true }).fill(values.note);
  }

  // Clicks "Uložit změny" and returns the answer of this submission (the form is drawn again after a save, so its own message is gone
  // at once; the detail below is the sign that the page has the saved version).
  async save(): Promise<ActionAnswer> {
    const [response] = await Promise.all([
      this.page.waitForResponse((answered) => isSubmission(answered.request())),
      this.editForm.getByRole('button', { name: 'Uložit změny', exact: true }).click(),
    ]);
    return ActionAnswer.of(response);
  }

  // The value that follows a term of the detail ("Jméno", "Telefon", "Adresa", "Poznámka"): the dd right after the dt with this text.
  savedValue(term: string): Locator {
    return this.page.getByTestId('booking-detail').filter({ visible: true }).locator(`dt:text-is("${term}") + dd`);
  }
}
