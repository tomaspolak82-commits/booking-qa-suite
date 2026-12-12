// The list of the audit narrowed to one client (/sprava/audit?klient=<id>, link "Historie klienta v auditu" on the card): the entries of its
// card and notes and of the bookings assigned to it (spec L-3/AK2, M-6/AK9). The filter itself belongs to the batch US-18; here it only
// finds the entries of one client. Texts are from app_src/src/texts/cs.ts (texts.audit).
import type { Locator, Page } from '@playwright/test';

export class OwnerClientAuditPage {
  constructor(private readonly page: Page) {}

  async open(clientId: string): Promise<void> {
    await this.page.goto(`/sprava/audit?klient=${clientId}`);
  }

  // Row 1: the app's own test id of one entry.
  get rows(): Locator {
    return this.page.getByTestId('audit-row').filter({ visible: true });
  }

  // The entries of one action, found by the Czech text of the action in the column "Co" (texts.audit.actions).
  rowsOf(actionText: string): Locator {
    return this.rows.filter({ hasText: actionText });
  }

  // The link to the card in an entry (the name of the client); there is none once the client is deleted.
  cardLinkIn(row: Locator, name: string): Locator {
    return row.getByRole('link', { name, exact: true });
  }
}
