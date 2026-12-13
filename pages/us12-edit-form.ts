// The form "Upravit rezervaci" on the detail of a booking (/sprava/rezervace/<id>, spec M-3/AK3) as the batch US-12 "Úprava existující
// rezervace" uses it: the fields, "Uložit změny", the warning with the list of the broken rules, "Přesto uložit" and the message of the
// last sending. The only place with locators for this form in the batch (plan, section 2). Texts are from app_src/src/texts/cs.ts.
// The form keeps the message of the last sending (a status, a warning or an alert) until a new answer comes (useActionState), so every
// sending returns the answer of this very click and a test reads the page only after it.
import type { Locator, Page, Request } from '@playwright/test';
import { isSubmission, SubmittedForm } from './booking-submission';
import type { OwnerPlaceLabel } from './owner-bookings';
import { type Reply, replyOfResponse } from '../support/us12-copies';

// One sending: the request the browser made (for a copy of it and for the fields it carried), the fields of it as text and the answer.
export type Sending = { request: Request; sent: SubmittedForm; reply: Reply };

export class Us12EditForm {
  constructor(private readonly page: Page) {}

  // A full load of the detail, so the form carries the version the database has now.
  async open(bookingId: string): Promise<void> {
    await this.page.goto(`/sprava/rezervace/${bookingId}`);
    await this.form.waitFor();
  }

  // Row 2: the form by its name (the heading it is labelled by). Only the visible one: a page the owner came from can stay in the DOM, hidden.
  get form(): Locator {
    return this.page.getByRole('form', { name: 'Upravit rezervaci', exact: true }).filter({ visible: true });
  }

  // --- fields (row 2: labelled fields; the labels are the ones of the detail) ---

  get serviceField(): Locator {
    return this.form.getByLabel('Služba', { exact: true });
  }

  // The option of the choice of the service with this text (the saved name of the service of the booking, or the name of an active one).
  serviceOption(name: string): Locator {
    return this.serviceField.getByRole('option', { name, exact: true });
  }

  placeOption(place: OwnerPlaceLabel): Locator {
    return this.form.getByRole('radio', { name: place, exact: true });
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

  // --- buttons and messages ---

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

  // "Uloženo." of the form (the role status).
  get savedMessage(): Locator {
    return this.form.getByRole('status').filter({ hasText: 'Uloženo.' });
  }

  // The alert of the form with this text (the route announcer of Next.js has the role alert too, so the form and the text pick the message).
  alertWith(text: string): Locator {
    return this.form.getByRole('alert').filter({ hasText: text });
  }

  // Every alert inside the form (the warning is one of them).
  get anyAlert(): Locator {
    return this.form.getByRole('alert');
  }

  // The sentence the detail of a cancelled booking shows in place of the forms (row 4: static text).
  cancelledNote(text: string): Locator {
    return this.page.getByText(text, { exact: true });
  }

  // --- changing the fields ---

  async selectService(serviceId: string): Promise<void> {
    await this.serviceField.selectOption({ value: serviceId });
  }

  async choosePlace(place: OwnerPlaceLabel): Promise<void> {
    await this.placeOption(place).check();
  }

  async fillDay(isoDay: string): Promise<void> {
    await this.dayField.fill(isoDay);
  }

  async fillTime(time: string): Promise<void> {
    await this.timeField.fill(time);
  }

  async fillName(name: string): Promise<void> {
    await this.nameField.fill(name);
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

  // --- sending ---

  // Clicks "Uložit změny" and returns the answer of this very sending.
  async save(): Promise<Reply> {
    return (await this.sendWith(this.saveButton)).reply;
  }

  // Clicks "Přesto uložit" and returns the answer of this very sending.
  async saveAnyway(): Promise<Reply> {
    return (await this.sendWith(this.saveAnywayButton)).reply;
  }

  // The same with the request and its fields, for a test that reads what the browser sent or sends a copy of it.
  saveWithRequest(): Promise<Sending> {
    return this.sendWith(this.saveButton);
  }

  saveAnywayWithRequest(): Promise<Sending> {
    return this.sendWith(this.saveAnywayButton);
  }

  // The request and the answer are awaited together with the click, so neither can be missed and an older answer is never taken for this one.
  private async sendWith(button: Locator): Promise<Sending> {
    const [request, response] = await Promise.all([
      this.page.waitForRequest(isSubmission),
      this.page.waitForResponse((answered) => isSubmission(answered.request())),
      button.click(),
    ]);
    const sent = new SubmittedForm(request.postDataBuffer()?.toString('utf8') ?? '');
    return { request, sent, reply: await replyOfResponse(response) };
  }
}
