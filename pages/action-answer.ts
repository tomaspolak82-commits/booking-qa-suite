// The answer of the server to a server action the browser sent (login, logout, forms of the owner): status, headers and the state
// the action returned. Nothing here is a locator: it works on the network answer, not on the page
// (docs/test-cases/US-08-prihlaseni-majitelky.md, "Každé odeslání se dokládá vlastní odpovědí").
import type { Response } from '@playwright/test';

export const SESSION_COOKIE_NAME = '__Host-session';

// One Set-Cookie header. Attribute names are lower case; a flag (Secure, HttpOnly) has the value ''.
export type SetCookie = { name: string; value: string; attributes: Record<string, string> };

// The state an action returns to its form: { status: "error", code: "LOGIN_FAILED" }, { status: "saved" } and so on.
export type ActionState = { status: string; code?: string };

export function parseSetCookie(line: string): SetCookie {
  const [pair, ...rest] = line.split(';').map((part) => part.trim());
  const equals = pair.indexOf('=');
  const attributes: Record<string, string> = {};
  for (const part of rest) {
    const at = part.indexOf('=');
    attributes[(at < 0 ? part : part.slice(0, at)).toLowerCase()] = at < 0 ? '' : part.slice(at + 1);
  }
  return { name: equals < 0 ? pair : pair.slice(0, equals), value: equals < 0 ? '' : pair.slice(equals + 1), attributes };
}

// What the browser refuses about a cookie with the prefix __Host- (and what a cookie of the login must have, TC-08-01): Secure,
// Path=/, no Domain. An empty list means the answer carries a cookie the browser may keep.
export function hostPrefixProblems(cookie: SetCookie): string[] {
  const problems: string[] = [];
  if (!('secure' in cookie.attributes)) problems.push('missing Secure');
  if (cookie.attributes.path !== '/') problems.push(`Path is ${JSON.stringify(cookie.attributes.path ?? null)}, not "/"`);
  if ('domain' in cookie.attributes) problems.push('has Domain');
  if (cookie.value === '') problems.push('empty value');
  return problems;
}

export class ActionAnswer {
  private constructor(
    readonly status: number,
    private readonly headers: { name: string; value: string }[],
    private readonly response: Response,
  ) {}

  static async of(response: Response): Promise<ActionAnswer> {
    return new ActionAnswer(response.status(), await response.headersArray(), response);
  }

  header(name: string): string | undefined {
    return this.headers.find((header) => header.name.toLowerCase() === name.toLowerCase())?.value;
  }

  // Where the action sent the browser: the header x-action-redirect has the form "<path>;<type>", the path is what counts.
  redirectTarget(): string | undefined {
    return this.header('x-action-redirect')?.split(';')[0];
  }

  setCookies(): SetCookie[] {
    return this.headers.filter((header) => header.name.toLowerCase() === 'set-cookie').map((header) => parseSetCookie(header.value));
  }

  // The cookie of the login, when the answer sets one.
  sessionCookie(): SetCookie | undefined {
    return this.setCookies().find((cookie) => cookie.name === SESSION_COOKIE_NAME);
  }

  // The same, but a missing cookie stops the test with a clear message (the answer is then not a login).
  requireSessionCookie(): SetCookie {
    const cookie = this.sessionCookie();
    if (!cookie) throw new Error(`the answer (HTTP ${this.status}) sets no cookie ${SESSION_COOKIE_NAME}`);
    return cookie;
  }

  // The state the action returned, read from the body of the answer. undefined when the body carries none (a redirect has none).
  async state(): Promise<ActionState | undefined> {
    const body = await this.response.text();
    // The body is a stream of numbered lines; the first one points ("a":"$@<n>") to the line with the value the action returned.
    // A body without such a pointer is not the answer of a server action in the expected format: the test stops with a clear
    // message (searching the whole body could take a status of some other object, e.g. of a booking in a revalidated page).
    const pointer = /"a":"\$@(\w+)"/.exec(body);
    if (!pointer) {
      throw new Error(`the answer (HTTP ${this.status}) has no pointer "a":"$@<n>" to the returned value; body starts: ${JSON.stringify(body.slice(0, 200))}`);
    }
    const valueLine = new RegExp(`^${pointer[1]}:(.*)$`, 'm').exec(body);
    const found = /\{"status":"(\w+)"(?:,"code":"(\w+)")?/.exec(valueLine ? valueLine[1] : '');
    if (!found) return undefined;
    return found[2] === undefined ? { status: found[1] } : { status: found[1], code: found[2] };
  }
}
