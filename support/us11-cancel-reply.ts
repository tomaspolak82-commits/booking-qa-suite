// The answer of the server to the form "Zrušit rezervace ve dnech" read as a structured result, and a captured request of that form with
// its copies (docs/test-cases/US-11-hromadne-zruseni.md, "Čtení odpovědí jako strukturovaného výsledku" and TC-11-02, TC-11-07).
// Nothing here is a locator: it works on the network, not on the page.
// The body of the answer is a stream of numbered rows; the first one points ("a":"$@<n>") to the row with the value the action returned
// (the same reading as pages/action-answer.ts). An answer that does not have this shape stops the test with a plain error (a failure, not BLOKOVÁNO).
import type { APIRequestContext, Request, Response } from '@playwright/test';
import { SubmittedForm } from '../pages/booking-submission';

export type CancelState = {
  // "confirm" (a list and a fingerprint), "saved" (done) or "error" (code).
  status: string;
  code: string | undefined;
  fingerprint: string | undefined;
  // The ids of the bookings of the list ("affected", state confirm) and of the cancelled ones ("done", state saved), in the order of the answer
  // and with every occurrence; undefined when the answer has no such list.
  affected: string[] | undefined;
  done: string[] | undefined;
};

// What the fingerprint says (api.ts:274-276, 789): the operation, the days and the pairs of the id and the version.
export type FingerprintParts = { operation: string; first: string; last: string; bookings: [string, number][] };

// The text of the array that follows `"key":` in the row, with its brackets; strings inside are skipped, so a bracket in a text does not count.
function arrayTextOf(row: string, key: string): string | undefined {
  const marker = `"${key}":[`;
  const start = row.indexOf(marker);
  if (start < 0) return undefined;
  const open = start + marker.length - 1;
  let depth = 0;
  let inText = false;
  for (let index = open; index < row.length; index += 1) {
    const char = row[index];
    if (inText) {
      if (char === '\\') index += 1;
      else if (char === '"') inText = false;
    } else if (char === '"') inText = true;
    else if (char === '[') depth += 1;
    else if (char === ']') {
      depth -= 1;
      if (depth === 0) return row.slice(open, index + 1);
    }
  }
  throw new Error(`the array "${key}" in the answer is not closed; row starts: ${JSON.stringify(row.slice(0, 200))}`);
}

function idsOf(row: string, key: string): string[] | undefined {
  const text = arrayTextOf(row, key);
  return text === undefined ? undefined : Array.from(text.matchAll(/"id":"([^"]+)"/g), (found) => found[1]);
}

export function readCancelState(body: string): CancelState {
  const pointer = /"a":"\$@(\w+)"/.exec(body);
  if (!pointer) throw new Error(`the answer has no pointer "a":"$@<n>" to the returned value; body starts: ${JSON.stringify(body.slice(0, 200))}`);
  const row = new RegExp(`^${pointer[1]}:(.*)$`, 'm').exec(body)?.[1];
  if (row === undefined) throw new Error(`the answer has no row ${pointer[1]}: with the returned value; body starts: ${JSON.stringify(body.slice(0, 200))}`);
  const status = /^\{"status":"(\w+)"/.exec(row)?.[1];
  if (status === undefined) throw new Error(`the returned value has no status; row starts: ${JSON.stringify(row.slice(0, 200))}`);
  const fingerprint = /"fingerprint":"((?:[^"\\]|\\.)*)"/.exec(row)?.[1];
  return {
    status,
    code: /^\{"status":"error","code":"(\w+)"/.exec(row)?.[1],
    fingerprint: fingerprint === undefined ? undefined : (JSON.parse(`"${fingerprint}"`) as string),
    affected: idsOf(row, 'affected'),
    done: idsOf(row, 'done'),
  };
}

export function readFingerprint(fingerprint: string | undefined): FingerprintParts {
  if (fingerprint === undefined) throw new Error('the answer carries no fingerprint');
  const parts = JSON.parse(fingerprint) as FingerprintParts;
  if (typeof parts.operation !== 'string' || !Array.isArray(parts.bookings)) throw new Error(`the fingerprint has an unexpected shape: ${fingerprint.slice(0, 200)}`);
  return parts;
}

export class CancelReply {
  // `request` is the request of this click in the browser; a copy sent from outside the browser has none.
  constructor(
    readonly httpStatus: number,
    readonly state: CancelState,
    readonly request: Request | undefined,
  ) {}

  static async of(response: Response): Promise<CancelReply> {
    return new CancelReply(response.status(), readCancelState((await response.body()).toString('utf8')), response.request());
  }

  static ofCopy(answer: { status: number; text: string }): CancelReply {
    return new CancelReply(answer.status, readCancelState(answer.text), undefined);
  }

  // "HTTP 200 saved", "HTTP 200 confirm", "HTTP 200 error INVALID_INPUT": one line a test compares, so a failure shows all of it.
  get verdict(): string {
    return `HTTP ${this.httpStatus} ${this.state.status}${this.state.code ? ` ${this.state.code}` : ''}`;
  }

  get fingerprint(): FingerprintParts {
    return readFingerprint(this.state.fingerprint);
  }

  // The request of this click in the browser, for a copy of it; an answer to a copy has none.
  get browserRequest(): Request {
    if (!this.request) throw new Error('this answer belongs to a copy of a request, it has no request of the browser');
    return this.request;
  }

  // The value of a field this click sent ("from", "to", "confirm"), or undefined when it was not sent.
  sentField(name: string): string | undefined {
    if (!this.request) throw new Error('this answer belongs to a copy of a request, it has no request of the browser');
    return new SubmittedForm(this.request.postData() ?? '').fieldValue(name);
  }
}

const COMPUTED_HEADERS = new Set(['content-length', 'host', 'connection']);
// One part of a multipart body from its boundary line to the next one: the header line with the name, then the value.
const PART = /--[^\r\n]+\r?\n(Content-Disposition: form-data; name="([^"]*)"\r?\n\r?\n[\s\S]*?\r?\n)(?=--)/g;
const FIELD = /(Content-Disposition: form-data; name="([^"]*)"\r?\n\r?\n)([\s\S]*?)(\r?\n--)/g;
// React names the fields "<n>_<name>" (and "_<n>_<name>"); the form's own name is what remains.
const ownName = (fieldName: string): string => fieldName.replace(/^_?\d+_/, '');

// A captured request of the form and its copies. The copy keeps the URL, all headers (next-action, origin, content-type with its boundary,
// the cookie of the login) and the body; a test replaces the value of a field or leaves a field out. A field the body does not carry is an error.
export class CancelCopy {
  private constructor(
    private readonly url: string,
    private readonly headers: Record<string, string>,
    private readonly body: string,
  ) {}

  // `clientAddress` is the x-forwarded-for of this test: the copy comes from the same client address as the original.
  static async of(request: Request, clientAddress: string): Promise<CancelCopy> {
    const headers: Record<string, string> = {};
    for (const [name, value] of Object.entries(await request.allHeaders())) {
      if (!COMPUTED_HEADERS.has(name)) headers[name] = value;
    }
    for (const name of ['next-action', 'content-type', 'origin']) {
      if (!headers[name]) throw new Error(`BLOKOVÁNO: the captured request has no header "${name}", its copy would not be the same request`);
    }
    headers['x-forwarded-for'] = clientAddress;
    const data = request.postDataBuffer();
    if (data === null) throw new Error('BLOKOVÁNO: the captured request has no body');
    return new CancelCopy(request.url(), headers, data.toString('utf8'));
  }

  // The value of a field of the form, or undefined when the body does not carry it.
  fieldValue(name: string): string | undefined {
    for (const [, , fieldName, value] of this.body.matchAll(FIELD)) {
      if (ownName(fieldName) === name) return value;
    }
    return undefined;
  }

  // A copy with new values of fields the body carries (an empty text is a value too).
  withFields(values: Record<string, string>): CancelCopy {
    let body = this.body;
    for (const [name, newValue] of Object.entries(values)) {
      let found = 0;
      body = body.replace(FIELD, (whole: string, head: string, fieldName: string, _value: string, tail: string) => {
        if (ownName(fieldName) !== name) return whole;
        found += 1;
        return `${head}${newValue}${tail}`;
      });
      if (found !== 1) throw new Error(`BLOKOVÁNO: the captured body has ${found} fields "${name}", expected exactly 1`);
    }
    return new CancelCopy(this.url, this.headers, body);
  }

  // A copy without the named field (the whole part of the body, its boundary line included).
  without(name: string): CancelCopy {
    let found = 0;
    const body = this.body.replace(PART, (whole: string, _part: string, fieldName: string) => {
      if (ownName(fieldName) !== name) return whole;
      found += 1;
      return '';
    });
    if (found !== 1) throw new Error(`BLOKOVÁNO: the captured body has ${found} fields "${name}", expected exactly 1`);
    return new CancelCopy(this.url, this.headers, body);
  }

  // Sent from outside the browser through the request context of the page (it carries the login). No redirect is followed.
  async send(api: APIRequestContext): Promise<CancelReply> {
    const response = await api.post(this.url, { headers: this.headers, data: Buffer.from(this.body, 'utf8'), maxRedirects: 0 });
    return CancelReply.ofCopy({ status: response.status(), text: (await response.body()).toString('utf8') });
  }
}
