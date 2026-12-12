// What the client sees of the offer at the studio, as the batch US-15 needs it: the home page is opened again (a new document, so the
// settings the owner has just saved are read), place "U nás", the service and the day are chosen, and the times, the days or the
// sentence of a day without a free time are read. Built only from the methods of BookingPage and BookingOffer (no locator of its own).
import type { Page } from '@playwright/test';
import { BookingOffer } from './booking-offer';
import { BookingPage } from './booking-page';

export class ClientOfferView {
  readonly booking: BookingPage;
  readonly offer: BookingOffer;

  constructor(page: Page) {
    this.booking = new BookingPage(page);
    this.offer = new BookingOffer(page);
  }

  // Opens the home page again and asks for the times of the day at "U nás". Returns when the answer page has replaced the old one.
  async show(serviceName: string, isoDay: string): Promise<void> {
    await this.booking.open();
    await this.offer.showOffer('U nás', serviceName, isoDay);
  }

  // Opens the home page again and chooses place and service only, so the days on offer can be read before one is chosen.
  async showDays(serviceName: string): Promise<string[]> {
    await this.booking.open();
    await this.offer.choosePlaceAndService('U nás', serviceName);
    return this.offer.dayValues();
  }

  // The whole booking of the first offered time: the offer, the time, the name and the phone, and the click on "Odeslat rezervaci".
  // Returns the time that was chosen. Whether the booking was saved is for the test to say (the confirmation, the database).
  async bookFirstTime(serviceName: string, isoDay: string, client: { name: string; phone: string }): Promise<string> {
    await this.show(serviceName, isoDay);
    const time = await this.booking.chooseFirstTime();
    await this.booking.fillClient(client.name, client.phone);
    await this.booking.submit();
    return time;
  }

  offeredTimes(): Promise<string[]> {
    return this.offer.offeredTimes();
  }

  // The elements after the choice: only the sentence of a day without a free time, no time and no form (see TC-03-19).
  partAfterTheChoice(): Promise<{ tag: string; text: string }[]> {
    return this.offer.partAfterTheChoice();
  }
}
