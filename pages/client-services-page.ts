// The client's view of the offered services on the home page ("/", US-14): the cards of the list and the select "Služba" of the
// booking form. Texts are from app_src/src/texts/cs.ts.
import type { Locator, Page } from '@playwright/test';
import { expect } from '../support/fixtures';

export class ClientServicesPage {
  constructor(private readonly page: Page) {}

  // Every opening is a new load of the page (goto). The page returns when the booking section has streamed in: until then
  // it shows "Načítám…" and a count of 0 would prove nothing.
  async open(): Promise<void> {
    await this.page.goto('/');
    await expect(this.page.getByRole('heading', { name: 'Objednat masáž', exact: true })).toBeVisible();
  }

  // Row 1 plus row 2: the app's test id of a service in the list, narrowed by the heading with the service name.
  serviceCard(name: string): Locator {
    return this.page.getByTestId('service').filter({ has: this.page.getByRole('heading', { name, exact: true }) });
  }

  // Row 2: the select of the service in the form.
  get serviceSelect(): Locator {
    return this.page.getByRole('combobox', { name: 'Služba', exact: true });
  }

  serviceOption(name: string): Locator {
    return this.serviceSelect.getByRole('option', { name, exact: true });
  }

  async choose(name: string): Promise<void> {
    await this.serviceSelect.selectOption({ label: name });
  }
}
