// The client's side of the batch US-13-zapis-a-ucinek-blokace: the offer of a day (an empty offer is an empty list), the choice of a time (also
// one the offer does not hold), the send and the answer of the server to this very click, and the judgement of the answer. It adds no locator; it
// joins what GridClient, GapClient and BookingOffer already offer (docs/test-cases/US-13-zapis-a-ucinek-blokace.md, "Co dokazuje, že se čas
// klientům nenabídne" and "Co dokazuje odmítnutí odeslání klientem").
import type { Locator, Page } from '@playwright/test';
import { NO_FREE_TIME_TEXT } from '../data/booking-data';
import type { StoredBooking, TestBookings } from '../support/bookings';
import { expect } from '../support/fixtures';
import { CLIENT_HOME, GapClient, type GapClientData, STUDIO } from './booking-gaps';
import { GridClient } from './booking-grid';
import type { PlaceLabel } from './booking-offer';
import { isSubmission } from './booking-submission';

// The answer of the server to one click on "Odeslat rezervaci": the HTTP status, the text, and the time the request of this click carried.
export type ClientReply = { status: number; body: string; sentTime: string | undefined };

export { CLIENT_HOME, STUDIO };

export class Us13Client {
  private readonly grid: GridClient;
  private readonly gap: GapClient;

  constructor(
    private readonly page: Page,
    bookings: TestBookings,
    ownerPhone: string,
  ) {
    this.grid = new GridClient(page, bookings, ownerPhone);
    this.gap = new GapClient(page, bookings, ownerPhone);
  }

  // A new load of the home page and of the offer for the studio. A day without a free time gives an empty list.
  async showOffer(serviceName: string, isoDay: string): Promise<string[]> {
    return this.grid.showOffer(serviceName, isoDay);
  }

  // The same for the place the client chooses (at the client's home the form also wants the address); the day needs a free time.
  async showOfferAt(place: PlaceLabel, serviceName: string, isoDay: string): Promise<string[]> {
    return this.gap.showOffer(place, serviceName, isoDay);
  }

  // The sentence of a day without a free time (texts.booking.noFreeTime).
  get noFreeTime(): Locator {
    return this.gap.offer.noFreeTimeSentence(NO_FREE_TIME_TEXT);
  }

  // Chooses the time (`forged`: the radio is added first when the offer does not hold it), fills the client and checks the form before the send:
  // the day it will send, the time chosen and no message of an earlier send on the page.
  async fill(time: string, client: GapClientData, isoDay: string, options: { forged?: boolean } = {}): Promise<void> {
    const needsRadio = options.forged === true && (await this.gap.offer.timeOption(time).count()) === 0;
    await this.gap.fill(time, client, { forged: needsRadio });
    await expect(this.gap.offer.formDateField).toHaveValue(isoDay);
    await expect(this.gap.booking.selectedTimeOption).toHaveValue(time);
    await expect(this.gap.booking.pageErrorAlert).toHaveCount(0);
  }

  // Clicks "Odeslat rezervaci" and returns the answer of the server to this click (after the page shows it), with the time the click sent.
  async send(): Promise<ClientReply> {
    const answered = this.page.waitForResponse((response) => isSubmission(response.request()));
    const sent = await this.gap.booking.submitAndWaitForReply();
    const response = await answered;
    return { status: response.status(), body: (await response.body()).toString('utf8'), sentTime: sent.fieldValue('time') };
  }

  // The send was refused as a taken time: the alert with the whole text, the answer with the state "error" and the code SLOT_TAKEN, no
  // confirmation. That no row of the client exists is the test's own check.
  async expectRefused(reply: ClientReply): Promise<void> {
    await this.gap.expectRefused(reply.body);
  }

  // The send was accepted: the confirmation, the answer with the state "saved", and exactly one row of this client (pending, the place, the day,
  // the start and the end). Returns the row.
  async expectSaved(reply: ClientReply, client: GapClientData, expected: { isoDay: string; from: string; to: string }): Promise<StoredBooking> {
    expect(reply.body).toContain('"status":"saved"');
    return this.gap.expectSaved(client, expected);
  }
}
