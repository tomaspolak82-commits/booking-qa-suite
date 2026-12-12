// The client's side of the batch US-04-mezery-mezi-masazemi: shows the offer for a place, chooses a time (also one the offer
// does not hold), fills the form for the place, sends it and judges the answer. It adds no locator; it joins what BookingPage
// and BookingOffer already offer (docs/test-cases/US-04-mezery-mezi-masazemi.md, "Co dokazuje odmítnutí" and "přijetí").
import type { Page } from '@playwright/test';
import { CLIENT_HOME_PLACE, VALID_ADDRESS, errorAlertText } from '../data/booking-data';
import type { StoredBooking, TestBookings } from '../support/bookings';
import { expect } from '../support/fixtures';
import { refusedMarkers } from '../support/replay';
import { BookingOffer, type PlaceLabel } from './booking-offer';
import { BookingPage } from './booking-page';
import { isSubmission } from './booking-submission';

export type GapClientData = { name: string; phone: string };

// The two places a client chooses (the labels of the radios).
export const STUDIO: PlaceLabel = 'U nás';
export const CLIENT_HOME: PlaceLabel = CLIENT_HOME_PLACE;

const locationOf = (place: PlaceLabel): 'studio' | 'client_home' => (place === CLIENT_HOME ? 'client_home' : 'studio');

export class GapClient {
  readonly booking: BookingPage;
  readonly offer: BookingOffer;
  private place: PlaceLabel = STUDIO;

  constructor(
    private readonly page: Page,
    private readonly bookings: TestBookings,
    private readonly ownerPhone: string,
  ) {
    this.booking = new BookingPage(page);
    this.offer = new BookingOffer(page);
  }

  // A new load of the home page and of the offer for the place, the service and the day (no old message, no old form).
  // Returns the times on offer, in the order of the page.
  async showOffer(place: PlaceLabel, serviceName: string, isoDay: string): Promise<string[]> {
    this.place = place;
    await this.booking.open();
    await this.offer.showOffer(place, serviceName, isoDay);
    return this.offer.offeredTimes();
  }

  // Chooses the time. `forged`: the radio is added to the group first, because the offer does not hold this time (the time
  // travels with the form like any other).
  async chooseTime(time: string, options: { forged?: boolean } = {}): Promise<void> {
    if (options.forged === true) await this.offer.addTimeOption(time);
    await this.offer.chooseTime(time);
  }

  // Name, phone and, at the client's home, a valid address.
  async fillClient(client: GapClientData): Promise<void> {
    await this.booking.fillClient(client.name, client.phone);
    if (this.place === CLIENT_HOME) await this.booking.fillAddress(VALID_ADDRESS);
  }

  // The time and the client in one step.
  async fill(time: string, client: GapClientData, options: { forged?: boolean } = {}): Promise<void> {
    await this.chooseTime(time, options);
    await this.fillClient(client);
  }

  // Clicks "Odeslat rezervaci" and returns the text of the server's answer to this very click, after the page shows it (the
  // confirmation or the form with its message). The wait is for that answer, so a message of an earlier send is never read.
  async send(): Promise<string> {
    const answered = this.page.waitForResponse((response) => isSubmission(response.request()));
    await this.booking.submitAndWaitForReply();
    return (await (await answered).body()).toString('utf8');
  }

  // The send was refused as a taken time: the alert with the whole text (the text of SLOT_TAKEN, the call and the owner's
  // phone), the answer of the server with the state "error" and the code SLOT_TAKEN, no confirmation. That no row of the
  // client exists is the third proof; the test checks it itself (testBookings.findByCustomerName) right after the send.
  async expectRefused(answer: string): Promise<void> {
    await expect(this.booking.errorAlert).toHaveText(errorAlertText('SLOT_TAKEN', this.ownerPhone));
    for (const marker of refusedMarkers('SLOT_TAKEN')) expect(answer).toContain(marker);
    await expect(this.booking.confirmation).toHaveCount(0);
  }

  // The send was accepted: the confirmation, and exactly one row of this client, pending, for the place the client chose, the
  // day, the start and the end (Prague time). Returns the row.
  async expectSaved(client: GapClientData, expected: { isoDay: string; from: string; to: string }): Promise<StoredBooking> {
    await expect(this.booking.confirmation).toBeVisible();
    const rows = await this.bookings.findByCustomerName(client.name);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      status: 'pending',
      location: locationOf(this.place),
      startsOnDay: expected.isoDay,
      startsAtTime: expected.from,
      endsAtTime: expected.to,
    });
    return rows[0];
  }
}
