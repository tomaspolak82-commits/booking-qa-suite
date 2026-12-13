// The form "Zrušit rezervace ve dnech" on /sprava/zrusit-dny (the first of the two forms of the page): only what TC-07-80 needs, the error of a
// range whose last day is before the first. The only place with these locators (plan, section 2).
import type { Locator, Page } from '@playwright/test';
import { isSubmission } from './booking-submission';

export class Tk07CancelDays {
  constructor(private readonly page: Page) {}

  get form(): Locator {
    return this.page.getByRole('form', { name: 'Zrušit rezervace ve dnech', exact: true });
  }

  // Fills the first and the last day ("YYYY-MM-DD"), clicks "Ukázat rezervace" and returns when the server has answered this click.
  async send(firstDay: string, lastDay: string): Promise<void> {
    await this.form.getByLabel('První den', { exact: true }).fill(firstDay);
    await this.form.getByLabel('Poslední den', { exact: true }).fill(lastDay);
    await Promise.all([
      this.page.waitForResponse((answered) => isSubmission(answered.request())),
      this.form.getByRole('button', { name: 'Ukázat rezervace', exact: true }).click(),
    ]);
  }

  get error(): Locator {
    return this.form.getByRole('alert');
  }
}
