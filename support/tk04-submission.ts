// The booking form sent from outside the browser for the batch TK-04 (docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md,
// "Souběžné odeslání"): the captured request of the form, copies of it with other values, the answer of the server action read as
// one JSON object, and a sender on node:http that tells when a request was written to the connection and when its answer came.
// Own file, because support/replay.ts is used by closed batches: here a field the form does not carry is a failure of the test,
// not BLOKOVÁNO, and the answer is read as an object, not as pieces of text. Nothing here is a locator.
import { request as httpRequest } from 'node:http';
import type { APIRequestContext, Request } from '@playwright/test';
import { expect } from './fixtures';
import type { Answer } from './replay';

// Headers the client of the copy computes itself.
const COMPUTED_HEADERS = new Set(['content-length', 'host', 'connection']);
// Without these the copy would not be the same request (the server checks the origin, the action and the body format).
const REQUIRED_HEADERS = ['next-action', 'content-type', 'origin'] as const;
// One field of a multipart body: its header line (with the name), then the value up to the next boundary.
const FIELD = /(Content-Disposition: form-data; name="([^"]*)"\r?\n\r?\n)([\s\S]*?)(\r?\n--)/g;
// React names the fields "<n>_<name>" (and "_<n>_<name>"); the form's own name is what remains.
const ownName = (fieldName: string): string => fieldName.replace(/^_?\d+_/, '');

// What an answer says: a saved booking with its summary, or a refusal with its code.
export type SavedSummary = { serviceName: string; when: string; name: string; phone: string };
export type Outcome = { status: 'saved'; summary: SavedSummary } | { status: 'error'; code: string };

// The state of a request sent by sendRaw: written to the connection (the event `finish`), answered (the event `response`).
export type RawState = { written: boolean; answered: boolean };
export type RawSend = { answer: Promise<Answer>; state: () => RawState };

export class FormRequest {
  private constructor(
    readonly url: string,
    private readonly headers: Record<string, string>,
    private readonly body: string,
  ) {}

  // `clientAddress` is the x-forwarded-for of this test (support/fixtures.ts, extraHTTPHeaders): the copy comes from the same client
  // address as the original. A request without a body or without a header the copy needs is BLOKOVÁNO (the preparation failed).
  static async capture(request: Request, clientAddress: string): Promise<FormRequest> {
    const headers: Record<string, string> = {};
    for (const [name, value] of Object.entries(await request.allHeaders())) {
      if (!COMPUTED_HEADERS.has(name)) headers[name] = value;
    }
    for (const name of REQUIRED_HEADERS) {
      if (!headers[name]) throw new Error(`BLOKOVÁNO: the captured request has no header "${name}", its copy would not be the same request`);
    }
    headers['x-forwarded-for'] = clientAddress;
    const data = request.postDataBuffer();
    if (data === null) throw new Error('BLOKOVÁNO: the captured request has no body');
    return new FormRequest(request.url(), headers, data.toString('utf8'));
  }

  // The value of a field of the form, or undefined when the body does not carry it.
  fieldValue(name: string): string | undefined {
    for (const [, , fieldName, value] of this.body.matchAll(FIELD)) {
      if (ownName(fieldName) === name) return value;
    }
    return undefined;
  }

  // A copy with new values of the named fields. A field the body does not carry exactly once means the form is broken: a failure.
  withFields(values: Record<string, string>): FormRequest {
    let body = this.body;
    for (const [name, newValue] of Object.entries(values)) {
      let found = 0;
      body = body.replace(FIELD, (whole: string, head: string, fieldName: string, _value: string, tail: string) => {
        if (ownName(fieldName) !== name) return whole;
        found += 1;
        return `${head}${newValue}${tail}`;
      });
      if (found !== 1) throw new Error(`the form sends the field "${name}" ${found} times, expected exactly once`);
    }
    return new FormRequest(this.url, this.headers, body);
  }

  // Sends it through the request context of Playwright and reads the answer as text.
  async send(request: APIRequestContext): Promise<Answer> {
    const response = await request.post(this.url, { headers: this.headers, data: Buffer.from(this.body, 'utf8') });
    return { ok: response.ok(), status: response.status(), text: (await response.body()).toString('utf8') };
  }

  // Sends it on node:http. The state says when the whole request was written to the connection and when the answer began, so a test
  // can show that many requests are on their way and none is answered. The answer is asked for without compression.
  sendRaw(): RawSend {
    const state: RawState = { written: false, answered: false };
    const body = Buffer.from(this.body, 'utf8');
    const headers = { ...this.headers, 'accept-encoding': 'identity', 'content-length': String(body.length) };
    const answer = new Promise<Answer>((resolve, reject) => {
      const outgoing = httpRequest(this.url, { method: 'POST', headers }, (incoming) => {
        state.answered = true;
        const chunks: Buffer[] = [];
        incoming.on('data', (chunk: Buffer) => chunks.push(chunk));
        incoming.on('end', () => {
          const status = incoming.statusCode ?? 0;
          resolve({ ok: status >= 200 && status < 300, status, text: Buffer.concat(chunks).toString('utf8') });
        });
        incoming.on('error', reject);
      });
      outgoing.on('finish', () => {
        state.written = true;
      });
      outgoing.on('error', reject);
      outgoing.end(body);
    });
    return { answer, state: () => ({ ...state }) };
  }
}

// Reads the answer of the server action as one object (the format of Next.js has a line "<n>:<JSON>" for every value; the value the
// action returned is the one with a "status"). An answer that is not HTTP 200, carries no such object or more than one, or has no
// code or summary of the right kind is a failure of the test, never a guess (the text of an error answer also carries the sent values,
// so a piece of text could come from elsewhere).
export function outcomeOf(answer: Answer, what: string): Outcome {
  expect(answer.status, `${what}: the answer is HTTP ${answer.status}: ${answer.text.slice(0, 200)}`).toBe(200);
  const states: Record<string, unknown>[] = [];
  for (const line of answer.text.split('\n')) {
    const match = /^[0-9a-f]+:(\{.*\})\s*$/.exec(line);
    if (match === null) continue;
    const value: unknown = JSON.parse(match[1]);
    if (typeof value === 'object' && value !== null && 'status' in value) states.push(value as Record<string, unknown>);
  }
  expect(states, `${what}: the answer has no single object with a status: ${answer.text.slice(0, 200)}`).toHaveLength(1);
  const state = states[0];
  if (state.status === 'saved') {
    const summary = state.summary as Record<string, unknown> | undefined;
    for (const key of ['serviceName', 'when', 'name', 'phone']) {
      expect(typeof summary?.[key], `${what}: the saved answer has no text "${key}": ${answer.text.slice(0, 200)}`).toBe('string');
    }
    return { status: 'saved', summary: summary as SavedSummary };
  }
  expect(state.status, `${what}: the answer is neither saved nor refused: ${answer.text.slice(0, 200)}`).toBe('error');
  expect(typeof state.code, `${what}: the refusal has no code: ${answer.text.slice(0, 200)}`).toBe('string');
  return { status: 'error', code: state.code as string };
}

// What one request asked for (the values the answer is compared with).
export type Asked = { name: string; phone: string; serviceName: string };

// The outcome is a saved booking with the values of the request that it answers (the term is compared with the table, not here).
export function expectSaved(outcome: Outcome, asked: Asked, what: string): void {
  expect(outcome.status, `${what}: the answer is not a saved booking (${JSON.stringify(outcome)})`).toBe('saved');
  if (outcome.status !== 'saved') return;
  expect(outcome.summary, what).toMatchObject({ serviceName: asked.serviceName, name: asked.name, phone: asked.phone });
}

// The outcome is the refusal with this code and nothing else (another code means the refusal came from another reason).
export function expectRefused(outcome: Outcome, code: string, what: string): void {
  expect(outcome, `${what}: the answer is not the refusal ${code}`).toEqual({ status: 'error', code });
}
