// The pages of the administration that TK-07 walks through (the list is common to TC-07-63, 66, 67, 69, 79, 82, 87), and the pages of the client.
// Every page is opened by a full load and is "ready" when what the server renders after the login is on the screen (not a fixed wait).
// The only place with these locators (plan, section 2).
import type { Locator, Page } from '@playwright/test';
import { expect } from '../support/fixtures';

export type AdminPageName =
  | 'week'
  | 'day'
  | 'manual'
  | 'detail'
  | 'blocks'
  | 'cancel-days'
  | 'clients'
  | 'card'
  | 'audit'
  | 'services'
  | 'settings';

export type AdminTarget = { bookingId?: string; cardId?: string; isoDay?: string };

export class Tk07Pages {
  constructor(private readonly page: Page) {}

  // The whole page, for a check that a text is somewhere on it (the long name of a client, TC-07-84).
  get body(): Locator {
    return this.page.locator('body');
  }

  pathOf(name: AdminPageName, target: AdminTarget = {}): string {
    const need = (value: string | undefined, what: string): string => {
      if (value === undefined) throw new Error(`the page "${name}" needs ${what}`);
      return value;
    };
    switch (name) {
      case 'week':
        return '/sprava';
      case 'day':
        return `/sprava?pohled=den&den=${need(target.isoDay, 'a day')}`;
      case 'manual':
        return '/sprava/rezervace/nova';
      case 'detail':
        return `/sprava/rezervace/${need(target.bookingId, 'a booking')}`;
      case 'blocks':
        return '/sprava/blokace';
      case 'cancel-days':
        return '/sprava/zrusit-dny';
      case 'clients':
        return '/sprava/klienti';
      case 'card':
        return `/sprava/klienti/${need(target.cardId, 'a card')}`;
      case 'audit':
        return '/sprava/audit';
      case 'services':
        return '/sprava/sluzby';
      case 'settings':
        return '/sprava/nastaveni';
    }
  }

  // What proves the page is drawn (row 1 test ids of the app, row 2 headings and roles).
  private readyOf(name: AdminPageName): Locator {
    const heading = (text: string): Locator => this.page.getByRole('heading', { name: text, level: 1, exact: true });
    switch (name) {
      case 'week':
        return this.page.getByTestId('overview-day').first();
      case 'day':
        return this.page.getByTestId('overview-day').first();
      case 'manual':
        return this.page.getByRole('form', { name: 'Zapsat rezervaci', exact: true });
      case 'detail':
        return this.page.getByTestId('booking-detail');
      case 'blocks':
        return this.page.getByRole('button', { name: 'Zablokovat', exact: true });
      case 'cancel-days':
        return this.page.getByRole('form', { name: 'Zrušit rezervace ve dnech', exact: true });
      case 'clients':
        return this.page.getByTestId('client-list');
      case 'card':
        return this.page.getByTestId('client-heading');
      case 'audit':
        return this.page.getByTestId('audit-row').first();
      case 'services':
        return this.page.getByTestId('managed-service').first();
      case 'settings':
        return this.page.getByRole('heading', { name: 'Pracovní doba', exact: true });
    }
  }

  // Opens the page by a full load and waits until it is drawn.
  async open(name: AdminPageName, target: AdminTarget = {}): Promise<void> {
    await this.page.goto(this.pathOf(name, target));
    await expect(this.readyOf(name)).toBeVisible();
  }

  // --- the pages of the client ---

  // The page "Stránka nenalezena" of an address that does not exist.
  async openNotFound(path: string): Promise<void> {
    await this.page.goto(path);
    await expect(this.page.getByRole('heading', { name: 'Stránka nenalezena', level: 1, exact: true })).toBeVisible();
  }

  // The home page of the client with the service, the day and (when given) the place in the address.
  async openHome(serviceId: string, isoDay: string, place?: 'studio' | 'client_home'): Promise<void> {
    const query = `sluzba=${serviceId}&den=${isoDay}${place ? `&misto=${place}` : ''}`;
    await this.page.goto(`/?${query}`);
    await expect(this.page.getByRole('heading', { name: 'Objednat masáž', exact: true })).toBeVisible();
    if (place) await expect(this.page.getByRole('form', { name: 'Objednat masáž', exact: true })).toBeVisible();
  }
}

export const ADMIN_PAGE_LABELS: Record<AdminPageName, string> = {
  week: 'přehled týdne',
  day: 'přehled dne D',
  manual: 'Zapsat rezervaci',
  detail: 'detail rezervace',
  blocks: 'Blokace',
  'cancel-days': 'Zrušit dny',
  clients: 'Klienti',
  card: 'karta klienta',
  audit: 'Audit',
  services: 'Služby',
  settings: 'Nastavení',
};
