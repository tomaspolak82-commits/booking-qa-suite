// The client's side of the batch US-04-mrizka-zacatku: shows the offer (an empty offer is an empty list, not a timeout), chooses a
// time (also one the offer does not hold), checks the form before the send (the day it will send, the time chosen, no old
// message), sends and judges the answer. It adds no locator of its own; it joins what BookingPage and BookingOffer offer
// (docs/test-cases/US-04-mrizka-zacatku.md, "Podvržený čas", "Odpověď serverové akce" and "Co dokazuje odmítnutí").
// The two whole procedures of a send are here too: sendRefused (the proof of a refusal: HTTP 200, no row, the alert) and
// sendAccepted (HTTP 200, the confirmation, exactly one pending row at the studio with the day, the start and the end).
// Checks of the offer and of the length of a row stay in the tests.
import type { Page } from '@playwright/test';
import { NO_FREE_TIME_TEXT, errorAlertText, type ERROR_TEXT } from '../data/booking-data';
import type { StoredBooking, TestBookings } from '../support/bookings';
import { expect } from '../support/fixtures';
import { refusedMarkers } from '../support/replay';
import { GapClient, STUDIO, type GapClientData } from './booking-gaps';
import { isSubmission } from './booking-submission';

export type Reply = { status: number; body: string };

export class GridClient {
  private readonly gap: GapClient;

  constructor(
    private readonly page: Page,
    private readonly bookings: TestBookings,
    private readonly ownerPhone: string,
  ) {
    this.gap = new GapClient(page, bookings, ownerPhone);
  }

  // A new load of the home page and of the offer for "U nás", the service and the day (no old message, no old form). Returns the
  // times on offer in the order of the page; a day without any time is an empty list, so the comparison in the test fails visibly.
  async showOffer(serviceName: string, isoDay: string): Promise<string[]> {
    await this.gap.booking.open();
    await this.gap.offer.showOffer(STUDIO, serviceName, isoDay);
    await this.gap.offer.timeGroup.or(this.gap.offer.noFreeTimeSentence(NO_FREE_TIME_TEXT)).waitFor();
    if ((await this.gap.offer.timeGroup.count()) === 0) return [];
    return this.gap.offer.offeredTimes();
  }

  // The offer is the one for this day: the select "Den" shows it and the hidden field "date" of the form sends it. The page replaces
  // a day it does not offer with the first offered one (api.ts:144), so a wrong day would show here.
  async expectOfferFor(isoDay: string): Promise<void> {
    expect(await this.gap.offer.selectedDay()).toBe(isoDay);
    await expect(this.gap.offer.formDateField).toHaveValue(isoDay);
  }

  // Chooses the time (`forged`: the radio is added first, the offer does not hold it), fills the client and checks the form before
  // the send: the day it will send, the time chosen and no message of an earlier send on the page. A time that the page does
  // offer after all is chosen as it is, not added a second time: the answer of the server then decides, and the test's own checks
  // of the refusal (no row, the alert) show a send that was wrongly accepted.
  async fill(time: string, client: GapClientData, isoDay: string, options: { forged?: boolean } = {}): Promise<void> {
    const alreadyOffered = options.forged === true && (await this.gap.offer.timeOption(time).count()) > 0;
    await this.gap.fill(time, client, { forged: options.forged === true && !alreadyOffered });
    await expect(this.gap.offer.formDateField).toHaveValue(isoDay);
    await expect(this.gap.booking.selectedTimeOption).toHaveValue(time);
    await expect(this.gap.booking.pageErrorAlert).toHaveCount(0);
  }

  // Clicks "Odeslat rezervaci" and returns the answer of the server to this very click (status and text), after the page shows it.
  // The wait for the answer starts before the click.
  async send(): Promise<Reply> {
    const answered = this.page.waitForResponse((response) => isSubmission(response.request()));
    await this.gap.booking.submitAndWaitForReply();
    const response = await answered;
    return { status: response.status(), body: (await response.body()).toString('utf8') };
  }

  // The send was refused with this code: the alert with the whole text (text of the code, the call and the owner's phone), the
  // answer of the server with the state "error" and the code, no confirmation. That no row of the client exists is the third
  // proof; the test checks it itself right after the send.
  async expectRefused(reply: Reply, code: keyof typeof ERROR_TEXT): Promise<void> {
    await expect(this.gap.booking.errorAlert).toHaveText(errorAlertText(code, this.ownerPhone));
    for (const marker of refusedMarkers(code)) expect(reply.body).toContain(marker);
    await expect(this.gap.booking.confirmation).toHaveCount(0);
  }

  // The send was accepted: the answer says "saved", the confirmation names the client, no alert anywhere on the page. The row is
  // checked by the test.
  async expectConfirmed(reply: Reply, client: GapClientData): Promise<void> {
    expect(reply.body).toContain('"status":"saved"');
    await expect(this.gap.booking.confirmation).toBeVisible();
    await expect(this.gap.booking.confirmationValue('Jméno')).toHaveText(client.name);
    await expect(this.gap.booking.pageErrorAlert).toHaveCount(0);
  }

  // The whole refused send of a time the offer does not hold: the time is added to the page and sent, the answer is HTTP 200, no
  // row of the client exists (the order of the proofs is the one of the test cases), and the alert, the markers of the answer
  // and the missing confirmation show the code. Call showOffer first (a new page after every refusal).
  async sendRefused(time: string, client: GapClientData, isoDay: string, code: keyof typeof ERROR_TEXT): Promise<void> {
    await this.fill(time, client, isoDay, { forged: true });
    const refused = await this.send();
    expect(refused.status).toBe(200);
    expect(await this.bookings.findByCustomerName(client.name)).toEqual([]);
    await this.expectRefused(refused, code);
  }

  // The whole accepted send of an offered time: HTTP 200, the confirmation with the client's name, and exactly one row of the
  // client: pending, at the studio, the day, the start (the time sent) and the end in Prague time. Returns the row.
  async sendAccepted(time: string, client: GapClientData, isoDay: string, endsAt: string): Promise<StoredBooking> {
    await this.fill(time, client, isoDay);
    const reply = await this.send();
    expect(reply.status).toBe(200);
    await this.expectConfirmed(reply, client);
    return this.gap.expectSaved(client, { isoDay, from: time, to: endsAt });
  }

  // The row lasted this many real minutes (from the instants of the start and of the end, not from the wall clock).
  async expectRealMinutes(row: StoredBooking, minutes: number): Promise<void> {
    const instants = await this.bookings.instantsOf(row.id);
    expect(instants.endsAtMs - instants.startsAtMs).toBe(minutes * 60_000);
  }
}
