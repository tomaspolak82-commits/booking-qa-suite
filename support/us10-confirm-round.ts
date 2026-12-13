// Rounds of operations on one booking for TC-10-18, TC-10-19 and TC-10-33 (docs/test-cases/US-10-potvrzeni-a-zruseni.md, "Souběh podle
// TK-04", "Souběh čtyř požadavků"). A round prepares a pending booking and one tab of the owner per operation, then either
//  - together: the test holds the lock of bookings (key 4210001), clicks the buttons in the given order, proves that every request left
//    the browser and none has an answer, waits until the database shows two waiting requests and lets the lock go; or
//  - one by one: the first operation is sent alone and answered, then the others send their out-of-date forms in the given order.
// The round only does the work and reads the result; the checks are in the test (every expect is in the body of a test). The judging
// functions here turn the result into a list of problems, empty when the end is one of the allowed ends of the test case.
import type { BrowserContext } from '@playwright/test';
import { AUDIT_ACTION, type Operation, REFUSED_AFTER, type Reason, SUCCESS, us10Texts } from '../data/us10-confirm';
import type { ActionAnswer } from '../pages/action-answer';
import { isSubmission } from '../pages/booking-submission';
import { Us10ConfirmDetail } from '../pages/us10-confirm-detail';
import { Us10ConfirmOverview } from '../pages/us10-confirm-overview';
import { expect, test } from './fixtures';
import type { AuditRecord, BookingRow, NewBooking, Us10ConfirmData } from './us10-confirm-data';
import { startUs10, type Us10StartFixtures } from './us10-confirm-start';
import type { PreparedService } from './services';
import type { BookingWriteLock } from './us16-fixtures';

export type RaceOutcomes = Partial<Record<Operation, string>>;

export type RoundFixtures = Us10StartFixtures & { confirmData: Us10ConfirmData; writeLock: BookingWriteLock };

// Counts the requests of server actions that left the browser and the answers that came back, in every page of the context.
export class SubmissionCount {
  private sentCount = 0;
  private answeredCount = 0;

  constructor(context: BrowserContext) {
    context.on('request', (request) => {
      if (isSubmission(request)) this.sentCount += 1;
    });
    context.on('response', (response) => {
      if (isSubmission(response.request())) this.answeredCount += 1;
    });
  }

  get sent(): number {
    return this.sentCount;
  }

  get answered(): number {
    return this.answeredCount;
  }
}

// What an answer of the owner's form says, as one text: "saved", "error STALE", "confirm" (the first step of the deletion),
// "redirect /sprava" (the deletion went through) or "http <status>" when the answer is not HTTP 200. A redirect has no state in its
// body, so it is read from the header first (pages/action-answer.ts).
export async function outcomeOf(answer: ActionAnswer): Promise<string> {
  if (answer.status !== 200) return `http ${answer.status}`;
  const redirect = answer.redirectTarget();
  if (redirect !== undefined) return `redirect ${redirect}`;
  const state = await answer.state();
  if (state === undefined) return 'no state';
  return state.code === undefined ? state.status : `${state.status} ${state.code}`;
}

// Writes the winner of a round into the output of the test and into its attachments ("Vítěz každého kola se zapíše do výstupu testu").
export async function reportWinner(label: string, text: string): Promise<void> {
  console.log(`${label}: ${text}`);
  await test.info().attach(label, { body: text, contentType: 'text/plain' });
}

// --- judging ---

type ChainState = 'pending' | 'confirmed' | 'cancelled' | 'deleted';

// The records of one booking in the order of writing form a chain: the `before.status` of a record that has one is the state after
// the previous record (a booking starts "pending"); confirming and editing follow only a booking that is not cancelled, nothing follows
// the deletion. Returns the problems and the state the chain ends in.
export function auditChain(audit: AuditRecord[]): { problems: string[]; end: ChainState } {
  const problems: string[] = [];
  let state: ChainState = 'pending';
  for (const entry of audit) {
    if (state === 'deleted') problems.push(`${entry.action} is written after the deletion`);
    const before = entry.before?.status;
    if (before !== undefined && before !== state) problems.push(`${entry.action}: before.status is ${String(before)}, the state after the previous record is ${state}`);
    if (entry.action === 'booking.confirmed') {
      if (state !== 'pending') problems.push(`booking.confirmed follows the state ${state}`);
      state = 'confirmed';
    } else if (entry.action === 'booking.cancelled') {
      if (state === 'cancelled' || state === 'deleted') problems.push(`booking.cancelled follows the state ${state}`);
      state = 'cancelled';
    } else if (entry.action === 'booking.updated') {
      if (state === 'cancelled') problems.push('booking.updated follows a cancellation');
    } else if (entry.action === 'booking.deleted') {
      state = 'deleted';
    } else {
      problems.push(`unexpected record ${entry.action}`);
    }
  }
  return { problems, end: state };
}

const countOf = (audit: AuditRecord[], action: string): number => audit.filter((entry) => entry.action === action).length;
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

export type Verdict = { winner: Operation | undefined; succeeded: Operation[]; problems: string[] };

// The winner is the operation whose result is in the table: confirmed, cancelled, a new note (the booking still pending) or no row.
export function winnerOf(row: BookingRow | undefined): Operation | undefined {
  if (row === undefined) return 'delete';
  if (row.status === 'confirmed') return 'confirm';
  if (row.status === 'cancelled') return 'cancel';
  if (row.note === us10Texts.noteNew) return 'edit';
  return undefined;
}

// Checks (a) to (d) of TC-10-18 for one round: the chain of the records, the row against the end of the chain, one record per operation
// that succeeded and none for a refused one, the answers by the winner, and the result of the winner.
export function judgeRound(input: { operations: Operation[]; outcomes: RaceOutcomes; row: BookingRow | undefined; audit: AuditRecord[]; reason: Reason }): Verdict {
  const { operations, outcomes, row, audit, reason } = input;
  const problems: string[] = [];
  const succeeded = operations.filter((operation) => outcomes[operation] === SUCCESS[operation]);
  const winner = winnerOf(row);
  if (winner === undefined) {
    problems.push('no operation changed the booking');
    return { winner, succeeded, problems };
  }

  // (a) the chain of the records
  const chain = auditChain(audit);
  problems.push(...chain.problems);
  // (b) the row against the end of the chain
  if (row === undefined) {
    if (chain.end !== 'deleted') problems.push(`the row is gone, the chain ends in ${chain.end}`);
  } else if (chain.end !== row.status) {
    problems.push(`the row is ${row.status}, the chain ends in ${chain.end}`);
  }
  // never a confirmed and cancelled booking
  const bothRecords = countOf(audit, 'booking.confirmed') > 0 && countOf(audit, 'booking.cancelled') > 0;
  if (row !== undefined && bothRecords) problems.push('the booking has records of both a confirmation and a cancellation');
  if (row?.status === 'confirmed' && row.cancelledBy !== null) problems.push(`the confirmed booking has cancelled_by ${row.cancelledBy}`);
  // (c) one record for the operation that succeeded, none for the refused ones
  for (const operation of operations) {
    const expected = operation === winner ? 1 : 0;
    const written = countOf(audit, AUDIT_ACTION[operation]);
    if (written !== expected) problems.push(`${operation}: ${written} records ${AUDIT_ACTION[operation]}, expected ${expected}`);
  }
  // (d) the answers by the winner
  for (const operation of operations) {
    const expected = REFUSED_AFTER[winner][operation];
    if (outcomes[operation] !== expected) problems.push(`${operation}: the answer is "${String(outcomes[operation])}", expected "${expected}"`);
  }
  // the result of the winner and the rest of the row unchanged
  if (row !== undefined && winner !== 'edit' && row.note !== us10Texts.notePrevious) {
    problems.push(`the note changed to "${String(row.note)}" though the edit did not win`);
  }
  if (winner === 'cancel' && row?.cancelledBy !== reason) problems.push(`cancelled_by is ${String(row?.cancelledBy)}, the chosen reason is ${reason}`);
  const record = audit.find((entry) => entry.action === AUDIT_ACTION[winner]);
  if (record !== undefined && !hasShapeOf(winner, record, reason)) problems.push(`the record ${record.action} has a wrong before or after`);
  if (winner === 'delete' && (audit.at(-1)?.action !== 'booking.deleted' || audit.at(-1)?.after !== null)) {
    problems.push('the last record of the deleted booking is not booking.deleted with after null');
  }
  return { winner, succeeded, problems };
}

// The before and after of the record of an operation (code api.ts:380-404, 659-665, 717-723, 754-760).
function hasShapeOf(operation: Operation, record: AuditRecord, reason: Reason): boolean {
  if (operation === 'confirm') return record.before?.status === 'pending' && record.after?.status === 'confirmed';
  if (operation === 'cancel') return record.before?.status === 'pending' && record.after?.status === 'cancelled' && record.after?.cancelledBy === reason;
  if (operation === 'edit') return same(record.before, {}) && same(record.after, { changedPersonal: 'note' });
  return record.after === null;
}

export type RoundResult = {
  service: PreparedService;
  day: string;
  booking: NewBooking;
  // The outcome of the first step of the deletion in its tab ("confirm"), when the round has one.
  askOutcome: string | undefined;
  outcomes: RaceOutcomes;
  // Together only: the requests that left the browser and the answers that had come before the lock was let go.
  sentBeforeRelease: number | undefined;
  answeredBeforeRelease: number | undefined;
  row: BookingRow | undefined;
  audit: AuditRecord[];
  verdict: Verdict;
};

export type RoundInput = {
  operations: Operation[];
  // together: the order of the clicks; one by one: the first is sent alone, the others follow in the given order.
  mode: 'together' | 'one by one';
  order: Operation[];
  reason: Reason;
};

export async function playRound(fixtures: RoundFixtures, input: RoundInput): Promise<RoundResult> {
  const { page, confirmData, writeLock } = fixtures;
  const { service, day } = await startUs10(fixtures);
  const booking = await confirmData.addBooking({ service, isoDay: day, from: '10:00', to: '11:00', status: 'pending', note: us10Texts.notePrevious });

  const tabs = new Map<Operation, Us10ConfirmDetail>();
  let askOutcome: string | undefined;
  for (const [index, operation] of input.operations.entries()) {
    const tab = new Us10ConfirmDetail(index === 0 ? page : await page.context().newPage());
    await tab.open(booking.id);
    const answer = await tab.prepare(operation, input.reason);
    if (answer !== undefined) askOutcome = await outcomeOf(answer);
    tabs.set(operation, tab);
  }
  const tabOf = (operation: Operation): Us10ConfirmDetail => {
    const tab = tabs.get(operation);
    if (tab === undefined) throw new Error(`the round has no tab for the operation ${operation}`);
    return tab;
  };

  const outcomes: RaceOutcomes = {};
  let sentBeforeRelease: number | undefined;
  let answeredBeforeRelease: number | undefined;
  if (input.mode === 'together') {
    const traffic = new SubmissionCount(page.context());
    await writeLock.hold();
    const started: [Operation, Promise<ActionAnswer>][] = [];
    for (const operation of input.order) started.push([operation, (await tabOf(operation).startOperation(operation, booking.name)).answer]);
    // Every request has left the browser and none has an answer: the lock is still held, so they all overlap at the server.
    await expect.poll(() => traffic.sent, { message: 'not every request of the round left the browser' }).toBe(input.order.length);
    sentBeforeRelease = traffic.sent;
    answeredBeforeRelease = traffic.answered;
    await writeLock.releaseWhenTwoWait();
    for (const [operation, answer] of started) outcomes[operation] = await outcomeOf(await answer);
  } else {
    for (const operation of input.order) outcomes[operation] = await outcomeOf(await tabOf(operation).sendOperation(operation, booking.name));
  }

  const row = await confirmData.find(booking.id);
  const audit = await confirmData.audit(booking.id);
  const verdict = judgeRound({ operations: input.operations, outcomes, row, audit, reason: input.reason });
  return { service, day, booking, askOutcome, outcomes, sentBeforeRelease, answeredBeforeRelease, row, audit, verdict };
}

// --- TC-10-33: the edit of the note from the detail and the confirmation from the overview at once ---

export type EditConfirmResult = {
  booking: NewBooking;
  editOutcome: string;
  confirmHttpStatus: number;
  row: BookingRow;
  audit: AuditRecord[];
  // "edit, then confirmation" or "confirmation, then the edit was refused"; empty problems list means one of the two allowed ends.
  winner: string;
  problems: string[];
};

export async function playEditAndConfirm(fixtures: RoundFixtures, input: { editFirst: boolean }): Promise<EditConfirmResult> {
  const { page, confirmData, writeLock } = fixtures;
  const { service, day } = await startUs10(fixtures);
  const booking = await confirmData.addBooking({ service, isoDay: day, from: '10:00', to: '11:00', status: 'pending', note: us10Texts.notePrevious });

  // Tab A: the detail with the note changed; tab B: the overview of the day with the button "Potvrdit" of the row.
  const detail = new Us10ConfirmDetail(page);
  await detail.open(booking.id);
  await detail.changeNote(us10Texts.noteNew);
  const overview = new Us10ConfirmOverview(await page.context().newPage());
  await overview.openDay(day);
  await expect(overview.dayRow(day, booking.name)).toBeVisible();

  await writeLock.hold();
  const startEdit = (): Promise<{ answer: Promise<ActionAnswer> }> => detail.startOperation('edit', booking.name);
  const startConfirm = (): Promise<{ answer: Promise<ActionAnswer> }> => overview.startConfirmInDayRow(booking.name);
  const first = input.editFirst ? await startEdit() : await startConfirm();
  const second = input.editFirst ? await startConfirm() : await startEdit();
  await writeLock.releaseWhenTwoWait();
  const editAnswer = input.editFirst ? first : second;
  const confirmAnswer = input.editFirst ? second : first;
  const editOutcome = await outcomeOf(await editAnswer.answer);
  const confirmHttpStatus = (await confirmAnswer.answer).status;

  const row = await confirmData.row(booking.id);
  const audit = await confirmData.audit(booking.id);
  const problems: string[] = [];
  const actions = audit.map((entry) => entry.action);
  const edited = row.note === us10Texts.noteNew;
  if (row.status !== 'confirmed') problems.push(`the booking is ${row.status}, not confirmed`);
  if (edited) {
    if (row.version !== 3) problems.push(`version ${row.version}, expected 3`);
    if (!same(actions, ['booking.updated', 'booking.confirmed'])) problems.push(`records ${actions.join(', ')}, expected booking.updated, booking.confirmed`);
    if (editOutcome !== SUCCESS.edit) problems.push(`the edit answered "${editOutcome}", expected "${SUCCESS.edit}"`);
    const updated = audit.find((entry) => entry.action === 'booking.updated');
    if (updated !== undefined && !(same(updated.before, {}) && same(updated.after, { changedPersonal: 'note' }))) problems.push('the update record has a wrong before or after');
  } else {
    if (row.note !== us10Texts.notePrevious) problems.push(`the note is "${String(row.note)}"`);
    if (row.version !== 2) problems.push(`version ${row.version}, expected 2`);
    if (!same(actions, ['booking.confirmed'])) problems.push(`records ${actions.join(', ')}, expected booking.confirmed only`);
    if (editOutcome !== 'error STALE') problems.push(`the edit answered "${editOutcome}", expected "error STALE"`);
  }
  const confirmed = audit.find((entry) => entry.action === 'booking.confirmed');
  if (confirmed !== undefined && confirmed.before?.status !== 'pending') problems.push('the confirmation record has a wrong before');
  return { booking, editOutcome, confirmHttpStatus, row, audit, winner: edited ? 'edit, then confirmation' : 'confirmation, then the edit was refused', problems };
}
