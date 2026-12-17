// Network side of sending the booking form: the server action request and its answer, and the request for the ALTCHA challenge.
// The only place with the matching of these requests (plan, section 2); the form itself is in booking-page.ts.
import type { Page, Request, Response } from '@playwright/test';

// The submitted server action request. React names the multipart fields "_1_<name>" (and "1_<name>" in some versions);
// fieldValue("address") finds a field of the form by its own name, or undefined when the request does not carry it.
export class SubmittedForm {
  constructor(private readonly postData: string) {}

  fieldValue(name: string): string | undefined {
    const fields = this.postData.matchAll(/Content-Disposition: form-data; name="([^"]*)"\r?\n\r?\n([\s\S]*?)\r?\n--/g);
    for (const [, fieldName, value] of fields) {
      if (fieldName.replace(/^_?\d+_/, '') === name) return value;
    }
    return undefined;
  }
}

export const isSubmission =(request: Request): boolean => request.method() === 'POST' && 'next-action' in request.headers();

export type SubmissionWatch = { requests: () => number; submitEvents: () => Promise<number> };

export class SubmissionTraffic {
  constructor(private readonly page: Page) {}

  // Starts waiting for the request of the submission. Call it before the click, so the request cannot be missed.
  waitForSubmissionRequest(): Promise<Request> {
    return this.page.waitForRequest(isSubmission);
  }

  // Starts waiting for the server's answer to a submission. Call it before the click, so the answer cannot be missed.
  waitForSubmissionResponse(): Promise<Response> {
    return this.page.waitForResponse((response) => isSubmission(response.request()));
  }

  // Counts what a click on "Odeslat rezervaci" leads to: requests of the server action (what reaches the server) and
  // submit events of the form (the browser fires one only when its own validation lets the form go). Count after the
  // click: the browser decides about validation during the click, so a zero is final and not "not yet".
  async watchSubmissions(): Promise<SubmissionWatch> {
    let requests = 0;
    this.page.on('request', (request: Request) => {
      if (isSubmission(request)) requests += 1;
    });
    // The listener sits on the document (a submit event bubbles up to it), not on the form: a saved booking replaces the
    // form with the confirmation, and the count must still be readable then.
    await this.page.evaluate(() => {
      const root = document.documentElement;
      root.dataset.qaSubmitEvents = '0';
      document.addEventListener('submit', () => {
        root.dataset.qaSubmitEvents = String(Number(root.dataset.qaSubmitEvents) + 1);
      });
    });
    return {
      requests: () => requests,
      submitEvents: () => this.page.evaluate(() => Number(document.documentElement.dataset.qaSubmitEvents)),
    };
  }

  // Holds the answer to the widget's request for a challenge (GET /api/altcha) until the returned function is called, so
  // the check stays "verifying" as long as the test needs (the widget enters that state before it asks for the challenge).
  // After the release (and for every later request) the request goes to the server unchanged.
  async holdAltchaChallenge(): Promise<() => void> {
    let release: () => void = () => undefined;
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    await this.page.route(/\/api\/altcha(\?|$)/, async (route) => {
      await released;
      await route.continue();
    });
    return release;
  }

  // Counts the requests of the server action and how many of them have no answer yet. Both are read at the moment of
  // the call, so a test reads them after the page has shown the result.
  watchSubmissionAnswers(): { sent: () => number; unanswered: () => number } {
    let sent = 0;
    let answered = 0;
    this.page.on('request', (request: Request) => {
      if (isSubmission(request)) sent += 1;
    });
    const answer = (request: Request): void => {
      if (isSubmission(request)) answered += 1;
    };
    this.page.on('requestfinished', answer);
    this.page.on('requestfailed', answer);
    return { sent: () => sent, unanswered: () => sent - answered };
  }

  // Cancels every submission of the form before it reaches the server and hands over the request of the first one. The
  // widget's solution in it stays unspent and nothing is saved. Other requests of the page go on unchanged.
  async abortSubmissions(): Promise<{ request: Promise<Request> }> {
    let seen: (request: Request) => void = () => undefined;
    const request = new Promise<Request>((resolve) => {
      seen = resolve;
    });
    // Diagnostics only: TC-06-11 hung once in CI (run 50029385182) with no POST reaching the route, cause unknown.
    // The log shows which requests the page made and which of them entered the route handler.
    const log = (event: string, sent: Request): void => {
      console.log(`${new Date().toISOString()} ${event} ${sent.method()} ${new URL(sent.url()).pathname}`);
    };
    this.page.on('request', (sent) => log('request', sent));
    this.page.on('requestfinished', (sent) => log('requestfinished', sent));
    this.page.on('requestfailed', (sent) => log('requestfailed', sent));
    await this.page.route('**/*', async (route) => {
      log('route', route.request());
      if (!isSubmission(route.request())) {
        await route.fallback();
        return;
      }
      seen(route.request());
      await route.abort();
    });
    return { request };
  }
}
