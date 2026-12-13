// The form "Zapsat rezervaci" (/sprava/rezervace/nova, spec M-4/AK1) as the batches US-12 use it: all fields including the note, the sending
// with the answer of the server, the warning with the list of the broken rules and "Přesto uložit". The form of OwnerManualBookingPage
// (US-17) fills no note and does not know the warning, so the batch has its own page object; the locators are the ones of owner-bookings.ts.
// The only place with locators for this form in the batch (plan, section 2). Texts are from app_src/src/texts/cs.ts.
import type { Locator, Page, Request } from '@playwright/test';
import { isSubmission, SubmissionTraffic } from './booking-submission';
import { OwnerBookings, type OwnerPlaceLabel } from './owner-bookings';
import { type Reply, replyOfResponse } from '../support/us12-copies';

export type ManualValues = {
  serviceName: string;
  place: OwnerPlaceLabel;
  isoDay: string;
  // Prague "HH:MM".
  time: string;
  name: string;
  phone: string;
  address?: string;
  note?: string;
};

export class Us12ManualForm {
  private readonly bookings: OwnerBookings;
  private readonly traffic: SubmissionTraffic;

  constructor(private readonly page: Page) {
    this.bookings = new OwnerBookings(page);
    this.traffic = new SubmissionTraffic(page);
  }

  async open(): Promise<void> {
    await this.bookings.openManualForm();
  }

  // Row 2: the form by its name, then the fields by their labels.
  get form(): Locator {
    return this.bookings.manualForm;
  }

  get serviceField(): Locator {
    return this.form.getByLabel('Služba', { exact: true });
  }

  get dayField(): Locator {
    return this.form.getByLabel('Den', { exact: true });
  }

  get timeField(): Locator {
    return this.form.getByLabel('Čas (po 5 minutách)', { exact: true });
  }

  get nameField(): Locator {
    return this.form.getByLabel('Jméno', { exact: true });
  }

  get phoneField(): Locator {
    return this.form.getByLabel('Telefon', { exact: true });
  }

  get addressField(): Locator {
    return this.form.getByLabel('Adresa', { exact: true });
  }

  get noteField(): Locator {
    return this.form.getByLabel('Poznámka', { exact: true });
  }

  placeOption(place: OwnerPlaceLabel): Locator {
    return this.form.getByRole('radio', { name: place, exact: true });
  }

  get saveButton(): Locator {
    return this.form.getByRole('button', { name: 'Zapsat rezervaci', exact: true });
  }

  get saveAnywayButton(): Locator {
    return this.form.getByRole('button', { name: 'Přesto uložit', exact: true });
  }

  // Row 1: the app's own test id of the warning with the list of the broken rules.
  get warning(): Locator {
    return this.form.getByTestId('violations');
  }

  get warningItems(): Locator {
    return this.warning.getByRole('listitem');
  }

  // The alert of the form with this text (the route announcer of Next.js has the role alert too, so the text picks the message).
  alertWith(text: string): Locator {
    return this.form.getByRole('alert').filter({ hasText: text });
  }

  // The widget of the check against robots must not be on the owner's form (R-18/AK4): its element and its text.
  get robotCheck(): Locator {
    return this.form.locator('altcha-widget');
  }

  get robotCheckText(): Locator {
    return this.form.getByText('Ověřujeme', { exact: false });
  }

  async fill(values: ManualValues): Promise<void> {
    await this.serviceField.selectOption({ label: values.serviceName });
    await this.placeOption(values.place).check();
    await this.dayField.fill(values.isoDay);
    await this.timeField.fill(values.time);
    await this.nameField.fill(values.name);
    await this.phoneField.fill(values.phone);
    if (values.address !== undefined) await this.addressField.fill(values.address);
    if (values.note !== undefined) await this.noteField.fill(values.note);
  }

  // Whether the browser refuses the time because it is not on the step of the field (the field has step 300 s).
  async timeStepMismatch(): Promise<boolean> {
    return this.timeField.evaluate((field) => (field as HTMLInputElement).validity.stepMismatch);
  }

  // Clicks "Zapsat rezervaci" and returns the answer of this very sending (the page keeps the message of the last sending until a new
  // answer comes, so a test reads the page only after this).
  async submit(): Promise<Reply> {
    return this.sendAndRead(() => this.saveButton.click());
  }

  async submitAnyway(): Promise<Reply> {
    return this.sendAndRead(() => this.saveAnywayButton.click());
  }

  // Clicks the button twice quickly; returns the answers of every sending the browser started (at least one, otherwise the test fails).
  async submitTwice(button: 'save' | 'saveAnyway'): Promise<{ replies: Reply[]; requests: Request[] }> {
    const started = this.watchStarted();
    await (button === 'save' ? this.saveButton : this.saveAnywayButton).dblclick();
    await this.waitForSavedBooking();
    return { replies: await this.answersOf(started), requests: started };
  }

  // Every sending the browser starts from now on (listener on the page); `answersOf` reads their answers.
  watchStarted(): Request[] {
    const started: Request[] = [];
    this.page.on('request', (request) => {
      if (isSubmission(request)) started.push(request);
    });
    return started;
  }

  async answersOf(started: Request[]): Promise<Reply[]> {
    const replies: Reply[] = [];
    for (const request of started) {
      const response = await request.response();
      if (response === null) throw new Error('a sending of the form has no answer');
      replies.push(await replyOfResponse(response));
    }
    return replies;
  }

  // Clicks "Zapsat rezervaci" in the browser and cancels the sending before it reaches the server: nothing is saved, the request is
  // returned and its copies are sent from outside the browser. Every later sending of this page is cancelled too.
  async captureWithoutSending(): Promise<Request> {
    const cancelled = await this.traffic.abortSubmissions();
    await this.saveButton.click();
    return cancelled.request;
  }

  // Clicks "Zapsat rezervaci" and returns at once (a test that watches the sendings itself).
  async clickSave(): Promise<void> {
    await this.saveButton.click();
  }

  // Waits until the saved booking is open in its detail and returns its ID (from the address).
  async waitForSavedBooking(): Promise<string> {
    return this.bookings.waitForSavedBooking();
  }

  private async sendAndRead(click: () => Promise<void>): Promise<Reply> {
    const answered = this.page.waitForResponse((response) => isSubmission(response.request()));
    await click();
    return replyOfResponse(await answered);
  }
}

// The detail of a booking (/sprava/rezervace/<id>): the rows the batch compares with what was written.
export class Us12Detail {
  constructor(private readonly page: Page) {}

  // Row 1: the app's own test ids.
  get detail(): Locator {
    return this.page.getByTestId('booking-detail').filter({ visible: true });
  }

  get status(): Locator {
    return this.detail.getByTestId('booking-status');
  }

  // The label of a row of the detail (an element of the role term); a row that is not shown has none.
  rowLabel(label: string): Locator {
    return this.detail.getByRole('term').filter({ hasText: label });
  }
}
