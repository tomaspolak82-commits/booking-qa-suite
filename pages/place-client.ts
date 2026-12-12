// The client's way through the offer and the form in the batch US-01: shows the offer for a place, service and day, chooses a time,
// fills the form and hands on the parts for what a test rewrites or reads. It adds no locator; it joins what BookingPage, BookingOffer
// and BookingHiddenFields offer.
import type { Page } from '@playwright/test';
import { BookingHiddenFields } from './booking-hidden-fields';
import { BookingOffer, type PlaceLabel } from './booking-offer';
import { BookingPage } from './booking-page';

export type PlaceClientData = { name: string; phone: string };

export class PlaceClient {
  readonly booking: BookingPage;
  readonly offer: BookingOffer;
  readonly fields: BookingHiddenFields;

  constructor(page: Page) {
    this.booking = new BookingPage(page);
    this.offer = new BookingOffer(page);
    this.fields = new BookingHiddenFields(page);
  }

  // A new load of the home page (no old alert, no old form).
  async open(): Promise<void> {
    await this.booking.open();
  }

  // Shows the offer for the place, the service and the day, and returns the times on offer, in the order of the page.
  async showOffer(place: PlaceLabel, serviceName: string, isoDay: string): Promise<string[]> {
    await this.offer.showOffer(place, serviceName, isoDay);
    return this.offer.offeredTimes();
  }

  // Chooses the time and fills the client (and the address, when the place needs one).
  async fill(time: string, client: PlaceClientData, address?: string): Promise<void> {
    await this.offer.chooseTime(time);
    await this.booking.fillClient(client.name, client.phone);
    if (address !== undefined) await this.booking.fillAddress(address);
  }
}
