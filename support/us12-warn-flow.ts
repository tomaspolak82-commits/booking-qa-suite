// Helpers of the batch US-12 "upozornění a potvrzení pravidel" (docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md, "Pro automatizaci"):
// the shape of an answer of the owner's action, the proof that nothing was saved after a warning, the field "confirm" of a sending, the
// bookings and blocks of somebody else written as a precondition, the days of the tests and the reading of the server clock.
// No assertion here: the tests compare what these helpers return.
import { randomUUID } from 'node:crypto';
import type { Request } from '@playwright/test';
import { SubmittedForm } from '../pages/booking-submission';
import { type CalendarDay, pragueInstant } from './dates';
import { requireEmptyDays } from './empty-days';
import type { TestBookings } from './bookings';
import { uniquePhone } from './phones';
import { type PreparedService, uniqueName } from './services';
import type { Reply } from './us12-copies';
import type { Us12Data } from './us12-data';
import type { Env, Written } from './us12-start';

const MINUTE = 60_000;

// --- the answer of the action ---

export type ReplyShape = { http?: number; status: string; code?: string; violations?: string[]; hasFingerprint?: boolean };

// What a test compares: HTTP status, the state (`confirm`, `error`, `saved`), the code of an error, the broken rules (sorted: the order of
// the list is not part of the criterion) and whether there is a fingerprint. An answer that is a move to another page has the state `redirect`.
export function shapeOf(reply: Reply): ReplyShape {
  const state = reply.state;
  if (state === undefined) return { status: reply.redirect === undefined ? 'no-state' : 'redirect' };
  return {
    http: reply.status,
    status: state.status,
    code: state.code,
    violations: state.violations === undefined ? undefined : [...state.violations].sort(),
    hasFingerprint: state.fingerprint !== undefined && state.fingerprint !== '',
  };
}

// The shape of the warning with exactly these broken rules.
export const asksFor = (...violations: string[]): ReplyShape => ({ http: 200, status: 'confirm', violations: [...violations].sort(), hasFingerprint: true });

// The shape of a refusal with this code (an overlap, a time that does not exist once): no warning, no fingerprint.
export const refusedWith = (code: string): ReplyShape => ({ http: 200, status: 'error', code, hasFingerprint: false });

// The shape of a saved edit.
export const SAVED_EDIT: ReplyShape = { http: 200, status: 'saved', hasFingerprint: false };

// The shape of a saved new booking: the answer is a move to its detail.
export const MOVED_TO_DETAIL: ReplyShape = { status: 'redirect' };

// The fingerprint of a warning; an answer without one stops the test with a clear message.
export function fingerprintOf(reply: Reply): string {
  const fingerprint = reply.state?.fingerprint;
  if (fingerprint === undefined || fingerprint === '') throw new Error(`the answer carries no fingerprint (state: ${JSON.stringify(reply.state)})`);
  return fingerprint;
}

// --- the sendings of the browser ---

// The last sending the browser started.
export function lastSending(sent: Request[]): Request {
  const last = sent.at(-1);
  if (last === undefined) throw new Error('the browser started no sending');
  return last;
}

// The value of the field "confirm" of a sending (the fingerprint of the warning, or undefined when the sending carries none).
export function confirmOf(request: Request): string | undefined {
  return new SubmittedForm(request.postDataBuffer()?.toString('utf8') ?? '').fieldValue('confirm');
}

// --- nothing saved ---

// How many bookings and cards of the card file this client has: after a warning both are zero.
export async function savedOf(us12: Us12Data, client: Written): Promise<{ bookings: number; cards: number }> {
  return {
    bookings: (await us12.bookingsNamed(client.name)).length,
    cards: (await us12.cardsNamed(client.name)).length + (await us12.cardsWithPhone(client.phone)).length,
  };
}

export const NOTHING = { bookings: 0, cards: 0 } as const;

// --- time ---

// The instant of a Prague time of a day that exists once, in milliseconds (computed by the suite, not by the application).
export const instantMs = (isoDay: string, time: string): number => pragueInstant(isoDay, time).getTime();

export const plusMinutes = (ms: number, minutes: number): number => ms + minutes * MINUTE;

// The days of a test are open 9:00 to 17:00 and hold nothing of anybody else (the schedule is put back by the fixture `rules`).
export async function prepareDays(env: Pick<Env, 'db' | 'rules'>, days: CalendarDay[], hours: { opensAt: string; closesAt: string } = { opensAt: '09:00', closesAt: '17:00' }): Promise<void> {
  for (const day of days) await env.rules.openWeekdayOf(day, hours.opensAt, hours.closesAt);
  await requireEmptyDays(env.db, days.map((day) => day.iso));
}

// The clock of the server, read (GET answers the moment the application sees).
export class ClockReader {
  constructor(private readonly url: string) {}

  async now(): Promise<Date> {
    const response = await fetch(this.url);
    if (!response.ok) throw new Error(`the clock of the server refused GET: ${response.status} ${await response.text()}`);
    const body = (await response.json()) as { now?: unknown };
    if (typeof body.now !== 'string') throw new Error(`the clock of the server gave no moment: ${JSON.stringify(body)}`);
    return new Date(body.now);
  }

  // The test case sets a minute and judges the answer only if the clock was still in that minute when the answer came. A slower run is
  // BLOKOVÁNO (the precondition did not hold), not a failure of the application.
  async requireStillInMinute(isoDay: string, time: string): Promise<void> {
    const from = instantMs(isoDay, time);
    const now = (await this.now()).getTime();
    if (now < from || now >= from + MINUTE) {
      throw new Error(`BLOKOVÁNO: pomalý běh, hranice minuty se minula (čas serveru ${new Date(now).toISOString()}, má být ${isoDay} ${time} pražského času), zopakovat`);
    }
  }
}

// --- somebody else's data as a precondition ---

// A booking of somebody else written straight into the table: unique name and phone, an address when it is at the client.
export async function placeBooking(
  testBookings: TestBookings,
  service: PreparedService,
  input: { isoDay: string; from: string; to: string; status: 'pending' | 'confirmed' | 'cancelled'; location: 'client_home' | 'studio'; note?: string },
): Promise<{ id: string; name: string }> {
  const name = uniqueName('QA Pravidla cizi');
  const id = await testBookings.insertOccupying({
    service,
    isoDay: input.isoDay,
    from: input.from,
    to: input.to,
    status: input.status,
    location: input.location,
    address: input.location === 'client_home' ? 'QA Ulice 7, Praha' : null,
    customerName: name,
    customerPhone: uniquePhone(),
    note: input.note ?? null,
  });
  return { id, name };
}

// A form number for a copy of a request.
export const newFormToken = (): string => randomUUID();
