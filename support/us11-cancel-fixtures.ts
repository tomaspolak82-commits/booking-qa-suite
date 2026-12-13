// Fixture of the batch US-11 "hromadné zrušení" on top of support/fixtures.ts (the same `test` and `expect`, with one more fixture):
// - cancel: what every test of the batch starts with (docs/test-cases/US-11-hromadne-zruseni.md, "Společné"): the page of cancelling, the data of
//   the test with its cleanup, the owner logged in, the clock of the server at 12:00 of today in Prague and a service of 60 minutes.
// It is torn down before the fixtures it depends on (the bookings go before their service), also when the test fails: the triggers and the rules
// of the test are removed first, then the rows (support/us11-cancel-data.ts).
import type { APIRequestContext, Page, Request } from '@playwright/test';
import { SERVICE_A } from '../data/us11-cancel';
import { CancelRangePage } from '../pages/us11-cancel-page';
import { CancelSecondTab } from '../pages/us11-cancel-second-tab';
import { clientAddressOf } from './audit';
import { dayFromToday, pragueInstant } from './dates';
import { expect, type ServerClock, test as base } from './fixtures';
import type { TestOwner } from './owner';
import { signInOwner } from './overview-session';
import { type PreparedService, type TestServices, uniqueName } from './services';
import { CancelData } from './us11-cancel-data';
import { CancelCopy } from './us11-cancel-reply';

export { expect };

type SessionEnv = {
  testOwner: TestOwner;
  ownerPassword: string;
  serverClock: ServerClock;
  testServices: TestServices;
  clientAddress: string;
};

export class CancelSession {
  readonly cancelPage: CancelRangePage;

  constructor(
    readonly data: CancelData,
    private readonly page: Page,
    private readonly env: SessionEnv,
  ) {
    this.cancelPage = new CancelRangePage(page);
  }

  // The start of a test: the block of days must be empty (BLOKOVÁNO otherwise, before anything is written), a service "A" of the test, the owner
  // logged in (the login is judged by the clock of the database) and then the clock of the server at 12:00 of today in Prague. The first
  // and the last day are the union of everything the test sends and writes.
  async start(firstIso: string, lastIso: string): Promise<PreparedService> {
    await this.data.requireNoBookingsInRange(firstIso, lastIso);
    const service = await this.env.testServices.create({ name: uniqueName('QA Hromadne sluzba A'), ...SERVICE_A });
    await signInOwner(this.page, this.env.ownerPassword, this.env.testOwner);
    await this.env.serverClock.set(pragueInstant(dayFromToday(0).iso, '12:00'));
    return service;
  }

  // The page of cancelling, opened.
  async openPage(): Promise<CancelRangePage> {
    await this.cancelPage.open();
    return this.cancelPage;
  }

  // A second tab of the same owner (same cookies, same client address) with the page of cancelling and the detail of a booking.
  async openSecondTab(): Promise<{ cancelPage: CancelRangePage; detail: CancelSecondTab }> {
    const second = await this.page.context().newPage();
    return { cancelPage: new CancelRangePage(second), detail: new CancelSecondTab(second) };
  }

  // The request of a click of the form, kept for copies; the copies are sent from outside the browser through `api`.
  async copyOf(request: Request): Promise<CancelCopy> {
    return CancelCopy.of(request, this.env.clientAddress);
  }

  // The request context of the page: it carries the cookie of the login.
  get api(): APIRequestContext {
    return this.page.context().request;
  }
}

export const test = base.extend<{ cancel: CancelSession }>({
  cancel: async ({ page, db, testDatabaseUrl, testServices, testBookings, testOwner, ownerPassword, serverClock, extraHTTPHeaders }, use) => {
    void testBookings;
    const data = new CancelData(db, testDatabaseUrl);
    await use(new CancelSession(data, page, { testOwner, ownerPassword, serverClock, testServices, clientAddress: clientAddressOf(extraHTTPHeaders) }));
    await data.removeAll();
  },
});
