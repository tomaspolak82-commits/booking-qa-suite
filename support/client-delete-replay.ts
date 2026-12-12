// The two sendings of the form "Smazat klienta" that a test replays to the server for a client that has a booking (the card of such a client
// has no button for it): captured from the card of a helper client without bookings, never completed in the browser, and sent again with
// the number of the tested client (docs/test-cases/US-17-poznamky-a-smazani-klienta.md, TC-17-63 and TC-17-64, "Pro automatizaci"; the way of
// capturing is the one of support/replay.ts used by US-05, US-10 and US-16).
//  - withoutConfirm: the first click "Smazat klienta" (fields: clientId);
//  - withConfirm: the second click "Smazat natrvalo" (fields: clientId and confirm), taken after the real first click showed the question.
import type { Page } from '@playwright/test';
import { SubmissionTraffic } from '../pages/booking-submission';
import { OwnerClientCardPage } from '../pages/owner-client-card-page';
import { CapturedSubmission } from './replay';

export type CapturedDeletions = { withoutConfirm: CapturedSubmission; withConfirm: CapturedSubmission };

// `clientAddress` is the x-forwarded-for of the test (fixtures.ts, extraHTTPHeaders). The helper client has no booking and no note.
export async function captureDeleteSubmissions(page: Page, helperClientId: string, clientAddress: string): Promise<CapturedDeletions> {
  const first = await page.context().newPage();
  const second = await page.context().newPage();
  try {
    // First sending: the browser's request is cancelled before it reaches the server, nothing is asked or deleted
    const firstCard = new OwnerClientCardPage(first);
    await firstCard.open(helperClientId);
    const cancelledFirst = await new SubmissionTraffic(first).abortSubmissions();
    await firstCard.deleteButton.click();
    const withoutConfirm = await CapturedSubmission.of(await cancelledFirst.request, clientAddress);

    // Second sending: the real first click shows the question; then the click "Smazat natrvalo" is cancelled in the browser
    const secondCard = new OwnerClientCardPage(second);
    await secondCard.open(helperClientId);
    await secondCard.askToDelete();
    await secondCard.deleteForGoodButton.waitFor();
    const cancelledSecond = await new SubmissionTraffic(second).abortSubmissions();
    await secondCard.deleteForGoodButton.click();
    const withConfirm = await CapturedSubmission.of(await cancelledSecond.request, clientAddress);
    return { withoutConfirm, withConfirm };
  } finally {
    await first.close();
    await second.close();
  }
}

// The fingerprint of the question from the answer of the server (the value of the field "fingerprint" of the state "confirm").
export function fingerprintIn(answerText: string): string {
  const key = '"fingerprint":';
  const keyAt = answerText.indexOf(key);
  if (keyAt < 0) throw new Error('the answer carries no fingerprint');
  // The value is a JSON string: from its opening quote to the first closing quote that no backslash escapes.
  const start = keyAt + key.length;
  if (answerText[start] !== '"') throw new Error('the fingerprint in the answer is not a text');
  let end = start + 1;
  while (end < answerText.length && answerText[end] !== '"') end += answerText[end] === '\\' ? 2 : 1;
  if (end >= answerText.length) throw new Error('the fingerprint in the answer has no end');
  return JSON.parse(answerText.slice(start, end + 1)) as string;
}
