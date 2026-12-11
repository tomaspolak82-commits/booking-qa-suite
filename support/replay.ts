// A captured submission of the booking form (the server action POST of Next.js) and its copy sent from outside the
// browser (docs/test-cases/US-05-odolnost-odeslani.md, "Zachycený požadavek a jeho opakování"). The copy keeps the URL,
// all headers (next-action, origin, content-type with its boundary) and the body; a test may replace the value of a
// field of the body (formToken, altcha). Nothing here is a locator: it works on the request, not on the page.
import type { APIRequestContext, Request } from '@playwright/test';

// What the confirmation of a saved booking shows (service, term, name, phone); the answer of the server carries the same.
export type SavedSummary = { service: string; when: string; name: string; phone: string };

// Headers the client of the copy computes itself.
const COMPUTED_HEADERS = new Set(['content-length', 'host', 'connection']);
// Without these the copy would not be the same request (the server checks the origin, the action and the body format).
const REQUIRED_HEADERS = ['next-action', 'content-type', 'origin'] as const;
// One field of a multipart body: its header line (with the name), then the value up to the next boundary.
const FIELD = /(Content-Disposition: form-data; name="([^"]*)"\r?\n\r?\n)([\s\S]*?)(\r?\n--)/g;

// React names the fields "<n>_<name>" (and "_<n>_<name>"); the form's own name is what remains.
const ownName = (fieldName: string): string => fieldName.replace(/^_?\d+_/, '');

export type Answer = { ok: boolean; status: number; text: string };

export class CapturedSubmission {
  private constructor(
    readonly url: string,
    private readonly headers: Record<string, string>,
    private readonly body: string,
  ) {}

  // `clientAddress` is the x-forwarded-for of this test (fixtures.ts, extraHTTPHeaders): the copy comes from the same
  // client address as the original, so the limit per address counts both the same way.
  static async of(request: Request, clientAddress: string): Promise<CapturedSubmission> {
    const headers: Record<string, string> = {};
    // allHeaders(): the headers as the browser sent them (headers() lacks origin, referer and cookies).
    for (const [name, value] of Object.entries(await request.allHeaders())) {
      if (!COMPUTED_HEADERS.has(name)) headers[name] = value;
    }
    for (const name of REQUIRED_HEADERS) {
      if (!headers[name]) throw new Error(`BLOKOVÁNO: the captured request has no header "${name}", its copy would not be the same request`);
    }
    headers['x-forwarded-for'] = clientAddress;
    const data = request.postDataBuffer();
    if (data === null) throw new Error('BLOKOVÁNO: the captured request has no body');
    return new CapturedSubmission(request.url(), headers, data.toString('utf8'));
  }

  // The value of a field of the form, or undefined when the body does not carry it.
  fieldValue(name: string): string | undefined {
    for (const [, , fieldName, value] of this.body.matchAll(FIELD)) {
      if (ownName(fieldName) === name) return value;
    }
    return undefined;
  }

  // A copy with new values of the named fields. A field the body does not carry is an error, never added silently.
  withFields(values: Record<string, string>): CapturedSubmission {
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
    return new CapturedSubmission(this.url, this.headers, body);
  }

  // Sends it from outside the browser and reads the answer (text in the format of Next.js: the test looks for substrings).
  async send(request: APIRequestContext): Promise<Answer> {
    const response = await request.post(this.url, { headers: this.headers, data: Buffer.from(this.body, 'utf8') });
    return { ok: response.ok(), status: response.status(), text: (await response.body()).toString('utf8') };
  }
}

// The answer of the server to a request the browser sent, as the browser hands it to the test (read after the page has
// shown the result). The answer has no charset in its content type, so Chromium decodes it as windows-1252 and the test
// gets "QA masÃ¡Å¾" for "QA masáž" (the page itself shows the right text; the copies sent from Node are read as UTF-8
// and are right). A text from this function is therefore compared with markers passed through asReadFromBrowser().
export async function answerTextOf(request: Request): Promise<string> {
  const response = await request.response();
  if (response === null) throw new Error('the request has no answer');
  return (await response.body()).toString('utf8');
}

// The text the way answerTextOf() gets it from the browser: its UTF-8 bytes read as windows-1252.
export function asReadFromBrowser(text: string): string {
  return new TextDecoder('windows-1252').decode(Buffer.from(text, 'utf8'));
}

// Substrings of the answer that returns a saved booking: the state and all four values of the summary (so an answer with the
// right name and service but another term does not pass). The shape is `{"status":"saved","summary":{"serviceName":…}}`
// in the answer of the action (app_src/src/app/actions.ts:20-23,61-62); a test checks it on the first answer before it relies on it.
// A test that does not know the term in advance (the booking was never shown in the browser) leaves `when` out on purpose
// and compares the terms of the answers with each other (whenIn).
export function savedMarkers(summary: Omit<SavedSummary, 'when'> & { when?: string }): string[] {
  const markers = [
    '"status":"saved"',
    `"serviceName":${JSON.stringify(summary.service)}`,
    `"name":${JSON.stringify(summary.name)}`,
    `"phone":${JSON.stringify(summary.phone)}`,
  ];
  if (summary.when !== undefined) markers.push(`"when":${JSON.stringify(summary.when)}`);
  return markers;
}

// Substrings of the answer that refuses the submission with this code of error.
export function refusedMarkers(code: string): string[] {
  return ['"status":"error"', `"code":${JSON.stringify(code)}`];
}

// The term ("when") an answer carries; an error when it carries none, never a default.
export function whenIn(answerText: string): string {
  const match = /"when":("(?:[^"\\]|\\.)*")/.exec(answerText);
  if (!match) throw new Error('the answer carries no "when"');
  return JSON.parse(match[1]) as string;
}
