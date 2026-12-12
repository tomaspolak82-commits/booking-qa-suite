// Copies of a captured booking request (support/replay.ts) for the batches that send the same form for another day and time
// from outside the browser, one client per copy (docs/test-cases/US-03-lhuty-pro-rezervaci.md, "Postup B").
import { randomUUID } from 'node:crypto';
import type { APIRequestContext } from '@playwright/test';
import { solvedAltcha } from './altcha';
import type { TestBookings } from './bookings';
import { newClient } from './clients';
import { expect } from './fixtures';
import { savedMarkers, type Answer, type CapturedSubmission } from './replay';

export type SentCopy = { client: { name: string; phone: string }; isoDay: string; time: string; answer: Answer };

export class BookingCopies {
  constructor(
    private readonly request: APIRequestContext,
    private readonly captured: CapturedSubmission,
    private readonly bookings: TestBookings,
    private readonly serviceName: string,
  ) {}

  // The value of a field of the kept request (every copy carries it unchanged unless send() replaces it), or undefined.
  capturedField(name: string): string | undefined {
    return this.captured.fieldValue(name);
  }

  // Sends the captured request for another day and time with a client of its own (name registered for cleanup before the send).
  // The ALTCHA solution is worked out here, so the test sets the server clock first and the solution belongs to that time.
  async send(isoDay: string, time: string): Promise<SentCopy> {
    const client = newClient(this.bookings);
    const altcha = await solvedAltcha(this.request);
    const answer = await this.captured
      .withFields({ date: isoDay, time, formToken: randomUUID(), altcha, name: client.name, phone: client.phone })
      .send(this.request);
    return { client, isoDay, time, answer };
  }

  // What the answer says: "saved" (the state and all four values of the summary), or "refused CODE" (the state "error" and the
  // code of the error). The test compares it with what the acceptance criterion requires, in its own line, so a saved booking
  // and a refusal with another code are both a failure of the test. An answer that is not an HTTP 200 is a failure too; an
  // answer that is neither saved nor refused cannot be read at all and is BLOKOVÁNO.
  verdict(sent: SentCopy): string {
    const what = `the copy for ${sent.isoDay} ${sent.time}`;
    const beginning = sent.answer.text.slice(0, 200);
    expect(sent.answer.status, `${what} was answered with HTTP ${sent.answer.status}: ${beginning}`).toBe(200);
    const text = sent.answer.text;
    const saved = savedMarkers({ service: this.serviceName, name: sent.client.name, phone: sent.client.phone }).every((marker) => text.includes(marker));
    if (saved) return 'saved';
    const error = text.includes('"status":"error"') ? /"code":"([A-Z_]+)"/.exec(text) : null;
    expect(error !== null || text.includes('"status":"saved"'), `BLOKOVÁNO: the answer to ${what} is neither saved nor refused: ${beginning}`).toBe(true);
    return error ? `refused ${error[1]}` : `saved, but the summary differs: ${beginning}`;
  }
}
