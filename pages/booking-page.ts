// Client's booking section on the home page ("/"): choosing place, service and day, the booking form and the confirmation.
// The only place with locators for these parts (plan, section 2). Texts are from app_src/src/texts/cs.ts.
import type { Locator, Page, Request } from '@playwright/test';
import type { SavedSummary } from '../support/replay';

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

// Texts of the submit button (texts.booking.submit and .sending in app_src/src/texts/cs.ts).
const SUBMIT_LABEL = 'Odeslat rezervaci';
const SENDING_LABEL = 'Odesílám…';

const isSubmission =(request: Request): boolean => request.method() === 'POST' && 'next-action' in request.headers();

export type SubmissionWatch = { requests: () => number; submitEvents: () => Promise<number> };

export class BookingPage {
  constructor(private readonly page: Page) {}

  async open(): Promise<void> {
    await this.page.goto('/');
  }

  // The heading of the booking section. It appears when the section has streamed in; until then the page shows "Načítám…".
  get sectionHeading(): Locator {
    return this.page.getByRole('heading', { name: 'Objednat masáž', exact: true });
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

  async fillPhone(phone: string): Promise<void> {
    await this.phoneField.fill(phone);
  }

  async fillAddress(address: string): Promise<void> {
    await this.addressField.fill(address);
  }

  async fillNote(note: string): Promise<void> {
    await this.noteField.fill(note);
  }

  // The time option that is checked now (after an error the form shows the time the client had sent, F-4/AK2).
  get selectedTimeOption(): Locator {
    return this.bookingForm.getByRole('group', { name: 'Čas' }).getByRole('radio', { checked: true });
  }

  // The browser's own checks of the form (required, minlength, maxlength) would stop a refused value before it reaches
  // the server, so a test that sends such a value switches them off in this page only (batch US-05-formular-a-kontroly,
  // "Zásah do formuláře"). The app is not changed. Used by the test cases of the length and emptiness checks.
  async switchOffBrowserChecks(): Promise<void> {
    await this.bookingForm.evaluate((element) => {
      const form = element as HTMLFormElement;
      form.noValidate = true;
      for (const field of form.querySelectorAll('[minlength], [maxlength]')) {
        field.removeAttribute('minlength');
        field.removeAttribute('maxlength');
      }
    });
  }

  // True while the form is still as switchOffBrowserChecks() left it: no browser validation and no length limit on any
  // field. A test checks it after a refusal, so a refused value was stopped by the server and not by the browser.
  async browserChecksAreOff(): Promise<boolean> {
    return this.bookingForm.evaluate((element) => {
      const form = element as HTMLFormElement;
      return form.noValidate && form.querySelectorAll('[minlength], [maxlength]').length === 0;
    });
  }

  // What the browser itself says about a field of the form (a form that was not touched): is a value missing, and does
  // the field match :invalid (the browser would stop the submission and show it to the client).
  async browserValidity(field: Locator): Promise<{ valueMissing: boolean; invalid: boolean }> {
    return field.evaluate((element) => {
      const input = element as HTMLInputElement;
      return { valueMissing: input.validity.valueMissing, invalid: input.matches(':invalid') };
    });
  }

  // Counts what a click on "Odeslat rezervaci" leads to: requests of the server action (what reaches the server) and
  // submit events of the form (the browser fires one only when its own validation lets the form go). Count after the
  // click: the browser decides about validation during the click, so a zero is final and not "not yet".
  async watchSubmissions(): Promise<SubmissionWatch> {
    let requests = 0;
    this.page.on('request', (request: Request) => {
      if (isSubmission(request)) requests += 1;
    });
    // The listener sits on the document (a submit event bubbles up to it), not on the form: a saved booking replaces the
    // form with the confirmation, and the count must still be readable then.
    await this.page.evaluate(() => {
      const root = document.documentElement;
      root.dataset.qaSubmitEvents = '0';
      document.addEventListener('submit', () => {
        root.dataset.qaSubmitEvents = String(Number(root.dataset.qaSubmitEvents) + 1);
      });
    });
    return {
      requests: () => requests,
      submitEvents: () => this.page.evaluate(() => Number(document.documentElement.dataset.qaSubmitEvents)),
    };
  }

  // --- the check against robots (ALTCHA, invisible widget) ---

  // A checkbox or any other thing the client could tick: the widget is invisible (display="invisible"), so none is visible.
  get visibleCheckboxes(): Locator {
    return this.bookingForm.getByRole('checkbox');
  }

  // The status line of the form while the check runs (texts.booking.verifying: "Ověřujeme, že formulář neposílá robot…").
  // Free text in a paragraph without role or test id, so it is found by the beginning of its text (row 4).
  verifyingText(start: string): Locator {
    return this.bookingForm.getByText(new RegExp(`^${start}`));
  }

  // Holds the answer to the widget's request for a challenge (GET /api/altcha) until the returned function is called, so
  // the check stays "verifying" as long as the test needs (the widget enters that state before it asks for the challenge).
  // After the release (and for every later request) the request goes to the server unchanged.
  async holdAltchaChallenge(): Promise<() => void> {
    let release: () => void = () => undefined;
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    await this.page.route(/\/api\/altcha(\?|$)/, async (route) => {
      await released;
      await route.continue();
    });
    return release;
  }

  // Two clicks in a row on "Odeslat rezervaci" (a double click).
  async doubleClickSubmit(): Promise<void> {
    await this.submitButton.dblclick();
  }

  // Counts the requests of the server action and how many of them have no answer yet. Both are read at the moment of
  // the call, so a test reads them after the page has shown the result.
  watchSubmissionAnswers(): { sent: () => number; unanswered: () => number } {
    let sent = 0;
    let answered = 0;
    this.page.on('request', (request: Request) => {
      if (isSubmission(request)) sent += 1;
    });
    const answer = (request: Request): void => {
      if (isSubmission(request)) answered += 1;
    };
    this.page.on('requestfinished', answer);
    this.page.on('requestfailed', answer);
    return { sent: () => sent, unanswered: () => sent - answered };
  }

  // Only clicks "Odeslat rezervaci": for a form the browser is expected to stop, so no request is awaited.
  async clickSubmit(): Promise<void> {
    await this.submitButton.click();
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
    const sent = this.page.waitForRequest(isSubmission);
    await this.submitButton.click();
    const request = await sent;
    return new SubmittedForm(request.postData() ?? '');
  }

  // Clicks "Odeslat rezervaci" and returns the request of the submission itself (not only its body), so a test can read its
  // answer and send a copy of it (support/replay.ts). The request is awaited before the click, so it cannot be missed.
  async submitCapturingRequest(): Promise<Request> {
    const sent = this.page.waitForRequest(isSubmission);
    await this.submitButton.click();
    return sent;
  }

  // Cancels every submission of the form before it reaches the server and hands over the request of the first one. The
  // widget's solution in it stays unspent and nothing is saved. Other requests of the page go on unchanged.
  async abortSubmissions(): Promise<{ request: Promise<Request> }> {
    let seen: (request: Request) => void = () => undefined;
    const request = new Promise<Request>((resolve) => {
      seen = resolve;
    });
    await this.page.route('**/*', async (route) => {
      if (!isSubmission(route.request())) {
        await route.fallback();
        return;
      }
      seen(route.request());
      await route.abort();
    });
    return { request };
  }

  // The four values the confirmation shows, as text (what the answer of the server must carry too).
  async confirmationSummary(): Promise<SavedSummary> {
    const read = async (term: 'Služba' | 'Termín' | 'Jméno' | 'Telefon'): Promise<string> => {
      const text = await this.confirmationValue(term).textContent();
      if (text === null) throw new Error(`the confirmation has no value for "${term}"`);
      return text;
    };
    return { service: await read('Služba'), when: await read('Termín'), name: await read('Jméno'), phone: await read('Telefon') };
  }

  // Clicks "Odeslat rezervaci", waits for the server's answer to this submission and for the page to show it: either the
  // form is ready again (an error shown, form refilled) or the confirmation took its place. It asserts nothing, so the
  // test's own checks after it decide; this is for submissions that are expected to be refused or to be repeated on
  // the same page, where the error of the previous try is still on the screen until the new answer replaces it.
  // The answer is tied to this submission by the button: it shows "Odesílám…" while the submission runs and "Odeslat
  // rezervaci" again only when the answer is on the page (booking-form.tsx: `pending ? sending : submit`). The page watches
  // for that change from before the click (it cannot be missed however fast the answer is), and the form is marked once
  // the button has been through the sending state and back. The old error is therefore never read as the new one.
  async submitAndWaitForReply(): Promise<SubmittedForm> {
    await this.watchSendingAndBack();
    const answered = this.page.waitForResponse((response) => isSubmission(response.request()));
    const sent = await this.submit();
    await answered;
    await this.confirmation.or(this.bookingForm.and(this.page.locator('[data-qa-reply="answered"]'))).waitFor();
    return sent;
  }

  // Marks the form data-qa-reply="waiting" and, from now on, "answered" once its submit button has shown the sending text
  // and then the normal text again. A page marker is the only way to see a state that may last a few milliseconds.
  private async watchSendingAndBack(): Promise<void> {
    await this.bookingForm.evaluate(
      (element, labels) => {
        const form = element as HTMLFormElement;
        form.dataset.qaReply = 'waiting';
        let sawSending = false;
        const observer = new MutationObserver(() => {
          const label = form.querySelector('button[type="submit"]')?.textContent?.trim();
          if (label === labels.sending) sawSending = true;
          else if (label === labels.submit && sawSending) {
            form.dataset.qaReply = 'answered';
            observer.disconnect();
          }
        });
        observer.observe(form, { childList: true, characterData: true, subtree: true });
      },
      { sending: SENDING_LABEL, submit: SUBMIT_LABEL },
    );
  }

  // The error of a refused submission: the only element with the role alert inside the form (the form is replaced by
  // the confirmation when the booking is saved). Scoped to the form because Next.js has its own route announcer.
  get errorAlert(): Locator {
    return this.bookingForm.getByRole('alert');
  }

  // An error shown anywhere on the page, for checks made after the form has been replaced by the confirmation (then
  // `errorAlert` is always empty, because the form it is scoped to is gone). Next.js has its own route announcer with the
  // role alert (id __next-route-announcer__, in a shadow root that Playwright pierces), so exactly that element is left
  // out; any other element with the role alert counts as an error of the application.
  get pageErrorAlert(): Locator {
    return this.page.getByRole('alert').and(this.page.locator(':not(#__next-route-announcer__)'));
  }

  // The owner's phone in the error: a link inside the alert (the error ends with "… zavolejte nám: <telefon>").
  get errorContactLink(): Locator {
    return this.errorAlert.getByRole('link');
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
