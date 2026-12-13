// The operations of the administration the tests of TK-02-opravneni-spravy send without the right to (docs/test-cases/TK-02-opravneni-spravy.md,
// "Matice operací správy" and "Požadavek mimo prohlížeč"). One Op is one operation in one phase: the request the owner's form sends (captured
// from a sample record in the browser), its copy aimed at a record of the test that must stay as it is ("refused", sent without the right
// to) and its copy aimed at another record, sent with the valid session ("control": the copy is a working request, so the refusal was
// caused by the missing right and not by a broken copy). The builders are in the modules tk02-perm-ops-*.ts and prepare the records of the
// three roles themselves. Nothing here asserts: support/tk02-perm-checks.ts sends the requests and reports problems, the tests assert.
import type { Playwright } from '@playwright/test';
import type { Copy, Reply } from './tk02-http';
import type { PermEnv } from './tk02-perm-env';
import type { Booking } from './tk02-records';

// What the control copy must give with the valid session.
export type ControlOutcome =
  | { kind: 'state'; status: 'saved' | 'confirm'; changes: boolean; affectedCount?: number }
  | { kind: 'redirect'; to: RegExp; changes: boolean }
  | { kind: 'page'; changes: boolean };

export type Op = {
  name: string;
  // Aimed at the record that must stay as it is; the test adds the cookie (or none) before sending.
  refused: Copy;
  // 'state': the answer is the state of the form (error, NOT_LOGGED_IN); 'page': the answer is the redrawn page (confirmAction).
  shape: 'state' | 'page';
  // Values of the target the refused request does not carry itself: no answer to it may hold them.
  secrets: string[];
  readTarget: () => Promise<string>;
  // The working copy aimed at the control record; it may first ask the server with the valid session (fingerprint of a second step).
  control: (playwright: Playwright, validCookie: string) => Promise<Copy>;
  readControl: () => Promise<string>;
  outcome: ControlOutcome;
  // The text of the answer of the server to the sample sending in the browser (only where a test needs it).
  sampleAnswer?: string;
  // A copy with values the application refuses as invalid and the code of the error it gives for them with a valid session (TC-02-73: without a
  // login the same copy gets the error about the login, so the sender learns nothing of the rules of the form).
  invalid?: { copy: Copy; code: string };
};

// Three own days of one operation: the browser works on the sample day, the refused copy aims at the target day, the control copy at the control day.
export type DayRoles = { sample: string; target: string; control: string };

export function takeRoles(env: PermEnv): DayRoles {
  return { sample: env.takeDay(), target: env.takeDay(), control: env.takeDay() };
}

// The fingerprint of a first step: a question without it is not the answer the control branch relies on (BLOKOVÁNO).
export function fingerprintOf(reply: Reply): string {
  const value = reply.state()?.fingerprint;
  if (typeof value !== 'string' || value === '') {
    throw new Error(`BLOKOVÁNO: the first step did not answer with a fingerprint (HTTP ${reply.status}, state ${reply.statusOfState()}/${reply.codeOfState()})`);
  }
  return value;
}

export const identity = (booking: Booking): string[] => [booking.name, booking.phone];

// A booking as a whole row and the cards that exist for its name and phone (a confirmation would make one).
export function bookingState(env: PermEnv, booking: Booking): () => Promise<string> {
  return async () => `${await env.tk02.booking(booking.id)} cards: ${await env.tk02.cardCountWithPhone(booking.phone)}/${await env.tk02.cardCountWithName(booking.name)}`;
}

// The card a confirmation of this booking makes is the test's own: found and removed by its phone and name.
export function trackCardsOf(env: PermEnv, ...bookings: Booking[]): void {
  for (const booking of bookings) {
    env.records.trackCardPhone(booking.phone);
    env.records.trackCardName(booking.name);
  }
}

// The second step of a target with a fingerprint the valid session got for that very target: the question of the first step is sent with the valid
// session (it only asks), and the second step without the right carries the answer. Used by TC-02-70 and TC-02-78 ("otisk sám smazání neumožní").
export async function withValidFingerprint(env: PermEnv, first: Op, second: Op): Promise<Op> {
  const asked = await first.refused.withCookieHeader(env.valid).send(env.playwright);
  return { ...second, name: `${second.name} with a valid fingerprint`, refused: second.refused.withFields({ confirm: fingerprintOf(asked) }) };
}
