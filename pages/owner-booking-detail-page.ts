// The detail of one booking (/sprava/rezervace/<id>) as far as the card file needs it: the state, the client the booking belongs to and the
// whole text of the page. The edit form and the manual form are in owner-bookings.ts. Texts are from app_src/src/texts/cs.ts.
import type { Locator, Page } from '@playwright/test';
import { ActionAnswer } from './action-answer';
import { isSubmission } from './booking-submission';

export class OwnerBookingDetailPage {
  constructor(private readonly page: Page) {}

  async open(bookingId: string): Promise<void> {
    await this.page.goto(`/sprava/rezervace/${bookingId}`);
  }

  // Row 1: the app's own test ids.
  get detail(): Locator {
    return this.page.getByTestId('booking-detail').filter({ visible: true });
  }

  get status(): Locator {
    return this.detail.getByTestId('booking-status');
  }

  get client(): Locator {
    return this.detail.getByTestId('booking-client');
  }

  // --- the client of the booking: chosen with the confirmation of a pending booking and assigned in a confirmed one (spec M-6/AK1, AK6) ---

  // The choice of the client; the field is named by the customer's name of the booking ("Klient: <name>", texts.admin.client.label).
  clientChoice(customerName: string): Locator {
    return this.page.getByRole('combobox', { name: `Klient: ${customerName}`, exact: true });
  }

  async chooseClient(customerName: string, clientId: string): Promise<void> {
    await this.clientChoice(customerName).selectOption({ value: clientId });
  }

  // "Potvrdit: <name>" (texts.admin.confirm); sends the confirmation with the chosen client. The answer is not awaited here: the caller decides.
  confirmButton(customerName: string): Locator {
    return this.page.getByRole('button', { name: `Potvrdit: ${customerName}`, exact: true });
  }

  get assignForm(): Locator {
    return this.page.getByRole('form', { name: 'Uložit klienta', exact: true });
  }

  get assignButton(): Locator {
    return this.assignForm.getByRole('button', { name: 'Uložit klienta', exact: true });
  }

  get assignSaved(): Locator {
    return this.assignForm.getByRole('status');
  }

  // The alert of the form with this text; Next.js has a route announcer with the role alert of its own, so the text picks the form's message.
  alertWith(text: string): Locator {
    return this.page.getByRole('alert').filter({ hasText: text });
  }

  // Clicks "Potvrdit: <name>" or "Uložit klienta" for a race: returns at once, the promise resolves with the answer of the server.
  async startConfirm(customerName: string): Promise<{ answer: Promise<ActionAnswer> }> {
    return this.startClick(this.confirmButton(customerName));
  }

  async startAssign(): Promise<{ answer: Promise<ActionAnswer> }> {
    return this.startClick(this.assignButton);
  }

  // The answer is wrapped in an object, so the async function does not wait for it.
  private async startClick(button: Locator): Promise<{ answer: Promise<ActionAnswer> }> {
    const answered = this.page.waitForResponse((response) => isSubmission(response.request()));
    await button.click();
    return { answer: answered.then((response) => ActionAnswer.of(response)) };
  }

  // Everything the page shows, for a check that a text is nowhere on it (the element body is the only one that holds the whole page).
  get wholePage(): Locator {
    return this.page.locator('body');
  }
}
