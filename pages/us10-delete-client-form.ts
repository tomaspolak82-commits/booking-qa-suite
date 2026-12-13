// The client's booking form as the batch US-10 "Smazání rezervace" (AK15) needs it: the choice of one named time and the first send in the
// browser, whose request the test keeps. The rest of the form is booking-page.ts; this class only adds the choice of a time by its text.
// Locators by role and name (row 2 of the order); texts are from app_src/src/texts/cs.ts.
import type { Page, Request } from '@playwright/test';
import { BookingPage, type PlaceLabel } from './booking-page';

export class Us10ClientForm {
  private readonly booking: BookingPage;

  constructor(page: Page) {
    this.booking = new BookingPage(page);
  }

  async open(): Promise<void> {
    await this.booking.open();
  }

  async chooseOffer(place: PlaceLabel, serviceName: string, isoDay: string): Promise<void> {
    await this.booking.chooseOffer(place, serviceName, isoDay);
  }

  // The time is the radio of the group "Čas" with exactly this text ("10:00").
  async chooseTime(time: string): Promise<void> {
    await this.booking.bookingForm.getByRole('group', { name: 'Čas' }).getByRole('radio', { name: time, exact: true }).check();
  }

  async fillClient(name: string, phone: string): Promise<void> {
    await this.booking.fillClient(name, phone);
  }

  async fillNote(note: string): Promise<void> {
    await this.booking.fillNote(note);
  }

  // Clicks "Odeslat rezervaci" (the widget solves ALTCHA by itself) and returns the request of the send, so a test can send copies of it.
  async submitCapturingRequest(): Promise<Request> {
    return this.booking.submitCapturingRequest();
  }

  get confirmationHeading() {
    return this.booking.confirmationHeading;
  }
}
