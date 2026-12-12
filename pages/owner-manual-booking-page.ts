// The form "Zapsat rezervaci" (/sprava/rezervace/nova) for a booking written for a client of the card file (spec M-4, M-6/AK6). The fields
// are filled by owner-bookings.ts; this page object adds the choice of the client and a sending whose answer the test does not wait for.
import type { Locator, Page } from '@playwright/test';
import { ActionAnswer } from './action-answer';
import { isSubmission } from './booking-submission';
import { OwnerBookings, type OwnerBookingValues } from './owner-bookings';

export class OwnerManualBookingPage {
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

  // Row 2: the select "Klient" of the form (id manual-client); the value of an option is the ID of the client.
  async chooseClient(clientId: string): Promise<void> {
    await this.bookings.manualForm.getByLabel('Klient', { exact: true }).selectOption({ value: clientId });
  }

  // Clicks "Zapsat rezervaci" and returns at once; the promise resolves with the answer of the server when it comes.
  // The answer is wrapped in an object, so the async function does not wait for it.
  async startSubmit(): Promise<{ answer: Promise<ActionAnswer> }> {
    const answered = this.page.waitForResponse((response) => isSubmission(response.request()));
    await this.bookings.manualForm.getByRole('button', { name: 'Zapsat rezervaci', exact: true }).click();
    return { answer: answered.then((response) => ActionAnswer.of(response)) };
  }

  // The alert of the form with this text (the route announcer of Next.js has the role alert too, so the text picks the message).
  alertWith(text: string): Locator {
    return this.bookings.manualForm.getByRole('alert').filter({ hasText: text });
  }
}
