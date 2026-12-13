// The first send of the booking form for the batch US-10, AK15 (docs/test-cases/US-10-smazani-rezervace.md, "ALTCHA (jen AK15)"): the client
// fills and sends the form in the browser with the real widget of ALTCHA, the request is kept, and further valid solutions are worked out in
// Node. Same technique as tests/us-05/booking-repeated-submission.spec.ts (support/replay.ts, support/altcha.ts). Nothing here is a locator.
// The solution of the first send is a spent one after the send; every copy the test sends gets its own new solution unless the test case
// says otherwise. The challenge of a solution lasts 10 minutes, so the test sends its copies within 5 minutes of the first send.
import type { APIRequestContext, Page } from '@playwright/test';
import { Us10ClientForm } from '../pages/us10-delete-client-form';
import { clientAddressOf, type TestAudit } from './audit';
import { solvedAltcha } from './altcha';
import type { TestBookings } from './bookings';
import type { BotCheckRows } from './bot-check';
import { expect } from './fixtures';
import { uniquePhone } from './phones';
import { CapturedSubmission } from './replay';
import { uniqueName, type PreparedService } from './services';

export type FirstSend = {
  captured: CapturedSubmission;
  name: string;
  phone: string;
  note: string;
  // The address of the client (x-forwarded-for of the test) and what its counter of saved bookings showed before the first send.
  address: string;
  submissionsBefore: number;
  // The moment of the first send (milliseconds since 1970), for requireYoungChallenge.
  sentAtMs: number;
};

// The client of the test sends the form "u nás" at 10:00 of the day, with a unique name, phone and note, and waits for the confirmation.
// The name is registered for cleanup before the send, the solution of the widget for the cleanup of the spent challenges.
export async function sendFirstForm(
  env: { page: Page; extraHTTPHeaders: Record<string, string> | undefined; testBookings: TestBookings; testAudit: TestAudit; botRows: BotCheckRows },
  input: { service: PreparedService; isoDay: string },
): Promise<FirstSend> {
  const name = uniqueName('QA Klient');
  const phone = uniquePhone();
  const note = uniqueName('QA Poznamka');
  env.testBookings.track(name);
  const address = clientAddressOf(env.extraHTTPHeaders);
  const submissionsBefore = await env.testAudit.submissionsFor(address);

  const form = new Us10ClientForm(env.page);
  await form.open();
  await form.chooseOffer('U nás', input.service.name, input.isoDay);
  await form.chooseTime('10:00');
  await form.fillClient(name, phone);
  await form.fillNote(note);
  const sentRequest = await form.submitCapturingRequest();
  const sentAtMs = Date.now();
  await expect(form.confirmationHeading).toBeVisible();

  const captured = await CapturedSubmission.of(sentRequest, address);
  const widgetSolution = captured.fieldValue('altcha');
  if (widgetSolution === undefined || widgetSolution === '') throw new Error('BLOKOVÁNO: the request of the first send carries no solution of ALTCHA, so its copies would say nothing');
  env.botRows.trackChallengeOf(widgetSolution);
  return { captured, name, phone, note, address, submissionsBefore, sentAtMs };
}

// A new valid solution of ALTCHA (worked out in Node on the real clock); its challenge is registered for the cleanup of the spent ones.
export async function newSolution(request: APIRequestContext, botRows: BotCheckRows): Promise<string> {
  const altcha = await solvedAltcha(request);
  botRows.trackChallengeOf(altcha);
  return altcha;
}
