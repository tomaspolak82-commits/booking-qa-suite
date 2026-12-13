// The offer of times as the client sees it, read again and again in a browser of its own (batch US-10 "Smazání rezervace": the time of a
// deleted booking is offered again). Every read is a full load of the home page and a new GET of the offer, so no answer is taken from
// the page the client had before. The locators are in booking-offer.ts; this class only says in which order they are used.
import type { Page } from '@playwright/test';
import { BookingOffer, type PlaceLabel } from './booking-offer';

export class Us10ClientOffer {
  private readonly offer: BookingOffer;

  constructor(private readonly page: Page) {
    this.offer = new BookingOffer(page);
  }

  // The times on offer now for this place, service and day, in the order of the page ("09:00", "09:30" ...).
  async timesFor(place: PlaceLabel, serviceName: string, isoDay: string): Promise<string[]> {
    await this.page.goto('/');
    await this.offer.showOffer(place, serviceName, isoDay);
    return this.offer.offeredTimes();
  }
}
