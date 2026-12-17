// The first step of the batch TK-03 ("Pro automatizaci", "Odkud se bere formulář"): the client chooses "U nás", the service and
// the day, picks the first time, fills the form and clicks "Odeslat rezervaci". The sending is cancelled in the browser before it
// reaches the server, so nothing is saved and the solution the widget worked out stays unspent; the request is kept and the
// copies of it are sent from outside the browser (support/replay.ts, support/bot-check.ts). Only the page object is used for the page.
import type { APIRequestContext, Page } from '@playwright/test';
import { START_TIMES } from '../data/bot-check';
import { clientAddressOf } from '../support/audit';
import type { TestBookings } from '../support/bookings';
import { type BotCheckRows, FormCopies, type FormCopy } from '../support/bot-check';
import { newClient } from '../support/clients';
import { CapturedSubmission } from '../support/replay';
import { BookingPage } from './booking-page';

export async function captureFormCopies(
  env: {
    page: Page;
    request: APIRequestContext;
    extraHTTPHeaders: Record<string, string> | undefined;
    testBookings: TestBookings;
    botRows: BotCheckRows;
  },
  input: { serviceName: string; isoDay: string },
): Promise<{ copies: FormCopies; template: FormCopy; address: string }> {
  const client = newClient(env.testBookings);
  const booking = new BookingPage(env.page);
  // Registered before the page loads (booking-submission.ts, abortSubmissions)
  const cancelled = await booking.abortSubmissions();
  await booking.open();
  await booking.chooseOffer('U nás', input.serviceName, input.isoDay);
  const time = await booking.chooseFirstTime();
  // The test cases expect day D open from 08:00 and empty, so the first time offered is the first start of the day; another one
  // means the preparation is not what the batch needs.
  if (time !== START_TIMES[0]) throw new Error(`BLOKOVÁNO: the first time offered is ${time}, the batch expects ${START_TIMES[0]} on its empty day`);
  await booking.fillClient(client.name, client.phone);
  await booking.clickSubmit();
  const source = await cancelled.request;
  const address = clientAddressOf(env.extraHTTPHeaders);
  const captured = await CapturedSubmission.of(source, address);
  const copies = new FormCopies({ request: env.request, testBookings: env.testBookings, botRows: env.botRows }, captured, input.serviceName);
  return { copies, template: copies.asCaptured(client, time), address };
}
