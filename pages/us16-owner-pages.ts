// The owner's pages as the batch US-16 uses them: the bar of pending bookings with the choice of the client, the detail of a booking (confirming
// with a client, "Uložit klienta"), the form "Zapsat rezervaci", the contacts of a card, the history of a booking in the audit. Texts are from
// app_src/src/texts/cs.ts. The pages that other batches own (owner-overview-page.ts, owner-bookings.ts) are only used, not changed.
// Sending a form: the click and the waiting for the answer of the server action start together (decisions 2026-12-12, useActionState).
import type { Locator, Page, Request, Route } from '@playwright/test';
import { expect } from '../support/fixtures';
import { ActionAnswer } from './action-answer';
import { isSubmission, SubmissionTraffic } from './booking-submission';
import { OwnerBookings, type OwnerBookingValues } from './owner-bookings';
import { OwnerOverviewPage } from './owner-overview-page';
import { ClientChoice } from './us16-client-choice';

// Clicks something that sends a server action and hands over the request of the action without sending it (the browser's request is
// aborted before it reaches the server). The route is removed again, so the page works normally afterwards.
export async function captureWithoutSending(page: Page, click: () => Promise<void>): Promise<Request> {
  let seen: (request: Request) => void = () => undefined;
  const captured = new Promise<Request>((resolve) => {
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
  const request = await captured;
  await page.unroute('**/*', handler);
  return request;
}

// --- the bar "Čeká na potvrzení" ---

export class Us16Bar {
  private readonly overview: OwnerOverviewPage;

  constructor(private readonly page: Page) {
    this.overview = new OwnerOverviewPage(page);
  }

  async open(): Promise<void> {
    await this.overview.open('/sprava');
    await expect(this.overview.pendingBar).toBeVisible();
  }

  row(customerName: string): Locator {
    return this.overview.pendingRow(customerName);
  }

  // The choice in the row; its accessible name is "Klient: <name of the booking>" (aria-label).
  choice(customerName: string): ClientChoice {
    return new ClientChoice(this.row(customerName).getByRole('combobox', { name: `Klient: ${customerName}`, exact: true }));
  }

  confirmButton(customerName: string): Locator {
    return this.overview.confirmInBar(customerName);
  }

  // Clicks "Potvrdit: <name>" and returns the answer of the action (the bar sends a plain form, the answer carries no result).
  async confirm(customerName: string): Promise<ActionAnswer> {
    return this.overview.confirmFromBar(customerName);
  }

  // Clicks "Potvrdit: <name>" and returns how many submit events the form fired (the browser fires one only when its own checks let the
  // form go). The browser decides during the click, so a zero is final and means that nothing was sent.
  async clickConfirmCountingSubmits(customerName: string): Promise<number> {
    const watch = await new SubmissionTraffic(this.page).watchSubmissions();
    await this.confirmButton(customerName).click();
    return watch.submitEvents();
  }
}

// --- the detail of a booking ---

export class Us16Detail {
  private readonly bookings: OwnerBookings;

  constructor(private readonly page: Page) {
    this.bookings = new OwnerBookings(page);
  }

  // Opens the detail with a full load and waits until it is drawn.
  async open(bookingId: string): Promise<void> {
    await this.page.goto(`/sprava/rezervace/${bookingId}`);
    await expect(this.detail).toBeVisible();
  }

  get detail(): Locator {
    return this.page.getByTestId('booking-detail').filter({ visible: true });
  }

  get status(): Locator {
    return this.detail.getByTestId('booking-status');
  }

  // "<name> · <phone>" or "zatím nepřiřazen".
  get client(): Locator {
    return this.detail.getByTestId('booking-client');
  }

  // The value the detail shows for a label of its list ("Jméno", "Telefon", "Adresa"): the data of the booking, not of the card. undefined
  // when the detail has no such line (an empty address is not shown).
  async valueOf(label: string): Promise<string | undefined> {
    return this.detail.evaluate((list, wanted) => {
      for (const term of Array.from(list.querySelectorAll('dt'))) {
        if (term.textContent === wanted) return term.nextElementSibling?.textContent ?? undefined;
      }
      return undefined;
    }, label);
  }

  get cardLink(): Locator {
    return this.detail.getByRole('link', { name: 'Karta klienta', exact: true });
  }

  get auditLink(): Locator {
    return this.page.getByRole('link', { name: 'Historie rezervace v auditu', exact: true });
  }

  choice(customerName: string): ClientChoice {
    return new ClientChoice(this.page.getByRole('combobox', { name: `Klient: ${customerName}`, exact: true }));
  }

  confirmButton(customerName: string): Locator {
    return this.page.getByRole('button', { name: `Potvrdit: ${customerName}`, exact: true });
  }

  // Clicks "Potvrdit: <name>" and returns the answer of this click.
  // The form of a confirmed booking has no button any more, so the button is not waited for to be enabled again.
  async confirm(customerName: string): Promise<ActionAnswer> {
    const [response] = await Promise.all([this.page.waitForResponse((answered) => isSubmission(answered.request())), this.confirmButton(customerName).click()]);
    return ActionAnswer.of(response);
  }

  // The same click for a race: returns at once, the promise resolves with the answer of the server when it comes. The answer is wrapped in
  // an object, so the async function does not wait for it.
  async startConfirm(customerName: string): Promise<{ answer: Promise<ActionAnswer> }> {
    return this.startClick(this.confirmButton(customerName));
  }

  // --- "Uložit klienta" of a confirmed booking ---

  get assignForm(): Locator {
    return this.page.getByRole('form', { name: 'Uložit klienta', exact: true });
  }

  get assignButton(): Locator {
    return this.assignForm.getByRole('button', { name: 'Uložit klienta', exact: true });
  }

  // "Uloženo." of the form.
  get assignSaved(): Locator {
    return this.assignForm.getByRole('status');
  }

  async assign(): Promise<ActionAnswer> {
    return this.clickAndRead(this.assignButton);
  }

  async startAssign(): Promise<{ answer: Promise<ActionAnswer> }> {
    return this.startClick(this.assignButton);
  }

  // The alert with this text (Next.js has a route announcer with the role alert of its own, so the text picks the message of the form).
  alertWith(text: string): Locator {
    return this.page.getByRole('alert').filter({ hasText: text });
  }

  // The click on the assign button that is handed over as a request and never sent (for the copies of TC-16-17 and TC-16-18).
  async captureAssignRequest(): Promise<Request> {
    return captureWithoutSending(this.page, () => this.assignButton.click());
  }

  async captureConfirmRequest(customerName: string): Promise<Request> {
    return captureWithoutSending(this.page, () => this.confirmButton(customerName).click());
  }

  // --- the edit of the note (the other tab of TC-16-19) ---

  async changeNoteAndSave(note: string): Promise<ActionAnswer> {
    await this.bookings.changeNote(note);
    return this.bookings.saveChanges();
  }

  private async clickAndRead(button: Locator): Promise<ActionAnswer> {
    const [response] = await Promise.all([this.page.waitForResponse((answered) => isSubmission(answered.request())), button.click()]);
    const answer = await ActionAnswer.of(response);
    await expect(button).toBeEnabled();
    return answer;
  }

  private async startClick(button: Locator): Promise<{ answer: Promise<ActionAnswer> }> {
    const answered = this.page.waitForResponse((response) => isSubmission(response.request()));
    await button.click();
    return { answer: answered.then((response) => ActionAnswer.of(response)) };
  }
}

// --- the form "Zapsat rezervaci" ---

export class Us16Manual {
  private readonly bookings: OwnerBookings;

  constructor(private readonly page: Page) {
    this.bookings = new OwnerBookings(page);
  }

  async open(): Promise<void> {
    await this.bookings.openManualForm();
  }

  async fill(values: OwnerBookingValues): Promise<void> {
    await this.bookings.fillManualForm(values);
  }

  // The choice "Klient" of the form (the label of the field is "Klient"; the option "Nový klient" has no name of a booking here).
  get choice(): ClientChoice {
    return new ClientChoice(this.bookings.manualForm.getByLabel('Klient', { exact: true }));
  }

  // Clicks "Zapsat rezervaci" and returns the answer of this click.
  async submit(): Promise<ActionAnswer> {
    return this.bookings.submitManualForm();
  }

  // The sentence with which the form asks for the client (the alert of the form).
  get offerAlert(): Locator {
    return this.bookings.clientChoiceAlert;
  }

  // The field of the form by its label, for the check that the form keeps what was filled.
  field(label: string): Locator {
    return this.bookings.manualForm.getByLabel(label, { exact: true });
  }

  async waitForSavedBooking(): Promise<string> {
    return this.bookings.waitForSavedBooking();
  }

  async captureSubmitRequest(): Promise<Request> {
    return captureWithoutSending(this.page, () =>
      this.bookings.manualForm.getByRole('button', { name: 'Zapsat rezervaci', exact: true }).click(),
    );
  }
}

// --- the contacts of a card (/sprava/klienti/<id>) ---

export class Us16Card {
  constructor(private readonly page: Page) {}

  async open(clientId: string): Promise<void> {
    await this.page.goto(`/sprava/klienti/${clientId}`);
    await expect(this.contactsForm).toBeVisible();
  }

  get contactsForm(): Locator {
    return this.page.getByRole('form', { name: 'Kontakty', exact: true });
  }

  async fillContacts(values: { name: string; phone: string; address: string }): Promise<void> {
    await this.contactsForm.getByLabel('Jméno', { exact: true }).fill(values.name);
    await this.contactsForm.getByLabel('Telefon', { exact: true }).fill(values.phone);
    await this.contactsForm.getByLabel('Adresa', { exact: true }).fill(values.address);
  }

  get savedMessage(): Locator {
    return this.contactsForm.getByRole('status');
  }

  async saveContacts(): Promise<ActionAnswer> {
    const button = this.contactsForm.getByRole('button', { name: 'Uložit kontakty', exact: true });
    const [response] = await Promise.all([this.page.waitForResponse((answered) => isSubmission(answered.request())), button.click()]);
    const answer = await ActionAnswer.of(response);
    await expect(button).toBeEnabled();
    return answer;
  }
}

// --- the overview of one day ---

export class Us16DayView {
  private readonly overview: OwnerOverviewPage;

  constructor(page: Page) {
    this.overview = new OwnerOverviewPage(page);
  }

  async open(isoDay: string): Promise<void> {
    await this.overview.open(`/sprava?pohled=den&den=${isoDay}`);
    await expect(this.overview.day(isoDay)).toBeVisible();
  }

  // The row of a booking of the shown day: term, service, place, name, phone and status of the booking.
  row(isoDay: string, customerName: string): Locator {
    return this.overview.bookingRowIn(isoDay, customerName);
  }
}

// --- the history of one booking in the audit ---

export class Us16Audit {
  constructor(private readonly page: Page) {}

  async openBookingHistory(bookingId: string): Promise<void> {
    await this.page.goto(`/sprava/audit?rezervace=${bookingId}`);
    await expect(this.rows.first()).toBeVisible();
  }

  get rows(): Locator {
    return this.page.getByTestId('audit-row');
  }

  rowsOf(actionText: string): Locator {
    return this.rows.filter({ hasText: actionText });
  }

  // The log runs from the newest entry down, so "first" is the newest and "last" the oldest (the meaning is the order of the log).
  newestRowOf(actionText: string): Locator {
    return this.rowsOf(actionText).first();
  }

  oldestRowOf(actionText: string): Locator {
    return this.rowsOf(actionText).last();
  }
}
