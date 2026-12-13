// The answer of the server to a submission of the owner's form of blocks, read from the network (the state the action returned).
// Nothing here is a locator: it works on the answer, not on the page (docs/test-cases/US-13-zapis-a-ucinek-blokace.md, "Společné").
// The body is a stream of numbered rows; the first row points ("a":"$@<n>") to the row with the value the action returned.
// Names and phones of affected bookings are ASCII in the tests, so the diacritics read badly from the browser do not matter
// (docs/decisions.md, "Odpověď serverové akce čtená z prohlížeče").
import type { Request, Response } from '@playwright/test';
import { SubmittedForm } from './booking-submission';

const KNOWN_STATES = ['saved', 'confirm', 'error', 'idle'];

export type OwnerState = {
  status: string;
  code: string | undefined;
  // The fingerprint of the confirmation, as the text the form sends back (unescaped); only in the state "confirm".
  fingerprint: string | undefined;
  // Names and phones of the affected bookings, in the order of the list.
  names: string[];
  phones: string[];
};

// The text values of a key in the row: `"key":"…"` with the escapes of JSON, unescaped. (Built from a string, so the pattern has no
// bare quotes in it for the lint of the suite, which reads the source line by line.)
function valuesOf(line: string, key: string): string[] {
  const pattern = new RegExp(`"${key}":"((?:[^"\\\\]|\\\\.)*)"`, 'g');
  return Array.from(line.matchAll(pattern), (found) => JSON.parse(`"${found[1]}"`) as string);
}

// A body that carries none of the known states cannot be read: BLOKOVÁNO, not a failure of the application.
export function readOwnerState(body: string): OwnerState {
  const pointer = /"a":"\$@(\w+)"/.exec(body);
  if (!pointer) throw new Error(`BLOKOVÁNO: the answer has no pointer to the returned value; body starts: ${JSON.stringify(body.slice(0, 200))}`);
  const row = new RegExp(`^${pointer[1]}:(.*)$`, 'm').exec(body);
  const line = row ? row[1] : '';
  const status = /^\{"status":"(\w+)"/.exec(line)?.[1];
  if (status === undefined || !KNOWN_STATES.includes(status)) {
    throw new Error(`BLOKOVÁNO: the shape of the answer is not recognised (no state saved, confirm, error or idle); row starts: ${JSON.stringify(line.slice(0, 200))}`);
  }
  return {
    status,
    code: /^\{"status":"error","code":"(\w+)"/.exec(line)?.[1],
    fingerprint: valuesOf(line, 'fingerprint')[0],
    names: valuesOf(line, 'customerName'),
    phones: valuesOf(line, 'customerPhone'),
  };
}

export class OwnerReply {
  // `request` is the request of this click in the browser; a copy sent from outside the browser has none.
  constructor(
    readonly httpStatus: number,
    readonly state: OwnerState,
    readonly request: Request | undefined,
  ) {}

  static async of(response: Response): Promise<OwnerReply> {
    const body = (await response.body()).toString('utf8');
    return new OwnerReply(response.status(), readOwnerState(body), response.request());
  }

  // The answer to a copy of a request (support/replay.ts, Answer).
  static ofCopy(answer: { status: number; text: string }): OwnerReply {
    return new OwnerReply(answer.status, readOwnerState(answer.text), undefined);
  }

  // "HTTP 200 saved", "HTTP 200 confirm", "HTTP 200 error INVALID_INPUT": one line a test compares, so a failure shows all of it.
  get verdict(): string {
    return `HTTP ${this.httpStatus} ${this.state.status}${this.state.code ? ` ${this.state.code}` : ''}`;
  }

  // The value of a field of the form this click sent (for instance "confirm", "to"), or undefined when it was not sent.
  sentField(name: string): string | undefined {
    if (!this.request) throw new Error('this answer belongs to a copy of a request, it has no request of the browser');
    return new SubmittedForm(this.request.postData() ?? '').fieldValue(name);
  }
}
