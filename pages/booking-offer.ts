// The offer part of the booking section on the home page ("/"): choosing place, service and day (a GET form).
// The only place with locators for this part (plan, section 2). Texts are from app_src/src/texts/cs.ts.
import type { Page } from '@playwright/test';

export type PlaceLabel = 'U nás' | 'U vás doma (přijedeme za vámi)';

export class BookingOffer {
  constructor(private readonly page: Page) {}

  // --- choosing place, service and day (GET form, no label of its own, so reached through its fields) ---

  async chooseOffer(place: PlaceLabel, serviceName: string, isoDay: string): Promise<void> {
    // Radio with the place name: role + name (row 2). The name "U nás" is unique among radios of the page (times are "09:00").
    await this.page.getByRole('radio', { name: place, exact: true }).check();
    await this.page.getByRole('combobox', { name: 'Služba', exact: true }).selectOption({ label: serviceName });
    await this.page.getByRole('combobox', { name: 'Den', exact: true }).selectOption({ value: isoDay });
    await this.page.getByRole('button', { name: 'Zobrazit volné časy' }).click();
  }
}
