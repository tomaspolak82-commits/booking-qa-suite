// The owner's audit log (/sprava/audit): the list of entries, filtered by the kind of action in the address. Only what the batch US-15 reads:
// the newest entry. The only place with locators of this page for this batch (plan, section 2).
import type { Locator, Page } from '@playwright/test';
import { expect } from '../support/fixtures';

export class OwnerAuditPage {
  constructor(private readonly page: Page) {}

  // Opens the log filtered by the kind of action ("rules.updated") and waits until an entry is drawn.
  async openFiltered(action: string): Promise<void> {
    await this.page.goto(`/sprava/audit?typ=${encodeURIComponent(action)}`);
    await expect(this.entries.first()).toBeVisible();
  }

  // Row 1: the test id the application gives to a row of the log.
  get entries(): Locator {
    return this.page.getByTestId('audit-row');
  }

  // The list runs from the newest entry down, so the first row is the newest (the meaning of "first" is the order of the log).
  get newestEntry(): Locator {
    return this.entries.first();
  }
}
