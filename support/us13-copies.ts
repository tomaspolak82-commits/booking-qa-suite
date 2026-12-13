// A request of the owner's form of blocks sent again from outside the browser with other values (docs/test-cases/US-13-zapis-a-ucinek-blokace.md,
// TC-13-05 and TC-13-18). The copy keeps the address, the headers (next-action, origin, content-type with its boundary, the owner's cookie) and the
// body of the request the browser sent; only the named fields of the form change. The answer of the server is read like the answer to a click.
import type { APIRequestContext } from '@playwright/test';
import { OwnerReply } from '../pages/us13-reply';
import { CapturedSubmission } from './replay';

// The request of a click of the owner, taken for copying. A click without a request of the browser (the answer of a copy) cannot be copied.
export async function captureOf(reply: OwnerReply, clientAddress: string): Promise<CapturedSubmission> {
  if (!reply.request) throw new Error('BLOKOVÁNO: the answer has no request of the browser, so there is nothing to copy');
  return CapturedSubmission.of(reply.request, clientAddress);
}

export type BlockValues = { date: string; from: string; to: string };

// The copy of the captured request with the date and the times of the form replaced (a field the body does not carry is an error).
export function withBlock(captured: CapturedSubmission, values: BlockValues): CapturedSubmission {
  return captured.withFields(values);
}

// Sends the copy from outside the browser and reads the answer the way the answer to a click is read.
export async function sendCopy(copy: CapturedSubmission, request: APIRequestContext): Promise<OwnerReply> {
  return OwnerReply.ofCopy(await copy.send(request));
}
