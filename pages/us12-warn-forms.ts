// The forms of the batch US-12 "upozornění a potvrzení pravidel": the form "Zapsat rezervaci" with the changes of one value between the
// warning and the confirmation, and the form "Upravit rezervaci" of the detail with the same warning and "Přesto uložit"
// (docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md, "Pro automatizaci"). The only place with the locators of these two forms in the
// batch (plan, section 2): the write form comes from pages/us12-manual-form.ts, the edit form is new here. Texts are from app_src/src/texts/cs.ts.
import type { Locator, Page, Request, Route } from '@playwright/test';
import { isSubmission } from './booking-submission';
import { OwnerBookings } from './owner-bookings';
import { Us12ManualForm } from './us12-manual-form';
import { type Reply, replyOfResponse } from '../support/us12-copies';

// Stops every sending of the page before it reaches the server, hands over the request of the first one and lets the page send again.
// The click is made by `click`. The cancelled sending leaves the form half way, so a test loads the page again afterwards.
async function cancelOneSending(page: Page, click: () => Promise<void>): Promise<Request> {
  let seen: (request: Request) => void = () => undefined;
  const first = new Promise<Request>((resolve) => {
    seen = resolve;
  });
  const handler = async (route: Route): Promise<void> => {
    if (!isSubmission(route.request())) {
      await route.fallback();
      return;
    }
    seen(route.request());
    await route.abort();
  };
  await page.route('**/*', handler);
  await click();
  const request = await first;
  await page.unroute('**/*', handler);
  return request;
}

// Every sending of the page from now on (listener on the page); the test reads the last one it made.
function watchSendings(page: Page): Request[] {
  const started: Request[] = [];
  page.on('request', (request) => {
    if (isSubmission(request)) started.push(request);
  });
  return started;
}

export class WarnManualForm extends Us12ManualForm {
  constructor(private readonly ownPage: Page) {
    super(ownPage);
  }

  // The listener of the base class has the same job; this name says that the test reads the last sending (the confirmation field).
  watchSendings(): Request[] {
    return watchSendings(this.ownPage);
  }

  async changeDay(isoDay: string): Promise<void> {
    await this.dayField.fill(isoDay);
  }

  async changeTime(time: string): Promise<void> {
    await this.timeField.fill(time);
  }

  async changeName(name: string): Promise<void> {
    await this.nameField.fill(name);
  }

  async changePhone(phone: string): Promise<void> {
    await this.phoneField.fill(phone);
  }

  async changeAddress(address: string): Promise<void> {
    await this.addressField.fill(address);
  }

  async changeNote(note: string): Promise<void> {
    await this.noteField.fill(note);
  }

  async changeService(serviceName: string): Promise<void> {
    await this.serviceField.selectOption({ label: serviceName });
  }

  // Clicks "Přesto uložit" and cancels the sending: nothing reaches the server, the request is returned for a copy with another value.
  async cancelSaveAnyway(): Promise<Request> {
    return cancelOneSending(this.ownPage, () => this.saveAnywayButton.click());
  }
}

// The form "Upravit rezervaci" on the detail of a booking (/sprava/rezervace/<id>, spec M-3/AK3).
export class WarnEditForm {
  private readonly bookings: OwnerBookings;

  constructor(private readonly page: Page) {
    this.bookings = new OwnerBookings(page);
  }

  async open(bookingId: string): Promise<void> {
    await this.bookings.openDetail(bookingId);
  }

  // Row 2: the form by its name, then the fields by their labels.
  get form(): Locator {
    return this.bookings.editForm;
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

  get saveButton(): Locator {
    return this.form.getByRole('button', { name: 'Uložit změny', exact: true });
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

  watchSendings(): Request[] {
    return watchSendings(this.page);
  }

  async changeDay(isoDay: string): Promise<void> {
    await this.dayField.fill(isoDay);
  }

  async changeTime(time: string): Promise<void> {
    await this.timeField.fill(time);
  }

  async changeName(name: string): Promise<void> {
    await this.nameField.fill(name);
  }

  async changePhone(phone: string): Promise<void> {
    await this.phoneField.fill(phone);
  }

  async changeAddress(address: string): Promise<void> {
    await this.addressField.fill(address);
  }

  async changeNote(note: string): Promise<void> {
    await this.noteField.fill(note);
  }

  // Clicks "Uložit změny" and returns the answer of this very sending (the form keeps the message of the last sending until a new answer comes).
  async submit(): Promise<Reply> {
    return this.sendAndRead(() => this.saveButton.click());
  }

  async submitAnyway(): Promise<Reply> {
    return this.sendAndRead(() => this.saveAnywayButton.click());
  }

  // Clicks "Přesto uložit" and cancels the sending: nothing reaches the server, the request is returned for a copy with another value.
  async cancelSaveAnyway(): Promise<Request> {
    return cancelOneSending(this.page, () => this.saveAnywayButton.click());
  }

  private async sendAndRead(click: () => Promise<void>): Promise<Reply> {
    const answered = this.page.waitForResponse((response) => isSubmission(response.request()));
    await click();
    return replyOfResponse(await answered);
  }
}
