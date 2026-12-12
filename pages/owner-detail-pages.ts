// The detail of one booking and the card of one client in the administration (batch TK-08: only that they are shown).
// The only place with locators for them (plan, section 2). Pages come from app_src/src/app/sprava/.
import type { Locator, Page } from '@playwright/test';

export class OwnerDetailPages {
  constructor(private readonly page: Page) {}

  async openBooking(id: string): Promise<void> {
    await this.page.goto(`/sprava/rezervace/${id}`);
  }

  async openClientCard(id: string): Promise<void> {
    await this.page.goto(`/sprava/klienti/${id}`);
  }

  // Row 1: the app's own test id of the list of values of the booking (customer name, phone, status ...).
  get bookingDetail(): Locator {
    return this.page.getByTestId('booking-detail');
  }

  // Row 1: the app's own test id of the line with the name and the phone of the client at the top of the card.
  get clientCardHeading(): Locator {
    return this.page.getByTestId('client-heading');
  }
}
