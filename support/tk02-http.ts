// Requests the batches of TK-02 send from outside the browser (docs/test-cases/TK-02-opravneni-spravy.md, "Požadavek mimo prohlížeč"
// and "Co sada zatím nemá" (a), (f), (g)): a copy of a captured server action request with changed fields and headers, sent by a
// client of its own without stored cookies and without following redirects, and the answer with its headers. Nothing here is a
// locator. support/replay.ts is not changed; this file only builds on the same format of the body.
import type { PlaywrightWorkerArgs, Request } from '@playwright/test';
import { COOKIE_NAME, FORBIDDEN_KEYS } from '../data/tk02';
import { reactDataIn } from './exposure';

// The type of the `playwright` fixture of a test (its `request` makes a client without stored cookies). @playwright/test has no
// export named `Playwright`; the fixture is typed as PlaywrightWorkerArgs['playwright'] (node_modules/playwright/types/test.d.ts).
export type Playwright = PlaywrightWorkerArgs['playwright'];

// Headers the client of the copy computes itself.
const COMPUTED_HEADERS = new Set(['content-length', 'host', 'connection']);
// One field of a multipart body: its header line (with the name), then the value up to the next boundary.
const FIELD = /(Content-Disposition: form-data; name="([^"]*)"\r?\n\r?\n)([\s\S]*?)(\r?\n--)/g;
// React names the fields "<n>_<name>" (and "_<n>_<name>"); the form's own name is what remains.
const ownName = (fieldName: string): string => fieldName.replace(/^_?\d+_/, '');

// The answer: status, text and headers (as an array, so several Set-Cookie lines stay apart).
export class Reply {
  constructor(
    readonly status: number,
    readonly text: string,
    private readonly headers: { name: string; value: string }[],
  ) {}

  header(name: string): string | undefined {
    return this.headers.find((header) => header.name.toLowerCase() === name.toLowerCase())?.value;
  }

  // Where the action sent the browser: "<path>;<type>", the path is what counts.
  redirectTarget(): string | undefined {
    return this.header('x-action-redirect')?.split(';')[0];
  }

  setCookieLines(): string[] {
    return this.headers.filter((header) => header.name.toLowerCase() === 'set-cookie').map((header) => header.value);
  }

  // A Set-Cookie that gives the session cookie a value.
  setsSessionCookie(): boolean {
    return this.setCookieLines().some((line) => line.startsWith(`${COOKIE_NAME}=`) && !line.startsWith(`${COOKIE_NAME}=;`));
  }

  // A Set-Cookie that takes the session cookie away (empty value, Max-Age=0 or a date in the past).
  clearsSessionCookie(): boolean {
    return this.setCookieLines().some((line) => line.startsWith(`${COOKIE_NAME}=`) && (line.startsWith(`${COOKIE_NAME}=;`) || /max-age=0/i.test(line) || /expires=[^;]*1970/i.test(line)));
  }

  // The state the action returned (the object `{ status: ... }`), read from the body: the first line points ("a":"$@<n>") to the
  // line with the value. undefined for a body without such a pointer (a redirect, an error page).
  state(): Record<string, unknown> | undefined {
    const pointer = /"a":"\$@(\w+)"/.exec(this.text);
    if (!pointer) return undefined;
    const valueLine = new RegExp(`^${pointer[1]}:(.*)$`, 'm').exec(this.text);
    if (!valueLine) return undefined;
    // Next.js Flight error chunks start with "E{...}" (e.g. aborted Server Action) and "$undefined" with "$"; only JSON objects start with "{".
    const raw = valueLine[1].trim();
    if (!raw.startsWith('{')) return undefined;
    const value: unknown = JSON.parse(raw);
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
  }

  // The top-level keys of the state that carry data of the owner (never the echo of what the sender posted: that lives in `values`).
  forbiddenKeys(): string[] {
    const state = this.state();
    return state === undefined ? [] : FORBIDDEN_KEYS.filter((key) => key in state);
  }

  statusOfState(): string | undefined {
    const value = this.state()?.status;
    return typeof value === 'string' ? value : undefined;
  }

  codeOfState(): string | undefined {
    const value = this.state()?.code;
    return typeof value === 'string' ? value : undefined;
  }

  get contentType(): string {
    return this.header('content-type') ?? '';
  }
}

async function readReply(response: { status(): number; body(): Promise<Buffer>; headersArray(): { name: string; value: string }[] }): Promise<Reply> {
  return new Reply(response.status(), (await response.body()).toString('utf8'), response.headersArray());
}

// The Cookie header of a session: `__Host-session=<value>`.
export const cookieHeaderOf = (value: string): string => `${COOKIE_NAME}=${value}`;

// A captured server action request and its copies.
export class Copy {
  private constructor(
    readonly url: string,
    private readonly headers: Record<string, string>,
    private readonly body: string,
  ) {}

  // `clientAddress` is the x-forwarded-for of this test (fixtures.ts, extraHTTPHeaders). The captured request must be a POST of a server
  // action with a body and the headers that make it the same request (the action, the body format, the origin); otherwise the result is BLOKOVÁNO.
  static async of(request: Request, clientAddress: string): Promise<Copy> {
    if (request.method() !== 'POST') throw new Error(`BLOKOVÁNO: the captured request is ${request.method()}, not a POST of a server action`);
    const headers: Record<string, string> = {};
    // allHeaders(): the headers as the browser sent them (headers() lacks origin, referer and cookies).
    for (const [name, value] of Object.entries(await request.allHeaders())) {
      if (!COMPUTED_HEADERS.has(name)) headers[name] = value;
    }
    for (const name of ['next-action', 'content-type', 'origin']) {
      if (!headers[name]) throw new Error(`BLOKOVÁNO: the captured request has no header "${name}", its copy would not be the same request`);
    }
    headers['x-forwarded-for'] = clientAddress;
    const data = request.postDataBuffer();
    if (data === null) throw new Error('BLOKOVÁNO: the captured request has no body');
    return new Copy(request.url(), headers, data.toString('utf8'));
  }

  // The value of a field of the form, or undefined when the body does not carry it.
  fieldValue(name: string): string | undefined {
    for (const [, , fieldName, value] of this.body.matchAll(FIELD)) {
      if (ownName(fieldName) === name) return value;
    }
    return undefined;
  }

  // A copy with new values of the named fields. A field the body does not carry, or carries twice, is BLOKOVÁNO, never added silently.
  withFields(values: Record<string, string>): Copy {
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
    return new Copy(this.url, this.headers, body);
  }

  // The names of the fields of the body (own names), for a check that the capture has the shape a test relies on.
  fieldNames(): string[] {
    return [...this.body.matchAll(FIELD)].map((match) => ownName(match[2]));
  }

  // A copy with this header (the name in any case; the old value is replaced).
  withHeader(name: string, value: string): Copy {
    return new Copy(this.url, { ...this.withoutKey(name), [name.toLowerCase()]: value }, this.body);
  }

  // A copy without this header at all (not an empty one).
  withoutHeader(name: string): Copy {
    return new Copy(this.url, this.withoutKey(name), this.body);
  }

  withOrigin(origin: string): Copy {
    return this.withHeader('origin', origin);
  }

  // A copy with the cookie header exactly as given ("__Host-session=abc"), or without a cookie header when null.
  withCookieHeader(cookie: string | null): Copy {
    return cookie === null ? this.withoutHeader('cookie') : this.withHeader('cookie', cookie);
  }

  // The origin of the address the request goes to (what a copy "with its own origin" carries).
  get ownOrigin(): string {
    return new URL(this.url).origin;
  }

  get hasOrigin(): boolean {
    return 'origin' in this.headers;
  }

  // Sends it by a client of its own (no stored cookies; redirects are not followed) and reads the answer.
  async send(playwright: Playwright): Promise<Reply> {
    const context = await playwright.request.newContext();
    try {
      const response = await context.post(this.url, { headers: this.headers, data: Buffer.from(this.body, 'utf8'), maxRedirects: 0 });
      return await readReply(response);
    } finally {
      await context.dispose();
    }
  }

  private withoutKey(name: string): Record<string, string> {
    const kept: Record<string, string> = {};
    for (const [key, value] of Object.entries(this.headers)) if (key.toLowerCase() !== name.toLowerCase()) kept[key] = value;
    return kept;
  }
}

// A GET of a page of the application by a client of its own. `cookie` is the whole Cookie header or undefined for none; `rsc` asks for
// the data of the page (header RSC: 1, answer of the type text/x-component).
export async function fetchPage(playwright: Playwright, url: string, input: { address: string; cookie?: string; rsc?: boolean }): Promise<Reply> {
  const headers: Record<string, string> = { 'x-forwarded-for': input.address };
  if (input.cookie !== undefined) headers.cookie = input.cookie;
  if (input.rsc) headers.rsc = '1';
  const context = await playwright.request.newContext();
  try {
    let response = await context.get(url, { headers, maxRedirects: 0 });
    // Next.js cacheComponents redirects `RSC: 1` requests without `?_rsc` to the canonical `?_rsc` URL (307).
    // Follow only that self-canonicalization redirect so real auth/page redirects are still surfaced.
    if (input.rsc && response.status() === 307) {
      const location = response.headers().location;
      if (location && /[?&]_rsc(?:=|$)/.test(location)) {
        response = await context.get(new URL(location, url).toString(), { headers, maxRedirects: 0 });
      }
    }
    return await readReply(response);
  } finally {
    await context.dispose();
  }
}

// What a page gives in its three shapes (HTML, data for React inside the HTML, the answer to RSC: 1). `rsc` is checked to be
// text/x-component; another type is BLOKOVÁNO (the shape of the data cannot be judged).
export type PageShapes = { html: Reply; react: string; rsc: Reply };

export async function readPageShapes(playwright: Playwright, url: string, input: { address: string; cookie?: string }): Promise<PageShapes> {
  const html = await fetchPage(playwright, url, input);
  const rsc = await fetchPage(playwright, url, { ...input, rsc: true });
  if (!rsc.contentType.startsWith('text/x-component')) throw new Error(`BLOKOVÁNO: the answer to RSC: 1 for ${url} is "${rsc.contentType}", not text/x-component`);
  return { html, react: reactDataIn(html.text), rsc };
}
