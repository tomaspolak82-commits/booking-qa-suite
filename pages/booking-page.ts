// Client's booking section on the home page ("/"): choosing place, service and day, the booking form and the confirmation.
// The only place with locators for these parts (plan, section 2). Texts are from app_src/src/texts/cs.ts.
import type { Locator, Page, Request } from '@playwright/test';

export type PlaceLabel = 'U nás' | 'U vás doma (přijedeme za vámi)';

// The submitted server action request. React names the multipart fields "_1_<name>" (and "1_<name>" in some versions);
// fieldValue("address") finds a field of the form by its own name, or undefined when the request does not carry it.
export class SubmittedForm {
  constructor(private readonly postData: string) {}

  fieldValue(name: string): string | undefined {
    const fields = this.postData.matchAll(/Content-Disposition: form-data; name="([^"]*)"\r?\n\r?\n([\s\S]*?)\r?\n--/g);
    for (const [, fieldName, value] of fields) {
      if (fieldName.replace(/^_?\d+_/, '') === name) return value;
    }
    return undefined;
  }
}

export class BookingPage {
  constructor(private readonly page: Page) {}

  async open(): Promise<void> {
    await this.page.goto('/');
  }

  // --- choosing place, service and day (GET form, no label of its own, so reached through its fields) ---

  async chooseOffer(place: PlaceLabel, serviceName: string, isoDay: string): Promise<void> {
    // Radio with the place name: role + name (row 2). The name "U nás" is unique among radios of the page (times are "09:00").
    await this.page.getByRole('radio', { name: place, exact: true }).check();
    await this.page.getByRole('combobox', { name: 'Služba', exact: true }).selectOption({ label: serviceName });
    await this.page.getByRole('combobox', { name: 'Den', exact: true }).selectOption({ value: isoDay });
    await this.page.getByRole('button', { name: 'Zobrazit volné časy' }).click();
  }

  // --- the booking form (<form aria-label="Objednat masáž">, appears after the place is chosen) ---

  get bookingForm(): Locator {
    return this.page.getByRole('form', { name: 'Objednat masáž' });
  }

  // The group of times: the fieldset with the legend "Čas".
  get timeOptions(): Locator {
    return this.bookingForm.getByRole('group', { name: 'Čas' }).getByRole('radio');
  }

  get nameField(): Locator {
    return this.bookingForm.getByLabel('Jméno a příjmení');
  }

  get phoneField(): Locator {
    return this.bookingForm.getByLabel('Telefon', { exact: true });
  }

  get noteField(): Locator {
    return this.bookingForm.getByLabel('Poznámka (nepovinná)');
  }

  get addressField(): Locator {
    return this.bookingForm.getByLabel('Adresa, kam máme přijet');
  }

  get submitButton(): Locator {
    return this.bookingForm.getByRole('button', { name: 'Odeslat rezervaci' });
  }

  // Chooses the first offered time and returns it ("09:00"), so the test can compare it with the confirmation and the database.
  // "First offered" is the scenario's own wording (test cases TC-05-01, 05, 06 ...), so the position is meant here.
  async chooseFirstTime(): Promise<string> {
    const first = this.timeOptions.first();
    await first.check();
    return first.inputValue();
  }

  async fillClient(name: string, phone: string): Promise<void> {
    await this.nameField.fill(name);
    await this.phoneField.fill(phone);
  }

  // Adds the field "address" that the form itself does not have at "U nás", so it travels with the other fields
  // (test cases TC-05-03, TC-05-04). It is a hidden input inside the form, like the form's own hidden fields.
  async addHiddenAddress(value: string): Promise<void> {
    await this.bookingForm.evaluate((form, address) => {
      const input = form.ownerDocument.createElement('input');
      input.type = 'hidden';
      input.name = 'address';
      input.value = address;
      form.appendChild(input);
    }, value);
  }

  // Clicks "Odeslat rezervaci" and returns the request of the submission (the server action POST of the form).
  // The request is awaited before the click, so it cannot be missed. ALTCHA solves itself after the click.
  async submit(): Promise<SubmittedForm> {
    const sent = this.page.waitForRequest((request: Request) => request.method() === 'POST' && 'next-action' in request.headers());
    await this.submitButton.click();
    const request = await sent;
    return new SubmittedForm(request.postData() ?? '');
  }

  // --- the confirmation after sending (data-testid="confirmation") ---

  get confirmation(): Locator {
    return this.page.getByTestId('confirmation');
  }

  get confirmationHeading(): Locator {
    return this.confirmation.getByRole('heading', { name: 'Děkujeme, rezervaci jsme přijali' });
  }

  get pendingSentence(): Locator {
    return this.confirmation.getByText('Rezervace čeká na potvrzení, ozveme se vám telefonicky.', { exact: true });
  }

  // The value (dd) of a pair in the confirmation by its term (dt): "Služba", "Termín", "Jméno", "Telefon".
  // The pairs have no test id and no accessible link between term and value, so the adjacent-sibling CSS is used (row 5).
  confirmationValue(term: 'Služba' | 'Termín' | 'Jméno' | 'Telefon'): Locator {
    return this.confirmation.locator(`dt:text-is("${term}") + dd`);
  }

  // The phone link in the sentence about cancelling or changing the term: the link of the paragraph with that text.
  get cancelContactLink(): Locator {
    return this.confirmation
      .getByRole('paragraph')
      .filter({ hasText: 'Zrušení nebo změna termínu na telefonu' })
      .getByRole('link');
  }
}
