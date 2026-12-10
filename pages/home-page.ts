// Client's home page ("/"): list of offered services and the booking form.
// The only place with locators for this page (plan, section 2: lokátory jen v page objectech).
import type { Locator, Page } from '@playwright/test';

export class HomePage {
  constructor(private readonly page: Page) {}

  async open(): Promise<void> {
    await this.page.goto('/');
  }

  // One offered service. data-testid="service" is the app's own test id of a service in the list
  // (app_src/src/app/booking-section.tsx); the heading inside it carries the service name.
  serviceCard(name: string): Locator {
    return this.page.getByTestId('service').filter({ has: this.page.getByRole('heading', { name, exact: true }) });
  }
}
