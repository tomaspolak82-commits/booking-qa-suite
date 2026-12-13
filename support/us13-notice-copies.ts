// Copies of the requests of the owner's form of blocks, sent from outside the browser (TC-13-22). The request of a click is the one the
// answer was given to (pages/us13-reply.ts, OwnerReply.request); the copy keeps the address, the headers (next-action, origin, content-type
// with its boundary, the cookie of the login) and the body, and may replace the value of fields the body carries (support/replay.ts).
// Nothing here is a locator and nothing asserts.
import type { Page } from '@playwright/test';
import { OwnerReply } from '../pages/us13-reply';
import { CapturedSubmission } from './replay';

// The request of the click that got this answer, as a copy ready to be changed. An answer without a request of the browser is a fault of the test.
export async function captureOf(reply: OwnerReply, clientAddress: string): Promise<CapturedSubmission> {
  if (!reply.request) throw new Error('the answer belongs to a copy of a request, there is no request of the browser to capture');
  return CapturedSubmission.of(reply.request, clientAddress);
}

// The copy sent through the request context of the page (it carries the login); the answer is read like the answer to a click.
export async function sendCopy(copy: CapturedSubmission, page: Page): Promise<OwnerReply> {
  return OwnerReply.ofCopy(await copy.send(page.context().request));
}
