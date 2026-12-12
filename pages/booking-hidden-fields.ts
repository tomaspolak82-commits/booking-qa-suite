// The hidden fields of the booking form on the home page ("/"): what the page itself sends (serviceId, location, date) and what a
// test adds or rewrites in its own browser page to send something the form would not (batch US-01: TC-01-02, TC-01-08, TC-01-11).
// Only the page in the browser of the test changes; the application is not touched. The only place with these locators (plan, section 2).
import type { Locator, Page } from '@playwright/test';

export class BookingHiddenFields {
  constructor(private readonly page: Page) {}

  private get form(): Locator {
    return this.page.getByRole('form', { name: 'Objednat masáž', exact: true });
  }

  // A hidden field of the form by its name (row 3 of the locator order: a native name attribute).
  field(name: string): Locator {
    return this.form.locator(`input[name="${name}"]`);
  }

  // Makes the form send a new value in a hidden field it has. A form without exactly that field is BLOKOVÁNO: the test would
  // prove nothing about a send it did not change.
  // The value is set on the data of the send (the `formdata` event of the form, which the browser fires each time it builds the data),
  // not on the input: the page draws its hidden fields from its own state and writes it back into the input whenever it redraws
  // (e.g. when the check against robots changes state after the click), so a value written into the input is lost before the send.
  async overwrite(name: string, value: string): Promise<void> {
    await this.form.evaluate(
      (form, change) => {
        const input = (form as HTMLFormElement).elements.namedItem(change.name);
        if (!(input instanceof HTMLInputElement)) throw new Error(`BLOKOVÁNO: the booking form has no single field named ${change.name}`);
        form.addEventListener('formdata', (event) => {
          (event as FormDataEvent).formData.set(change.name, change.value);
        });
      },
      { name, value },
    );
  }

  // Adds a hidden field the form does not have, so it travels with the other fields.
  async add(name: string, value: string): Promise<void> {
    await this.form.evaluate(
      (form, extra) => {
        const input = form.ownerDocument.createElement('input');
        input.type = 'hidden';
        input.name = extra.name;
        input.value = extra.value;
        form.appendChild(input);
      },
      { name, value },
    );
  }
}
