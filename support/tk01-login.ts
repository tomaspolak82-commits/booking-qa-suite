// The login sent from outside the browser (docs/test-cases/TK-01-ochrana-prihlaseni.md, "Přihlášení bez prohlížeče"): a copy of a
// login request the browser sent once, with another password and another client address, and the verdict on the answer.
// The copy keeps the URL, the headers (next-action, origin, content-type with its boundary) and the body of the captured request;
// the client of the copy works out content-length itself. Redirects are not followed.
import type { APIRequestContext } from '@playwright/test';
import { parseSetCookie, SESSION_COOKIE_NAME, type SetCookie } from '../pages/action-answer';
import { fromAddress } from './bot-check-replay';
import { expect } from './fixtures';
import { CapturedSubmission } from './replay';

export type ReplyKind = 'failed' | 'locked' | 'signedIn';

export type LoginReply = {
  kind: ReplyKind;
  // The raw Set-Cookie lines that set the cookie __Host-session (one for a login, none for a refusal).
  sessionCookieLines: string[];
  sessionCookies: SetCookie[];
  // The value of the cookie of the login, or undefined.
  cookieValue: string | undefined;
  text: string;
};

// One answer of the server action: HTTP 200 always; then one of three results (docs: "Co je odpověď"). Anything else, also the
// codes FOREIGN_REQUEST and UNEXPECTED, is a failure of the test, never BLOKOVÁNO.
export function replyFrom(input: { status: number; text: string; setCookieLines: string[]; redirect: string | undefined }): LoginReply {
  const beginning = input.text.slice(0, 200);
  expect(input.status, `the answer was HTTP ${input.status}: ${beginning}`).toBe(200);
  expect(input.text, 'the application refused the request as foreign or failed').not.toMatch(/FOREIGN_REQUEST|UNEXPECTED/);
  const sessionCookieLines = input.setCookieLines.filter((line) => line.startsWith(`${SESSION_COOKIE_NAME}=`));
  const sessionCookies = sessionCookieLines.map(parseSetCookie);
  const cookieValue = sessionCookies[0]?.value;
  const base = { sessionCookieLines, sessionCookies, cookieValue, text: input.text };
  if (sessionCookies.length > 0 && input.redirect === '/sprava') return { kind: 'signedIn', ...base };
  expect(sessionCookies, `an answer without the redirect to /sprava carries the cookie: ${beginning}`).toHaveLength(0);
  if (input.text.includes('LOGIN_FAILED')) return { kind: 'failed', ...base };
  if (input.text.includes('LOGIN_LOCKED')) return { kind: 'locked', ...base };
  throw new Error(`the answer is not a login, LOGIN_FAILED or LOGIN_LOCKED: ${beginning}`);
}

export class LoginCopies {
  constructor(
    private readonly request: APIRequestContext,
    private readonly captured: CapturedSubmission,
  ) {}

  // One login attempt of `address` with `password`. The caller waits for the answer before it sends the next one, unless a test
  // sends several at once on purpose.
  async send(input: { address: string; password: string }): Promise<LoginReply> {
    const copy = fromAddress(this.captured.withFields({ password: input.password }), input.address);
    // The parts of the copy; CapturedSubmission keeps them private by declaration only (support/bot-check-replay.ts does the same).
    const response = await this.request.post(copy['url'], { headers: copy['headers'], data: Buffer.from(copy['body'], 'utf8'), maxRedirects: 0 });
    const headers = response.headersArray();
    return replyFrom({
      status: response.status(),
      text: (await response.body()).toString('utf8'),
      setCookieLines: headers.filter((header) => header.name.toLowerCase() === 'set-cookie').map((header) => header.value),
      redirect: headers.find((header) => header.name.toLowerCase() === 'x-action-redirect')?.value.split(';')[0],
    });
  }
}
