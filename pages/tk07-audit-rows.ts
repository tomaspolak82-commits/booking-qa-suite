// The audit list as TC-07-83 reads it: the record of one booking, found by the name of the booking (the log is never emptied, so the test
// looks only for its own), and the frame (role region, tabindex 0) in which the wide list scrolls. Texts: app_src/src/texts/cs.ts, texts.audit.
import type { Locator, Page } from '@playwright/test';

export class Tk07AuditRows {
  constructor(private readonly page: Page) {}

  async open(bookingId: string): Promise<void> {
    await this.page.goto(`/sprava/audit?rezervace=${bookingId}`);
  }

  // The record of the booking: row 1 (the test id of the app), narrowed by the name of the booking that the row names as a link.
  rowOf(customerName: string): Locator {
    return this.page.getByTestId('audit-row').filter({ hasText: customerName });
  }

  // The frame of the list: a region named "Auditní log" (the name starts with "Audit").
  get frame(): Locator {
    return this.page.getByRole('region', { name: /^Audit/ });
  }

  // The width of the content of the frame against the width of the frame itself, and how it may scroll.
  async frameScroll(): Promise<{ contentWidth: number; frameWidth: number; overflowX: string }> {
    return this.frame.evaluate((element) => ({
      contentWidth: element.scrollWidth,
      frameWidth: element.clientWidth,
      overflowX: getComputedStyle(element).overflowX,
    }));
  }
}
