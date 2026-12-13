// The offer of times as the client sees it, read in a page of its own (a second browser context): the times offered for a place, a
// service and a day, asked anew every time. Composed of pages/booking-page.ts and pages/booking-offer.ts (US-02), used unchanged.
import type { Page } from '@playwright/test';
import { BookingOffer, type PlaceLabel } from './booking-offer';
import { BookingPage } from './booking-page';

export class Us10ConfirmClientOffer {
  private readonly booking: BookingPage;
  private readonly offer: BookingOffer;

  constructor(page: Page) {
    this.booking = new BookingPage(page);
    this.offer = new BookingOffer(page);
  }

  // Opens the home page anew, asks for the offer and returns the offered times ("09:00", "09:30", ...) in the order of the page.
  async timesFor(place: PlaceLabel, serviceName: string, isoDay: string): Promise<string[]> {
    await this.booking.open();
    await this.offer.showOffer(place, serviceName, isoDay);
    return this.offer.offeredTimes();
  }
}
