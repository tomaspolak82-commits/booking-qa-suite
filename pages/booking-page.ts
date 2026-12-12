// Client's booking section on the home page ("/"): the booking form and its checks. The offer, the confirmation and the
// network side of sending are in booking-offer.ts, booking-confirmation.ts and booking-submission.ts; this class hands
// their members on, so a test needs only this one page object.
// The only place with locators for the form (plan, section 2). Texts are from app_src/src/texts/cs.ts.
import type { Locator, Page, Request } from '@playwright/test';
import type { SavedSummary } from '../support/replay';
import { BookingConfirmation, type ConfirmationTerm } from './booking-confirmation';
import { BookingOffer, type PlaceLabel } from './booking-offer';
import { SubmissionTraffic, SubmittedForm, type SubmissionWatch } from './booking-submission';

// Re-exported, so tests keep importing these from this file.
export { SubmittedForm };
export type { PlaceLabel, SubmissionWatch };

// Texts of the submit button (texts.booking.submit and .sending in app_src/src/texts/cs.ts).
const SUBMIT_LABEL = 'Odeslat rezervaci';
const SENDING_LABEL = 'Odesílám…';

export class BookingPage {
  private readonly offer: BookingOffer;
  private readonly confirmationPart: BookingConfirmation;
  private readonly traffic: SubmissionTraffic;

  constructor(private readonly page: Page) {
    this.offer = new BookingOffer(page);
    this.confirmationPart = new BookingConfirmation(page);
    this.traffic = new SubmissionTraffic(page);
  }

  async open(): Promise<void> {
    await this.page.goto('/');
  }

  // The heading of the booking section. It appears when the section has streamed in; until then the page shows "Načítám…".
  get sectionHeading(): Locator {
    return this.page.getByRole('heading', { name: 'Objednat masáž', exact: true });
  }

  // --- choosing place, service and day (booking-offer.ts) ---

  async chooseOffer(place: PlaceLabel, serviceName: string, isoDay: string): Promise<void> {
    await this.offer.chooseOffer(place, serviceName, isoDay);
  }

  // Like chooseOffer, and returns only when the answer page has replaced the open one (booking-offer.ts, showOffer).
  async showOffer(place: PlaceLabel, serviceName: string, isoDay: string): Promise<void> {
    await this.offer.showOffer(place, serviceName, isoDay);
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

  // Chooses the last offered time and returns it ("16:00"). "Last offered" is the scenario's own wording (TC-05-44).
  async chooseLastTime(): Promise<string> {
    const last = this.timeOptions.last();
    await last.check();
    return last.inputValue();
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

  // Counts what a click on "Odeslat rezervaci" leads to (booking-submission.ts).
  async watchSubmissions(): Promise<SubmissionWatch> {
    return this.traffic.watchSubmissions();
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

  // Holds the answer to the widget's request for a challenge until the returned function is called (booking-submission.ts).
  async holdAltchaChallenge(): Promise<() => void> {
    return this.traffic.holdAltchaChallenge();
  }

  // Two clicks in a row on "Odeslat rezervaci" (a double click).
  async doubleClickSubmit(): Promise<void> {
    await this.submitButton.dblclick();
  }

  // Counts the requests of the server action and how many of them have no answer yet (booking-submission.ts).
  watchSubmissionAnswers(): { sent: () => number; unanswered: () => number } {
    return this.traffic.watchSubmissionAnswers();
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
    const sent = this.traffic.waitForSubmissionRequest();
    await this.submitButton.click();
    const request = await sent;
    return new SubmittedForm(request.postData() ?? '');
  }

  // Clicks "Odeslat rezervaci" and returns the request of the submission itself (not only its body), so a test can read its
  // answer and send a copy of it (support/replay.ts). The request is awaited before the click, so it cannot be missed.
  async submitCapturingRequest(): Promise<Request> {
    const sent = this.traffic.waitForSubmissionRequest();
    await this.submitButton.click();
    return sent;
  }

  // Cancels every submission of the form before it reaches the server (booking-submission.ts).
  async abortSubmissions(): Promise<{ request: Promise<Request> }> {
    return this.traffic.abortSubmissions();
  }

  // The four values the confirmation shows, as text (booking-confirmation.ts).
  async confirmationSummary(): Promise<SavedSummary> {
    return this.confirmationPart.summary();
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
    const answered = this.traffic.waitForSubmissionResponse();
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

  // --- the confirmation after sending (booking-confirmation.ts) ---

  get confirmation(): Locator {
    return this.confirmationPart.root;
  }

  get confirmationHeading(): Locator {
    return this.confirmationPart.heading;
  }

  get pendingSentence(): Locator {
    return this.confirmationPart.pendingSentence;
  }

  confirmationValue(term: ConfirmationTerm): Locator {
    return this.confirmationPart.value(term);
  }

  get cancelContactLink(): Locator {
    return this.confirmationPart.cancelContactLink;
  }
}
