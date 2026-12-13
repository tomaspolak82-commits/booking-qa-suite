// A captured server action request of the owner (confirming, "Uložit klienta", "Zapsat rezervaci") and its copy sent from outside the browser
// (docs/test-cases/US-16-prirazeni-rezervace-ke-klientovi.md, "Společné"; the same idea as support/replay.ts, which cannot add a field).
// A copy may replace the value of a field, add a field the original has not, and the reply is read as the state the action returned.
// Nothing here is a locator: it works on the request, not on the page.
import type { APIRequestContext, Request } from '@playwright/test';

const COMPUTED_HEADERS = new Set(['content-length', 'host', 'connection']);
// One field of a multipart body: its header line (with the name), then the value up to the next boundary.
const FIELD = /(Content-Disposition: form-data; name="([^"]*)"\r?\n\r?\n)([\s\S]*?)(\r?\n--)/g;
const ownName = (fieldName: string): string => fieldName.replace(/^_?\d+_/, '');

export type ActionReply = { httpStatus: number; redirect: string | undefined; text: string };
export type ReplyState = { status: string; code?: string; hasClients: boolean };

export class ActionCopy {
  private constructor(
    private readonly url: string,
    private readonly headers: Record<string, string>,
    private readonly body: string,
  ) {}

  // `clientAddress` is the x-forwarded-for of this test (fixtures.ts, extraHTTPHeaders).
  static async of(request: Request, clientAddress: string): Promise<ActionCopy> {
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
    return new ActionCopy(request.url(), headers, data.toString('utf8'));
  }

  fieldValue(name: string): string | undefined {
    for (const [, , fieldName, value] of this.body.matchAll(FIELD)) {
      if (ownName(fieldName) === name) return value;
    }
    return undefined;
  }

  // A copy with new values of fields the body carries. A field it does not carry is an error, never added silently.
  withFields(values: Record<string, string>): ActionCopy {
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
    return new ActionCopy(this.url, this.headers, body);
  }

  // A copy with one more field (the field must not be in the body yet): the form of the application sends it only after an offer of clients.
  withAddedField(name: string, value: string): ActionCopy {
    if (this.fieldValue(name) !== undefined) throw new Error(`BLOKOVÁNO: the captured body already has the field "${name}"`);
    const boundary = /boundary=(.+)$/.exec(this.headers['content-type'])?.[1];
    if (boundary === undefined) throw new Error('BLOKOVÁNO: the content type of the captured request has no boundary');
    let prefix: string | undefined;
    for (const [, , fieldName] of this.body.matchAll(FIELD)) {
      const found = /^(_?\d+_)/.exec(fieldName);
      if (found) {
        prefix = found[1];
        break;
      }
    }
    if (prefix === undefined) throw new Error('BLOKOVÁNO: the captured body has no numbered field, the name of a new one is unknown');
    const closing = `--${boundary}--`;
    const at = this.body.lastIndexOf(closing);
    if (at < 0) throw new Error('BLOKOVÁNO: the captured body has no closing boundary');
    const part = `--${boundary}\r\nContent-Disposition: form-data; name="${prefix}${name}"\r\n\r\n${value}\r\n`;
    return new ActionCopy(this.url, this.headers, this.body.slice(0, at) + part + this.body.slice(at));
  }

  // Sent from outside the browser through the request context of the page (it carries the login). No redirect is followed: the target
  // of a redirect is in the header x-action-redirect.
  async send(api: APIRequestContext): Promise<ActionReply> {
    const response = await api.post(this.url, { headers: this.headers, data: Buffer.from(this.body, 'utf8'), maxRedirects: 0 });
    const redirect = response.headers()['x-action-redirect']?.split(';')[0];
    return { httpStatus: response.status(), redirect, text: (await response.body()).toString('utf8') };
  }
}

// The state a server action returned, read from the body of the answer: the first line points ("a":"$@<n>") to the line with the value.
// An answer without the pointer or without a state is not what the test expects: an error with the start of the body.
export function replyState(text: string): ReplyState {
  const pointer = /"a":"\$@(\w+)"/.exec(text);
  if (!pointer) throw new Error(`the answer has no pointer "a":"$@<n>" to the returned value; it starts: ${JSON.stringify(text.slice(0, 200))}`);
  const valueLine = new RegExp(`^${pointer[1]}:(.*)$`, 'm').exec(text)?.[1] ?? '';
  const found = /\{"status":"(\w+)"(?:,"code":"(\w+)")?/.exec(valueLine);
  if (!found) throw new Error(`the answer carries no state; the value line starts: ${JSON.stringify(valueLine.slice(0, 200))}`);
  const state: ReplyState = { status: found[1], hasClients: valueLine.includes('"clients":{') };
  if (found[2] !== undefined) state.code = found[2];
  return state;
}
