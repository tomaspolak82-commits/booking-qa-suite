// One pass of the client through the booking section, from a new offer to the answer of the server: the page is opened
// again, the place, the service and the day are chosen, a time, the client's name and phone (and address) are filled in and the
// form is sent. Built only from the methods of BookingPage and BookingOffer, so it holds no locator of its own. The batch
// US-06 (limit per phone) sends many bookings one after another, each from a new offer: after a refusal by the limit the
// solution of the check against robots is spent, so the next send needs a new form (docs/test-cases/US-06-limit-na-telefon.md).
import type { Page, Request } from '@playwright/test';
import { BookingOffer, type PlaceLabel } from './booking-offer';
import { BookingPage } from './booking-page';

export type AttemptInput = {
  place: PlaceLabel;
  serviceName: string;
  isoDay: string;
  // The time ("HH:MM") to choose; without it the first offered time.
  time?: string;
  name: string;
  // As the client types it (any spelling the form accepts).
  phone: string;
  address?: string;
};

// The time that was sent and the answer of the server to this send as the browser handed it over: the HTTP status and the text
// (the text has no charset, so non-ASCII letters come out garbled; the values of this batch are ASCII).
export type Attempt = { time: string; status: number; answer: string };

export class BookingAttempt {
  readonly booking: BookingPage;
  private readonly offer: BookingOffer;

  constructor(private readonly page: Page) {
    this.booking = new BookingPage(page);
    this.offer = new BookingOffer(page);
  }

  // Sends and waits until the page shows the result: the confirmation of a saved booking or the error of a refusal. The form is
  // new, so no result of an earlier send is on the page, and the answer read is the one to this send's own request.
  async send(input: AttemptInput): Promise<Attempt> {
    await this.booking.open();
    await this.booking.chooseOffer(input.place, input.serviceName, input.isoDay);
    return this.fillAndSend(input);
  }

  // The same, from the address of the offer that a link could hold (place "U nás"): without choosing place, service and day
  // in the form. Used where a test sends many bookings in a row (TC-06-10).
  async sendFromStudioLink(input: Omit<AttemptInput, 'place' | 'serviceName'> & { serviceId: string }): Promise<Attempt> {
    await this.offer.openStudioOffer(input.serviceId, input.isoDay);
    return this.fillAndSend(input);
  }

  // The whole text of the error on the page (the alert of the form).
  async alertText(): Promise<string> {
    return (await this.booking.errorAlert.textContent()) ?? '';
  }

  // The page as it is rendered now (the document after the scripts ran).
  async renderedPage(): Promise<string> {
    return this.page.content();
  }

  private async fillAndSend(input: { time?: string; name: string; phone: string; address?: string }): Promise<Attempt> {
    let time: string;
    if (input.time === undefined) {
      time = await this.booking.chooseFirstTime();
    } else {
      await this.offer.chooseTime(input.time);
      time = input.time;
    }
    await this.booking.fillClient(input.name, input.phone);
    if (input.address !== undefined) await this.booking.fillAddress(input.address);
    const request = await this.booking.submitCapturingRequest();
    await this.booking.confirmation.or(this.booking.errorAlert).waitFor();
    return { time, ...(await this.answerTo(request)) };
  }

  private async answerTo(request: Request): Promise<{ status: number; answer: string }> {
    const response = await request.response();
    if (response === null) throw new Error('the request has no answer');
    return { status: response.status(), answer: (await response.body()).toString('utf8') };
  }
}
