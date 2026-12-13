// The first step of the tests of the batches US-12 that work with copies of a request (vrstva API): the owner fills the form in the browser,
// the sending is cancelled before it reaches the server (nothing is saved) and its request is kept. Every copy has a client of its own
// (name and phone registered for cleanup before the send) and a new form number; the test changes only the fields it names
// (docs/test-cases/US-12-rucni-zapis-nove-rezervace.md, "Zachycení a kopie požadavku (vrstva API)").
import { randomUUID } from 'node:crypto';
import type { APIRequestContext, Page } from '@playwright/test';
import type { OwnerPlaceLabel } from '../pages/owner-bookings';
import { clientAddressOf } from './audit';
import { ActionCopy, type Reply } from './us12-copies';
import type { Us12Data } from './us12-data';
import { newWritten, type Start, type Written } from './us12-start';

export class OwnerCopies {
  constructor(
    private readonly captured: ActionCopy,
    private readonly api: APIRequestContext,
    private readonly us12: Us12Data,
    // The client who filled the form in the browser (its name and phone are in the captured request).
    readonly original: Written,
  ) {}

  // A client for one copy: a new unique name and phone, registered for cleanup.
  next(): Written {
    return newWritten(this.us12);
  }

  // The captured request as it was (the same form number and values): sending it again must not save a second booking.
  sendUnchanged(): Promise<Reply> {
    return this.captured.send(this.api);
  }

  // A copy for this client with a new form number; `changes` replaces the values of the named fields.
  send(client: Written, changes: Record<string, string> = {}): Promise<Reply> {
    return this.copyFor(client, changes).send(this.api);
  }

  copyFor(client: Written, changes: Record<string, string> = {}): ActionCopy {
    return this.captured.withFields({ name: client.name, phone: client.phone, formToken: randomUUID(), ...changes });
  }

  // The captured request itself, for a test that sends it together with another one.
  get copyOfCaptured(): ActionCopy {
    return this.captured;
  }
}

// The owner fills the form with a client of the test and the values given (service A of the start) and the sending is cancelled.
export async function captureOwnerForm(
  env: { page: Page; us12: Us12Data; extraHTTPHeaders: Record<string, string> | undefined },
  start: Start,
  values: { place: OwnerPlaceLabel; time: string; address?: string; note?: string },
): Promise<OwnerCopies> {
  const written = newWritten(env.us12);
  await start.form.open();
  await start.form.fill({ serviceName: start.service.name, isoDay: start.day.iso, ...values, ...written });
  const request = await start.form.captureWithoutSending();
  const captured = await ActionCopy.of(request, clientAddressOf(env.extraHTTPHeaders));
  return new OwnerCopies(captured, env.page.context().request, env.us12, written);
}
