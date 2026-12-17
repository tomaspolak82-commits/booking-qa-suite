// The first step of the simultaneous submissions of the batch TK-04 (docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md,
// "Zdroj požadavků"): the client chooses the place, the service and the day, picks the time, fills the form and clicks "Odeslat
// rezervaci". The sending is cancelled in the browser before it reaches the server, so nothing is saved and the solution the
// widget worked out stays unspent; the request is kept and the copies of it are sent from outside the browser
// (support/tk04-submission.ts). Only the page objects are used for the page.
import type { Page } from '@playwright/test';
import { clientAddressOf } from '../support/audit';
import type { TestBookings } from '../support/bookings';
import { newClient } from '../support/clients';
import { FormRequest } from '../support/tk04-submission';
import { BookingOffer, type PlaceLabel } from './booking-offer';
import { BookingPage } from './booking-page';

export async function captureForm(
  page: Page,
  env: { testBookings: TestBookings; extraHTTPHeaders: Record<string, string> | undefined },
  input: { place: PlaceLabel; serviceName: string; isoDay: string; time: string; address?: string },
): Promise<{ form: FormRequest; browserClientName: string }> {
  const booking = new BookingPage(page);
  const offer = new BookingOffer(page);
  const client = newClient(env.testBookings);
  // Registered before the page loads (booking-submission.ts, abortSubmissions)
  const cancelled = await booking.abortSubmissions();
  await booking.open();
  await booking.chooseOffer(input.place, input.serviceName, input.isoDay);
  await offer.chooseTime(input.time);
  await booking.fillClient(client.name, client.phone);
  if (input.address !== undefined) await booking.fillAddress(input.address);
  await booking.clickSubmit();
  const source = await cancelled.request;
  const form = await FormRequest.capture(source, clientAddressOf(env.extraHTTPHeaders));
  return { form, browserClientName: client.name };
}
