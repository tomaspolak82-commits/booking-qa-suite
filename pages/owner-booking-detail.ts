// The detail of one booking in the owner's administration (/sprava/rezervace/<id>): the list of terms and values. Used by the batch
// US-01 to read what the application shows as the length, the price and the place of a saved booking. The behaviour of the page is
// tested by US-12. The only place with these locators (plan, section 2). Texts are from app_src/src/texts/cs.ts (texts.admin.detail).
import type { Locator, Page } from '@playwright/test';

export class OwnerBookingDetail {
  constructor(private readonly page: Page) {}

  async open(bookingId: string): Promise<void> {
    await this.page.goto(`/sprava/rezervace/${bookingId}`);
    await this.detail.waitFor();
  }

  // The list of terms and values (data-testid="booking-detail", row 1).
  get detail(): Locator {
    return this.page.getByTestId('booking-detail');
  }

  // The value that follows a term ("Délka", "Cena", "Místo"). The terms and values are a dt/dd pair without any id or test id of
  // its own, so the value is the dd right after the dt with exactly this text (row 5, CSS on the pair).
  valueOf(term: string): Locator {
    return this.detail.locator(`dt:text-is("${term}") + dd`);
  }
}
