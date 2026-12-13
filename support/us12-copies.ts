// A captured server action request of the owner ("Zapsat rezervaci", "Přesto uložit", "Uložit změny") and its copy sent from outside the
// browser, and the reading of the answer of the action (docs/test-cases/US-12-rucni-zapis-nove-rezervace.md, "Čtení odpovědi" and
// "Zachycení a kopie požadavku"). The same idea as support/replay.ts, which cannot read the headers of the answer or the list of the warnings.
// Nothing here is a locator: it works on the request and the answer, not on the page.
import type { APIRequestContext, APIResponse, Request, Response } from '@playwright/test';

const COMPUTED_HEADERS = new Set(['content-length', 'host', 'connection']);
// One field of a multipart body: its header line (with the name), then the value up to the next boundary.
const FIELD = /(Content-Disposition: form-data; name="([^"]*)"\r?\n\r?\n)([\s\S]*?)(\r?\n--)/g;
// React names the fields "<n>_<name>" (and "_<n>_<name>"); the form's own name is what remains.
const ownName = (fieldName: string): string => fieldName.replace(/^_?\d+_/, '');

// The state an action returned to its form (app_src/src/app/sprava/admin-actions.ts, AdminFormState): saved, error with a code, or confirm
// with the list of the broken rules and the fingerprint of the operation.
export type ReplyState = { status: string; code?: string; violations?: string[]; fingerprint?: string };

// HTTP status, the target of a redirect (header x-action-redirect, the part before the semicolon) and the state. A saved booking ends with
// a redirect, so it has a `redirect` and no `state`. `ok` and `text` make the reply usable where the suite expects an Answer (support/replay.ts).
export type Reply = { ok: boolean; status: number; text: string; redirect: string | undefined; state: ReplyState | undefined };

// The state the answer carries: the first line points ("a":"$@<n>") to the line with the value the action returned. A body without the
// pointer is not the answer of a server action in the expected format: the test stops with the start of the body.
export function stateOf(text: string): ReplyState {
  const pointer = /"a":"\$@(\w+)"/.exec(text);
  if (!pointer) throw new Error(`the answer has no pointer "a":"$@<n>" to the returned value; body starts: ${JSON.stringify(text.slice(0, 200))}`);
  const valueLine = new RegExp(`^${pointer[1]}:(.*)$`, 'm').exec(text)?.[1];
  if (valueLine === undefined) throw new Error(`the answer has no line ${pointer[1]}: with the returned value; body starts: ${JSON.stringify(text.slice(0, 200))}`);
  const value = JSON.parse(valueLine) as Record<string, unknown>;
  if (typeof value.status !== 'string') throw new Error(`the returned value has no status: ${valueLine.slice(0, 200)}`);
  const state: ReplyState = { status: value.status };
  if (typeof value.code === 'string') state.code = value.code;
  if (Array.isArray(value.violations)) state.violations = value.violations.map(String);
  if (typeof value.fingerprint === 'string') state.fingerprint = value.fingerprint;
  return state;
}

function replyFrom(status: number, headers: Record<string, string>, readBody: () => Promise<Buffer>): Promise<Reply> {
  const redirect = headers['x-action-redirect']?.split(';')[0];
  return redirect === undefined
    ? readBody().then((body) => {
        const text = body.toString('utf8');
        return { ok: status >= 200 && status < 300, status, text, redirect, state: stateOf(text) };
      })
    : Promise.resolve({ ok: status >= 200 && status < 400, status, text: '', redirect, state: undefined });
}

// The answer the browser got. The bytes are read as UTF-8 here (the browser would decode a body without charset as windows-1252).
export function replyOfResponse(response: Response): Promise<Reply> {
  return replyFrom(response.status(), response.headers(), () => response.body());
}

export function replyOfApi(response: APIResponse): Promise<Reply> {
  return replyFrom(response.status(), response.headers(), () => response.body());
}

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

  // The value of a field of the form, or undefined when the body does not carry it.
  fieldValue(name: string): string | undefined {
    for (const [, , fieldName, value] of this.body.matchAll(FIELD)) {
      if (ownName(fieldName) === name) return value;
    }
    return undefined;
  }

  // A copy with new values of fields the body carries. A field the body does not carry is an error, never added silently.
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

  // Sent from outside the browser through the request context of the page (it carries the login). No redirect is followed: the target of
  // a redirect is in the header x-action-redirect.
  async send(api: APIRequestContext): Promise<Reply> {
    const response = await api.post(this.url, { headers: this.headers, data: Buffer.from(this.body, 'utf8'), maxRedirects: 0 });
    return replyOfApi(response);
  }
}
