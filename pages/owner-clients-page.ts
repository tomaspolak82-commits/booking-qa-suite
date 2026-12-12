// The list of the clients of the card file (/sprava/klienti) as the owner sees it after the login (spec M-6/AK3, AK9). Texts are from
// app_src/src/texts/cs.ts (texts.admin.clients, texts.admin.nav). The card of one client is in owner-client-card-page.ts.
// Every locator here means "the visible one": with Cache Components a page the owner came from stays in the DOM, hidden (see owner-admin-page.ts).
import type { Locator, Page } from '@playwright/test';

export class OwnerClientsPage {
  constructor(private readonly page: Page) {}

  async open(): Promise<void> {
    await this.page.goto('/sprava/klienti');
  }

  // Row 2: the link "Klienti" in the navigation "Správa" (texts.admin.nav.clients), as the owner opens the list from the menu.
  get navigationLink(): Locator {
    return this.page.getByRole('navigation', { name: 'Správa', exact: true }).getByRole('link', { name: 'Klienti', exact: true });
  }

  async openFromNavigation(): Promise<void> {
    await this.navigationLink.click();
  }

  // Row 1: the app's own test id of the list; empty while the card file has no client (then the page shows a sentence instead).
  get list(): Locator {
    return this.page.getByTestId('client-list').filter({ visible: true });
  }

  get rows(): Locator {
    return this.list.getByRole('listitem');
  }

  // The rows whose text holds `prefix`: the unique beginning of the names the test wrote, so cards of other tests stay out of it.
  rowsWithPrefix(prefix: string): Locator {
    return this.rows.filter({ hasText: prefix });
  }

  // The row of one client, found by the exact name in its link.
  rowOf(name: string): Locator {
    return this.rows.filter({ has: this.page.getByRole('link', { name, exact: true }) });
  }

  nameLink(name: string): Locator {
    return this.rowOf(name).getByRole('link', { name, exact: true });
  }

  async openCardOf(name: string): Promise<void> {
    await this.nameLink(name).click();
  }

  // Row 4: the introduction of the list, a paragraph without role; the text is passed in by the test (data/client-texts.ts).
  intro(text: string): Locator {
    return this.page.getByText(text, { exact: true }).filter({ visible: true });
  }

  // --- what must not be on the list (spec M-6/AK2, AK3: no creating, no search, no paging) ---

  // Any control that fills in or sends something: a button, a text field, a search field, a form.
  get buttons(): Locator {
    return this.page.getByRole('button').filter({ visible: true });
  }

  get textFields(): Locator {
    return this.page.getByRole('textbox').filter({ visible: true });
  }

  get searchFields(): Locator {
    return this.page.getByRole('searchbox').filter({ visible: true });
  }

  // A button or a link that would create a client ("Nový klient", "Založit klienta", "Přidat klienta" ...).
  get creatingControls(): Locator {
    const creating = /(založit|přidat|vytvořit|nový|nového|nová)\s.*klient/i;
    return this.page.getByRole('button', { name: creating }).or(this.page.getByRole('link', { name: creating })).filter({ visible: true });
  }

  // The links to another page of a paged list, in the wording of the audit (texts.audit.older, texts.audit.newer).
  get pagingLinks(): Locator {
    return this.page.getByRole('link', { name: /^(Starší záznamy|Novější záznamy|Další|Předchozí)/ }).filter({ visible: true });
  }
}
