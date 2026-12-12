// Tools of the batch TK-03 (protection against robots): the ALTCHA solution taken apart and put back together (so a test can
// change it or write it another way), copies of the captured booking form that each carry a client and a solution of their own,
// the day and the service the batch works on, and the rows of the protection tables that a test has to remove after itself.
// Nothing here is a locator. The application is only read (docs/test-cases/TK-03-ochrana-proti-robotum.md, "Pro automatizaci").
import { randomUUID } from 'node:crypto';
import type { APIRequestContext } from '@playwright/test';
import type pg from 'pg';
import { BOT_DAY_HOURS, BOT_SERVICE, SAVED } from '../data/bot-check';
import { solvedAltcha } from './altcha';
import type { TestBookings } from './bookings';
import { newClient } from './clients';
import { type CalendarDay, firstOpenDayFromDayAfterTomorrow } from './dates';
import { requireEmptyDays } from './empty-days';
import { expect } from './fixtures';
import { challengeIdOf } from './phone-limit-fixtures';
import { verdictOf } from './phone-limit';
import type { Answer, CapturedSubmission } from './replay';
import { type PreparedService, type TestServices, uniqueName } from './services';
import type { TestSettings } from './settings';

// --- the ALTCHA solution: base64 of JSON { challenge: { parameters, signature }, solution: { counter, derivedKey } } ---

export type AltchaSolution = {
  challenge: { parameters: { cost: number; [parameter: string]: unknown }; signature: string };
  solution: { counter: number; derivedKey: string };
};

// Takes the value of the form field "altcha" apart. A value of another shape is BLOKOVÁNO: the test could not change it.
export function unpackAltcha(altcha: string): AltchaSolution {
  const parsed = JSON.parse(Buffer.from(altcha, 'base64').toString('utf8')) as {
    challenge?: { parameters?: { cost?: unknown }; signature?: unknown };
    solution?: { counter?: unknown; derivedKey?: unknown };
  };
  const { challenge, solution } = parsed;
  if (
    challenge === undefined ||
    solution === undefined ||
    typeof challenge.signature !== 'string' ||
    challenge.parameters === undefined ||
    typeof challenge.parameters.cost !== 'number' ||
    typeof solution.counter !== 'number' ||
    typeof solution.derivedKey !== 'string'
  ) {
    throw new Error('BLOKOVÁNO: the ALTCHA solution does not have the shape { challenge: { parameters, signature }, solution: { counter, derivedKey } }');
  }
  return parsed as AltchaSolution;
}

export function packAltcha(solution: AltchaSolution): string {
  return Buffer.from(JSON.stringify(solution), 'utf8').toString('base64');
}

// The one thing that is changed in each of the three altered solutions of TC-03-62; everything else stays as it was.
// (a) the last character of the signature is another hex character
export function withSignatureChanged(altcha: string): string {
  const value = unpackAltcha(altcha);
  const signature = value.challenge.signature;
  const replacement = signature.endsWith('0') ? '1' : '0';
  return packAltcha({ ...value, challenge: { ...value.challenge, signature: `${signature.slice(0, -1)}${replacement}` } });
}

// (b) the counter of the result of the calculation is one higher (still a valid shape, the calculation no longer agrees)
export function withCounterRaised(altcha: string): string {
  const value = unpackAltcha(altcha);
  return packAltcha({ ...value, solution: { ...value.solution, counter: value.solution.counter + 1 } });
}

// (c) the task of the calculation is easier (cost 1); the signature covers every parameter, so it no longer agrees
export function withCostLowered(altcha: string): string {
  const value = unpackAltcha(altcha);
  if (value.challenge.parameters.cost === 1) throw new Error('BLOKOVÁNO: the cost of the challenge is already 1, it cannot be lowered');
  return packAltcha({ ...value, challenge: { ...value.challenge, parameters: { ...value.challenge.parameters, cost: 1 } } });
}

const withKeysReversed = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(withKeysReversed);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).reverse().map(([key, inner]) => [key, withKeysReversed(inner)]));
  }
  return value;
};

// The same solution written another way (TC-03-66): (b) JSON with reversed keys and an indentation, base64 as usual
export function writtenWithOtherOrderAndSpaces(altcha: string): string {
  return Buffer.from(JSON.stringify(withKeysReversed(unpackAltcha(altcha)), null, 2), 'utf8').toString('base64');
}

// (c) JSON with reversed keys, base64 with the alphabet for addresses ("-" and "_") and no "=" at the end
export function writtenUrlSafe(altcha: string): string {
  return Buffer.from(JSON.stringify(withKeysReversed(unpackAltcha(altcha))), 'utf8').toString('base64url');
}

// The value the way the server reads it (app_src/src/modules/protection/api.ts, decode): base64, then JSON.
export function readLikeTheServer(altcha: string): unknown {
  return JSON.parse(Buffer.from(altcha, 'base64').toString('utf8'));
}

// --- the day and the service of the batch ---

// Day D: the first open day from the day after tomorrow, open 08:00 to 20:00 (24 starts of the service of 30 minutes), empty, the
// default rules; an own service of 30 minutes. The weekday and the rules are put back after the test (fixtures.ts, testSettings).
export async function prepareBotDay(env: {
  db: pg.Pool;
  testServices: TestServices;
  testSettings: TestSettings;
}): Promise<{ service: PreparedService; day: CalendarDay }> {
  const day = firstOpenDayFromDayAfterTomorrow();
  await env.testSettings.useRules();
  await env.testSettings.setWeekday(day.iso, { closed: false, ...BOT_DAY_HOURS });
  await requireEmptyDays(env.db, [day.iso]);
  const service = await env.testServices.create({ name: uniqueName('QA masaz'), ...BOT_SERVICE });
  return { service, day };
}

// --- rows of the protection tables ---

// The tables booking_submissions (one row for every saved booking of an address) and altcha_used_challenges (one row for every
// solution that was spent) are not cleaned between tests (docs/decisions.md). A test reads only its own rows (the address of the
// test, the challenge ids of its solutions) and removes them after itself, also when it fails (bot-check-fixtures.ts).
export class BotCheckRows {
  private readonly addresses: string[] = [];
  private readonly challengeIds: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // Call before the first send from the address, so a failing test still cleans up.
  trackAddress(address: string): void {
    this.addresses.push(address);
  }

  // Call for every solution the test works out, before it is sent.
  trackChallengeOf(altcha: string): void {
    this.challengeIds.push(challengeIdOf(altcha));
  }

  // When the bookings of this address were saved (the time the server clock showed), oldest first.
  async savedAt(address: string): Promise<Date[]> {
    const result = await this.db.query('select saved_at from booking_submissions where client_key = $1 order by saved_at', [address]);
    return result.rows.map((row) => row.saved_at as Date);
  }

  async removeAll(): Promise<void> {
    if (this.addresses.length > 0) await this.db.query('delete from booking_submissions where client_key = any($1::text[])', [this.addresses]);
    if (this.challengeIds.length > 0) await this.db.query('delete from altcha_used_challenges where challenge_id = any($1::text[])', [this.challengeIds]);
    this.addresses.length = 0;
    this.challengeIds.length = 0;
  }
}

// --- copies of the captured form ---

export type FormCopy = { client: { name: string; phone: string }; time: string; submission: CapturedSubmission };

// Copies of the captured request of the booking form. Every copy has a client of its own (the name is registered for cleanup
// before anything is sent), its own time, form number and solution; the day, the service and the place are the captured ones.
export class FormCopies {
  constructor(
    private readonly env: { request: APIRequestContext; testBookings: TestBookings; botRows: BotCheckRows },
    private readonly captured: CapturedSubmission,
    private readonly serviceName: string,
  ) {}

  // A new valid solution (worked out at the time the server clock shows now); its challenge id is registered for cleanup.
  async solve(): Promise<string> {
    const altcha = await solvedAltcha(this.env.request);
    this.env.botRows.trackChallengeOf(altcha);
    return altcha;
  }

  // The captured request as it was, with the client who filled it in the browser (nothing of it has been saved).
  asCaptured(client: { name: string; phone: string }, time: string): FormCopy {
    return { client, time, submission: this.captured };
  }

  // A copy for this time with a new client (a new phone unless `phone` is given), a new form number and the given solution
  // (a new one when none is given).
  async prepare(input: { time: string; altcha?: string; phone?: string }): Promise<FormCopy> {
    const client = newClient(this.env.testBookings);
    const phone = input.phone ?? client.phone;
    const altcha = input.altcha ?? (await this.solve());
    const submission = this.captured.withFields({ time: input.time, formToken: randomUUID(), altcha, name: client.name, phone });
    return { client: { name: client.name, phone }, time: input.time, submission };
  }

  // Sends the copy (or `submission`, a changed form of it) and says what the answer is: "saved" or "refused CODE"
  // (support/phone-limit.ts, verdictOf: an answer that is not HTTP 200, or is neither saved nor refused, fails the test).
  async attempt(copy: FormCopy, submission: CapturedSubmission = copy.submission): Promise<string> {
    return this.verdict(copy, await submission.send(this.env.request));
  }

  // Sends one form for each of the times, one after another (never together), each with a client and a solution of its own. Each
  // must be saved; a refusal fails the test with the number of the form. Returns the copies in the order of the times.
  async saveOneByOne(times: string[], phones: Record<number, string> = {}): Promise<FormCopy[]> {
    const saved: FormCopy[] = [];
    for (const [index, time] of times.entries()) {
      const copy = await this.prepare({ time, phone: phones[index] });
      expect(await this.attempt(copy), `form ${index + 1} of ${times.length} (${time}) should be saved`).toBe(SAVED);
      saved.push(copy);
    }
    return saved;
  }

  verdict(copy: FormCopy, answer: Answer): string {
    return verdictOf(answer, { service: this.serviceName, name: copy.client.name, phone: copy.client.phone });
  }
}
