// A booking made in the browser, with its request kept: the first send of the batches that then send a copy of the request from
// outside the browser with another day or time (docs/test-cases/US-02-pracovni-doba-a-soukromi.md, "Odeslání mimo
// prohlížeč"). The real widget of the check against robots solves the first send; the copy gets a solution worked out in Node.
import type { Page } from '@playwright/test';
import { expect } from '../support/fixtures';
import { answerTextOf, asReadFromBrowser, CapturedSubmission, savedMarkers, type SavedSummary } from '../support/replay';
import { BookingOffer, type PlaceLabel } from './booking-offer';
import { BookingPage } from './booking-page';

// On the home page that is already open: chooses "U nás", the service, the day and the time, fills the client and sends the
// form. Returns the captured request and the summary the confirmation shows. The answer of the server to this first send must
// carry the state "saved" and all four values of the summary (the shape the copies are judged by); when it does not read like
// that, the result is BLOKOVÁNO (the test then proves nothing about the copies).
// The place is "U nás" unless the input names another one; `address` is typed into the form when it is given (the place
// "U vás doma" needs one, batch US-03 TC-03-23).
export async function bookInBrowser(
  page: Page,
  input: { serviceName: string; isoDay: string; time: string; client: { name: string; phone: string }; clientAddress: string; place?: PlaceLabel; address?: string },
): Promise<{ captured: CapturedSubmission; summary: SavedSummary }> {
  const booking = new BookingPage(page);
  const offer = new BookingOffer(page);
  await offer.showOffer(input.place ?? 'U nás', input.serviceName, input.isoDay);
  await offer.chooseTime(input.time);
  await booking.fillClient(input.client.name, input.client.phone);
  if (input.address !== undefined) await booking.fillAddress(input.address);
  const sentRequest = await booking.submitCapturingRequest();
  await expect(booking.confirmationHeading).toBeVisible();
  const captured = await CapturedSubmission.of(sentRequest, input.clientAddress);
  const summary = await booking.confirmationSummary();
  const firstAnswer = await answerTextOf(sentRequest);
  for (const marker of savedMarkers(summary)) {
    expect(firstAnswer, `BLOKOVÁNO: the first answer does not carry ${marker}`).toContain(asReadFromBrowser(marker));
  }
  return { captured, summary };
}
