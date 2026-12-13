// The detail of one booking (/sprava/rezervace/<id>) as the batch US-10 uses it: the state, the confirmation, the cancellation with its
// reason, the edit of the note and the time, and the first and second step of the deletion (used only as one of the four operations of
// TC-10-18; the batch US-10-smazani-rezervace owns the behaviour of the deletion). The only place with these locators (plan, section 2).
// Texts are from app_src/src/texts/cs.ts (texts.admin.detail) through data/us10-confirm.ts.
// Sending a form: the click and the waiting for the answer of the server action start together (docs/decisions.md 2026-12-12,
// useActionState keeps the message of the last sending until a new answer comes).
import type { Locator, Page, Request, Route } from '@playwright/test';
import { type Operation, type Reason, us10Texts } from '../data/us10-confirm';
import { expect } from '../support/fixtures';
import { ActionAnswer } from './action-answer';
import { isSubmission } from './booking-submission';

// Clicks something that sends a server action and hands over the request of the action without sending it (the browser's request is
// aborted before it reaches the server). The route is removed again, so the page works normally afterwards.
async function captureWithoutSending(page: Page, click: () => Promise<void>): Promise<Request> {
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

export class Us10ConfirmDetail {
  constructor(private readonly page: Page) {}

  // Opens the detail with a full load, so every form works with the version the page shows now.
  async open(bookingId: string): Promise<void> {
    await this.page.goto(`/sprava/rezervace/${bookingId}`);
    await expect(this.detail).toBeVisible();
  }

  // --- what the page shows (row 1: the app's own test ids; Next.js keeps visited pages hidden in the DOM, so only the visible one) ---

  get detail(): Locator {
    return this.page.getByTestId('booking-detail').filter({ visible: true });
  }

  get status(): Locator {
    return this.detail.getByTestId('booking-status');
  }

  // "(zrušeno na přání klienta)" or "(zrušila majitelka)"; exists only for a cancelled booking.
  get cancelledBy(): Locator {
    return this.detail.getByTestId('cancelled-by');
  }

  // Row 4: the static sentence of a cancelled booking, without a role.
  get cancelledNote(): Locator {
    return this.page.getByText(us10Texts.cancelledNote, { exact: true }).filter({ visible: true });
  }

  // The alert of a form with this text; Next.js has a route announcer with the role alert of its own, so the text picks the form's message.
  alertWith(text: string): Locator {
    return this.page.getByRole('alert').filter({ hasText: text }).filter({ visible: true });
  }

  // --- the forms (row 2: role form with its name) ---

  private form(name: string): Locator {
    return this.page.getByRole('form', { name, exact: true }).filter({ visible: true });
  }

  get editForm(): Locator {
    return this.form('Upravit rezervaci');
  }

  get cancelForm(): Locator {
    return this.form('Zrušit rezervaci');
  }

  get deleteForm(): Locator {
    return this.form('Smazat rezervaci');
  }

  // "Potvrdit: <name>" (the name of the button is its aria-label).
  confirmButton(customerName: string): Locator {
    return this.page.getByRole('button', { name: `Potvrdit: ${customerName}`, exact: true }).filter({ visible: true });
  }

  get noteField(): Locator {
    return this.editForm.getByLabel('Poznámka', { exact: true });
  }

  get timeField(): Locator {
    return this.editForm.getByLabel('Čas (po 5 minutách)', { exact: true });
  }

  get saveChangesButton(): Locator {
    return this.editForm.getByRole('button', { name: 'Uložit změny', exact: true });
  }

  reasonRadio(reason: Reason): Locator {
    return this.cancelForm.getByRole('radio', { name: us10Texts.reasons[reason], exact: true });
  }

  get cancelButton(): Locator {
    return this.cancelForm.getByRole('button', { name: 'Zrušit rezervaci', exact: true });
  }

  get deleteButton(): Locator {
    return this.deleteForm.getByRole('button', { name: 'Smazat rezervaci', exact: true });
  }

  // Shown after the first sending of the deletion.
  get deleteForGoodButton(): Locator {
    return this.deleteForm.getByRole('button', { name: 'Smazat natrvalo', exact: true });
  }

  // --- single actions: each returns the answer of the server to this click ---

  async confirm(customerName: string): Promise<ActionAnswer> {
    return this.send(this.confirmButton(customerName));
  }

  // Chooses the reason and clicks "Zrušit rezervaci".
  async cancel(reason: Reason): Promise<ActionAnswer> {
    await this.reasonRadio(reason).check();
    return this.send(this.cancelButton);
  }

  async changeNote(note: string): Promise<void> {
    await this.noteField.fill(note);
  }

  async changeTime(time: string): Promise<void> {
    await this.timeField.fill(time);
  }

  async saveChanges(): Promise<ActionAnswer> {
    return this.send(this.saveChangesButton);
  }

  // Clicks "Zrušit rezervaci" without choosing a reason: only the click, the browser decides about its own check.
  async clickCancelWithoutReason(): Promise<void> {
    await this.cancelButton.click();
  }

  // True when the browser considers both reason radios required and none chosen (the HTML check "valueMissing").
  async reasonIsRequiredAndMissing(): Promise<boolean> {
    const missing = await Promise.all(
      (['client', 'owner'] as const).map((reason) => this.reasonRadio(reason).evaluate((radio) => (radio as HTMLInputElement).validity.valueMissing)),
    );
    return missing.every(Boolean);
  }

  // Chooses the reason, clicks "Zrušit rezervaci" and hands over the request without sending it (the copy goes out of the browser).
  async captureCancelRequest(reason: Reason): Promise<Request> {
    await this.reasonRadio(reason).check();
    return captureWithoutSending(this.page, () => this.cancelButton.click());
  }

  // The first sending of the deletion: deletes nothing and offers "Smazat natrvalo".
  async askToDelete(): Promise<ActionAnswer> {
    return this.send(this.deleteButton);
  }

  // --- the four operations of TC-10-18 and TC-10-19 ---

  // The state of the tab before the click that races: the reason chosen, the note changed, the first step of the deletion done. Returns the
  // answer of the first step of the deletion, nothing for the others.
  async prepare(operation: Operation, reason: Reason): Promise<ActionAnswer | undefined> {
    if (operation === 'cancel') await this.reasonRadio(reason).check();
    if (operation === 'edit') await this.changeNote(us10Texts.noteNew);
    if (operation === 'delete') {
      const answer = await this.askToDelete();
      await expect(this.deleteForGoodButton).toBeVisible();
      return answer;
    }
    return undefined;
  }

  private buttonOf(operation: Operation, customerName: string): Locator {
    if (operation === 'confirm') return this.confirmButton(customerName);
    if (operation === 'cancel') return this.cancelButton;
    if (operation === 'edit') return this.saveChangesButton;
    return this.deleteForGoodButton;
  }

  // The click of a prepared operation: returns the answer of this click.
  async sendOperation(operation: Operation, customerName: string): Promise<ActionAnswer> {
    return this.send(this.buttonOf(operation, customerName));
  }

  // The same click for a race: returns at once, the promise resolves with the answer of the server when it comes. The answer is wrapped in
  // an object, so the async function does not wait for it.
  async startOperation(operation: Operation, customerName: string): Promise<{ answer: Promise<ActionAnswer> }> {
    const answered = this.page.waitForResponse((response) => isSubmission(response.request()));
    await this.buttonOf(operation, customerName).click();
    return { answer: answered.then((response) => ActionAnswer.of(response)) };
  }

  private async send(button: Locator): Promise<ActionAnswer> {
    const [response] = await Promise.all([this.page.waitForResponse((answered) => isSubmission(answered.request())), button.click()]);
    return ActionAnswer.of(response);
  }
}
