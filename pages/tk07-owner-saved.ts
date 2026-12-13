// The messages "Uloženo." of the owner's forms and the detail of a booking, as TC-07-90 reads them (the forms themselves are in
// owner-bookings.ts, owner-client-card-page.ts). The only place with these locators (plan, section 2).
import type { Locator, Page } from '@playwright/test';

export class Tk07OwnerSaved {
  constructor(private readonly page: Page) {}

  // "Uloženo." in the form "Upravit rezervaci" (role status).
  get bookingSaved(): Locator {
    return this.page.getByRole('form', { name: 'Upravit rezervaci', exact: true }).getByRole('status').filter({ hasText: 'Uloženo.' });
  }

  // The list of values of the booking (row 1: the test id of the app).
  get bookingDetail(): Locator {
    return this.page.getByTestId('booking-detail');
  }
}
