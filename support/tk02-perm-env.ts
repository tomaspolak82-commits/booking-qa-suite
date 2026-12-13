// The common ground of the tests of TK-02-opravneni-spravy (docs/test-cases/TK-02-opravneni-spravy.md, "Pro automatizaci"): own days that
// nobody else uses, an own service, hourly places for bookings, the owner's session in the browser and the client of the requests.
// Nothing here asserts: the tests assert.
import type { Page } from '@playwright/test';
import { COOKIE_NAME } from '../data/tk02';
import { Tk02PermOwner } from '../pages/tk02-perm-owner';
import { clientAddressOf } from './audit';
import type { TestContact } from './contact';
import type { TestSettings } from './settings';
import { cookieHeaderOf, type Playwright } from './tk02-http';
import type { Booking, Service, Tk02Db, Tk02Records } from './tk02-records';

// Places of bookings on one day: two hours apart, so no pause rule of the application is touched (the service lasts one hour).
const HOURLY_PLACES: { from: string; to: string }[] = [
  { from: '09:00', to: '10:00' },
  { from: '11:00', to: '12:00' },
  { from: '13:00', to: '14:00' },
  { from: '15:00', to: '16:00' },
];

export type EnvFixtures = {
  page: Page;
  playwright: Playwright;
  baseURL: string | undefined;
  records: Tk02Records;
  tk02: Tk02Db;
  testSettings: TestSettings;
  testContact: TestContact;
};

export class PermEnv {
  readonly owner: Tk02PermOwner;
  private nextDay = 0;
  private placeDay: string | undefined;
  private placeIndex = HOURLY_PLACES.length;
  private session: { header: string; hash: string } | undefined;

  private constructor(
    readonly fixtures: EnvFixtures,
    readonly address: string,
    readonly service: Service,
    private readonly days: string[],
  ) {
    this.owner = new Tk02PermOwner(fixtures.page, address);
  }

  // `dayCount` own open weekdays (Monday to Friday, from 40 days ahead, 4 days apart); BLOKOVÁNO when foreign data is on them.
  // `headers` are the extraHTTPHeaders of the test: the requests of the test come from its own address (x-forwarded-for).
  static async start(fixtures: EnvFixtures, headers: Record<string, string> | undefined, dayCount: number): Promise<PermEnv> {
    const days = await fixtures.records.days(dayCount);
    const service = await fixtures.records.service();
    return new PermEnv(fixtures, clientAddressOf(headers), service, days);
  }

  get playwright(): Playwright {
    return this.fixtures.playwright;
  }

  get records(): Tk02Records {
    return this.fixtures.records;
  }

  get tk02(): Tk02Db {
    return this.fixtures.tk02;
  }

  // The next own day nobody has touched (a whole day for a block, a range or a manual booking). BLOKOVÁNO when the test asked for more days than it prepared.
  takeDay(): string {
    const day = this.days[this.nextDay];
    if (day === undefined) throw new Error(`BLOKOVÁNO: the test prepared ${this.days.length} days and asked for more`);
    this.nextDay += 1;
    return day;
  }

  // The next free place for a booking: one hour, two hours apart on an own day.
  private place(): { isoDay: string; from: string; to: string } {
    if (this.placeDay === undefined || this.placeIndex >= HOURLY_PLACES.length) {
      this.placeDay = this.takeDay();
      this.placeIndex = 0;
    }
    const place = HOURLY_PLACES[this.placeIndex];
    this.placeIndex += 1;
    return { isoDay: this.placeDay, ...place };
  }

  // A booking of the test with invented data on a free place (or on the given day and hours).
  booking(status: 'pending' | 'confirmed' | 'cancelled', where?: { isoDay: string; from: string; to: string }): Promise<Booking> {
    return this.records.booking({ service: this.service, ...(where ?? this.place()), status });
  }

  // The address of the application ("http://127.0.0.1:3100"), for requests made outside the browser.
  get appUrl(): string {
    const baseURL = this.fixtures.baseURL;
    if (baseURL === undefined) throw new Error('BLOKOVÁNO: the base URL of the application is not set');
    return baseURL;
  }

  // The Cookie header of the valid session of the test; the test must have called signIn() first.
  get valid(): string {
    if (this.session === undefined) throw new Error('the test asked for the valid session before signIn()');
    return this.session.header;
  }

  get sessionHash(): string {
    if (this.session === undefined) throw new Error('the test asked for the valid session before signIn()');
    return this.session.hash;
  }

  // The session of the owner for the test: valid for an hour, its cookie put into the browser; the administration must show.
  async signIn(): Promise<void> {
    const session = await this.records.validSession();
    // Chromium's CDP requires an https URL to accept a Secure __Host- cookie, while 127.0.0.1 still receives it over http.
    const cookieUrl = this.appUrl.replace(/^http:/, 'https:');
    await this.fixtures.page.context().addCookies([{ name: COOKIE_NAME, value: session.cookie, url: cookieUrl, httpOnly: true, secure: true, sameSite: 'Lax' }]);
    this.session = { header: cookieHeaderOf(session.cookie), hash: session.hash };
    await this.owner.requireLoggedIn();
  }
}
