// The public forms of the batch "Ochrana formulářů" of TK-02 (docs/test-cases/TK-02-ochrana-formularu.md): the booking form and the login
// form, each sent for real in the browser with its request kept, so a copy of it is sent later from outside the browser with a foreign
// Origin. Only page objects are used for the pages; the copies are in support/tk02-http.ts.
import type { Page } from '@playwright/test';
import { expect } from '../support/fixtures';
import { answerTextOf } from '../support/replay';
import { Copy } from '../support/tk02-http';
import { BookingOffer } from './booking-offer';
import { BookingPage } from './booking-page';
import { isSubmission } from './booking-submission';
import { OwnerLoginPage } from './owner-login-page';

export class FormsClientBooking {
  private readonly booking: BookingPage;
  private readonly offer: BookingOffer;

  // `address` is the x-forwarded-for of the test (fixtures.ts, extraHTTPHeaders).
  constructor(
    page: Page,
    private readonly address: string,
  ) {
    this.booking = new BookingPage(page);
    this.offer = new BookingOffer(page);
  }

  // Opens the home page, chooses "U nás", the service and the day, and returns the times on offer in the order of the page.
  async showOffer(serviceName: string, isoDay: string): Promise<string[]> {
    await this.booking.open();
    await this.booking.showOffer('U nás', serviceName, isoDay);
    return this.offer.offeredTimes();
  }

  // Chooses the time, fills the client and sends the form for real; returns when the confirmation is on the page. The copy is made of the
  // request of this sending; `answerText` is the answer of the server to it (ASCII markers like "status":"saved" are read from it as they are).
  async send(time: string, client: { name: string; phone: string }): Promise<{ copy: Copy; answerText: string }> {
    await this.offer.chooseTime(time);
    await this.booking.fillClient(client.name, client.phone);
    const request = await this.booking.submitCapturingRequest();
    await expect(this.booking.confirmationHeading).toBeVisible();
    return { copy: await Copy.of(request, this.address), answerText: await answerTextOf(request) };
  }
}

export class FormsLogin {
  private readonly login: OwnerLoginPage;

  constructor(
    private readonly page: Page,
    private readonly address: string,
  ) {
    this.login = new OwnerLoginPage(page);
  }

  async open(): Promise<void> {
    await this.login.open();
    await this.login.expectFormShown();
  }

  // A real sending with a wrong password: the browser shows "Nesprávné heslo." and the attempt is written; the request is kept.
  async sendWrongPassword(password: string): Promise<Copy> {
    await this.login.passwordField.fill(password);
    const sent = this.page.waitForRequest(isSubmission);
    await this.login.loginButton.click();
    const copy = await Copy.of(await sent, this.address);
    await expect(this.login.wrongPasswordAlert).toBeVisible();
    return copy;
  }

  async expectFormShown(): Promise<void> {
    await this.login.expectFormShown();
  }
}
