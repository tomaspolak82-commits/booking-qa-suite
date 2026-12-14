// US-10 AK10: confirmation, cancellation, edit and deletion of the same booking at once (and one after another from out-of-date tabs):
// exactly one order counts, the result and the audit records match it, and a confirmed cancelled booking never exists.
// Test cases: docs/test-cases/US-10-potvrzeni-a-zruseni.md (TC-10-18, TC-10-19, TC-10-33).
// A test case that repeats a round is written as one test per round: a round is a login, up to four tabs and a race, and a test has 30 s.
// Every round of a race is made as in TK-04: the test holds the lock of bookings (key 4210001), clicks, proves that all requests left the
// browser and none has an answer, waits for two waiting requests, lets the lock go, and judges the end by the allowed ends (it does not
// decide which click wins; the winner is written to the output).
import type { Browser } from '@playwright/test';
import { codes, OFFER_STUDIO, type Operation } from '../../data/us10-confirm';
import { Us10ConfirmClientOffer } from '../../pages/us10-confirm-client-offer';
import { newClientContext, secondClientAddress } from '../../support/second-client';
import { expect, test } from '../../support/us10-confirm-fixtures';
import { playEditAndConfirm, playRound, reportWinner } from '../../support/us10-confirm-round';

const ALL: Operation[] = ['confirm', 'cancel', 'edit', 'delete'];
const PAIR: Operation[] = ['confirm', 'cancel'];

// The times a client is offered at the studio for the day, read in a context of its own.
async function offeredToClient(browser: Browser, serviceName: string, day: string): Promise<string[]> {
  const clientContext = await newClientContext(browser, secondClientAddress());
  try {
    return await new Us10ConfirmClientOffer(await clientContext.newPage()).timesFor(OFFER_STUDIO, serviceName, day);
  } finally {
    await clientContext.close();
  }
}

// --- TC-10-18: four operations, three rounds at once and four rounds one by one ---

// TC-10-18
// US-10/AK10: Když přijdou současně potvrzení, zrušení, úprava a smazání téže rezervace, pak platí právě jedno pořadí a výsledek i auditní záznamy odpovídají tomuto pořadí; nikdy nevznikne potvrzená zrušená rezervace. (zdroj: M-3/AK7)
test(
  'four operations at once, clicked as confirm, cancel, edit, delete: one wins, the rest are refused and the audit matches',
  { tag: ['@US-10', '@US-10/AK10', '@M-3/AK7', '@TC-10-18', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock }) => {
    const round = await playRound(
      { page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock },
      { operations: ALL, mode: 'together', order: ['confirm', 'cancel', 'edit', 'delete'], reason: 'owner' },
    );
    await reportWinner('TC-10-18 round 1 (confirm, cancel, edit, delete)', `winner: ${String(round.verdict.winner)}; answers: ${JSON.stringify(round.outcomes)}`);
    expect(round.askOutcome, 'the first step of the deletion in its tab').toBe('confirm');
    expect(round.sentBeforeRelease, 'requests that left the browser').toBe(4);
    expect(round.answeredBeforeRelease, 'answers before the lock was let go').toBe(0);
    expect(round.verdict.succeeded, 'exactly one operation succeeded').toHaveLength(1);
    expect(round.verdict.problems).toEqual([]);
  },
);

// TC-10-18
// US-10/AK10: Když přijdou současně potvrzení, zrušení, úprava a smazání téže rezervace, pak platí právě jedno pořadí a výsledek i auditní záznamy odpovídají tomuto pořadí; nikdy nevznikne potvrzená zrušená rezervace. (zdroj: M-3/AK7)
test(
  'four operations at once, clicked as delete, edit, cancel, confirm: one wins, the rest are refused and the audit matches',
  { tag: ['@US-10', '@US-10/AK10', '@M-3/AK7', '@TC-10-18'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock }) => {
    const round = await playRound(
      { page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock },
      { operations: ALL, mode: 'together', order: ['delete', 'edit', 'cancel', 'confirm'], reason: 'owner' },
    );
    await reportWinner('TC-10-18 round 2 (delete, edit, cancel, confirm)', `winner: ${String(round.verdict.winner)}; answers: ${JSON.stringify(round.outcomes)}`);
    expect(round.askOutcome, 'the first step of the deletion in its tab').toBe('confirm');
    expect(round.sentBeforeRelease, 'requests that left the browser').toBe(4);
    expect(round.answeredBeforeRelease, 'answers before the lock was let go').toBe(0);
    expect(round.verdict.succeeded, 'exactly one operation succeeded').toHaveLength(1);
    expect(round.verdict.problems).toEqual([]);
  },
);

// TC-10-18
// US-10/AK10: Když přijdou současně potvrzení, zrušení, úprava a smazání téže rezervace, pak platí právě jedno pořadí a výsledek i auditní záznamy odpovídají tomuto pořadí; nikdy nevznikne potvrzená zrušená rezervace. (zdroj: M-3/AK7)
test(
  'four operations at once, clicked as cancel, confirm, delete, edit: one wins, the rest are refused and the audit matches',
  { tag: ['@US-10', '@US-10/AK10', '@M-3/AK7', '@TC-10-18'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock }) => {
    const round = await playRound(
      { page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock },
      { operations: ALL, mode: 'together', order: ['cancel', 'confirm', 'delete', 'edit'], reason: 'owner' },
    );
    await reportWinner('TC-10-18 round 3 (cancel, confirm, delete, edit)', `winner: ${String(round.verdict.winner)}; answers: ${JSON.stringify(round.outcomes)}`);
    expect(round.askOutcome, 'the first step of the deletion in its tab').toBe('confirm');
    expect(round.sentBeforeRelease, 'requests that left the browser').toBe(4);
    expect(round.answeredBeforeRelease, 'answers before the lock was let go').toBe(0);
    expect(round.verdict.succeeded, 'exactly one operation succeeded').toHaveLength(1);
    expect(round.verdict.problems).toEqual([]);
  },
);

// TC-10-18
// US-10/AK10: Když přijdou současně potvrzení, zrušení, úprava a smazání téže rezervace, pak platí právě jedno pořadí a výsledek i auditní záznamy odpovídají tomuto pořadí; nikdy nevznikne potvrzená zrušená rezervace. (zdroj: M-3/AK7)
// Řízené kolo bez souběhu: uspěje potvrzení, ostatní tři pošlou zastaralé formuláře.
test(
  'one by one, the confirmation wins and the stale cancellation, edit and deletion are refused as out of date',
  { tag: ['@US-10', '@US-10/AK10', '@M-3/AK7', '@TC-10-18'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock }) => {
    const round = await playRound(
      { page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock },
      { operations: ALL, mode: 'one by one', order: ['confirm', 'cancel', 'edit', 'delete'], reason: 'owner' },
    );
    await reportWinner('TC-10-18 controlled round (confirm wins)', `winner: ${String(round.verdict.winner)}; answers: ${JSON.stringify(round.outcomes)}`);
    expect(round.askOutcome, 'the first step of the deletion in its tab').toBe('confirm');
    expect(round.verdict.winner).toBe('confirm');
    expect(round.verdict.succeeded, 'exactly one operation succeeded').toEqual(['confirm']);
    expect(round.verdict.problems).toEqual([]);
  },
);

// TC-10-18
// US-10/AK10: Když přijdou současně potvrzení, zrušení, úprava a smazání téže rezervace, pak platí právě jedno pořadí a výsledek i auditní záznamy odpovídají tomuto pořadí; nikdy nevznikne potvrzená zrušená rezervace. (zdroj: M-3/AK7)
// Řízené kolo bez souběhu: uspěje zrušení, ostatní tři pošlou zastaralé formuláře.
test(
  'one by one, the cancellation wins and the stale confirmation, edit and deletion are refused',
  { tag: ['@US-10', '@US-10/AK10', '@M-3/AK7', '@TC-10-18'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock }) => {
    const round = await playRound(
      { page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock },
      { operations: ALL, mode: 'one by one', order: ['cancel', 'confirm', 'edit', 'delete'], reason: 'owner' },
    );
    await reportWinner('TC-10-18 controlled round (cancel wins)', `winner: ${String(round.verdict.winner)}; answers: ${JSON.stringify(round.outcomes)}`);
    expect(round.askOutcome, 'the first step of the deletion in its tab').toBe('confirm');
    expect(round.verdict.winner).toBe('cancel');
    expect(round.verdict.succeeded, 'exactly one operation succeeded').toEqual(['cancel']);
    expect(round.verdict.problems).toEqual([]);
  },
);

// TC-10-18
// US-10/AK10: Když přijdou současně potvrzení, zrušení, úprava a smazání téže rezervace, pak platí právě jedno pořadí a výsledek i auditní záznamy odpovídají tomuto pořadí; nikdy nevznikne potvrzená zrušená rezervace. (zdroj: M-3/AK7)
// Řízené kolo bez souběhu: uspěje úprava, ostatní tři pošlou zastaralé formuláře.
test(
  'one by one, the edit wins and the stale confirmation, cancellation and deletion are refused',
  { tag: ['@US-10', '@US-10/AK10', '@M-3/AK7', '@TC-10-18'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock }) => {
    const round = await playRound(
      { page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock },
      { operations: ALL, mode: 'one by one', order: ['edit', 'confirm', 'cancel', 'delete'], reason: 'owner' },
    );
    await reportWinner('TC-10-18 controlled round (edit wins)', `winner: ${String(round.verdict.winner)}; answers: ${JSON.stringify(round.outcomes)}`);
    expect(round.askOutcome, 'the first step of the deletion in its tab').toBe('confirm');
    expect(round.verdict.winner).toBe('edit');
    expect(round.verdict.succeeded, 'exactly one operation succeeded').toEqual(['edit']);
    expect(round.verdict.problems).toEqual([]);
  },
);

// TC-10-18
// US-10/AK10: Když přijdou současně potvrzení, zrušení, úprava a smazání téže rezervace, pak platí právě jedno pořadí a výsledek i auditní záznamy odpovídají tomuto pořadí; nikdy nevznikne potvrzená zrušená rezervace. (zdroj: M-3/AK7)
// Řízené kolo bez souběhu: uspěje smazání (přesměrování na přehled), ostatní tři pošlou zastaralé formuláře.
test(
  'one by one, the deletion wins and the stale confirmation, cancellation and edit are refused as not found',
  { tag: ['@US-10', '@US-10/AK10', '@M-3/AK7', '@TC-10-18'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock }) => {
    const round = await playRound(
      { page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock },
      { operations: ALL, mode: 'one by one', order: ['delete', 'confirm', 'cancel', 'edit'], reason: 'owner' },
    );
    await reportWinner('TC-10-18 controlled round (delete wins)', `winner: ${String(round.verdict.winner)}; answers: ${JSON.stringify(round.outcomes)}`);
    expect(round.askOutcome, 'the first step of the deletion in its tab').toBe('confirm');
    expect(round.verdict.winner).toBe('delete');
    expect(round.verdict.succeeded, 'exactly one operation succeeded').toEqual(['delete']);
    expect(round.row, 'a deleted booking has no row').toBeUndefined();
    expect(round.verdict.problems).toEqual([]);
  },
);

// --- TC-10-19: confirmation against cancellation, both orders at once and both winners one by one ---

// TC-10-19
// US-10/AK10: Když přijdou současně potvrzení, zrušení, úprava a smazání téže rezervace, pak platí právě jedno pořadí a výsledek i auditní záznamy odpovídají tomuto pořadí; nikdy nevznikne potvrzená zrušená rezervace. (zdroj: M-3/AK7)
test(
  'confirmation and cancellation at once, confirmation clicked first: the booking is confirmed or cancelled, never both',
  { tag: ['@US-10', '@US-10/AK10', '@M-3/AK7', '@TC-10-19'] },
  async ({ page, browser, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock }) => {
    const round = await playRound(
      { page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock },
      { operations: PAIR, mode: 'together', order: ['confirm', 'cancel'], reason: 'client' },
    );
    await reportWinner('TC-10-19 round 1 (confirm, cancel)', `winner: ${String(round.verdict.winner)}; answers: ${JSON.stringify(round.outcomes)}`);
    expect(round.sentBeforeRelease, 'requests that left the browser').toBe(2);
    expect(round.answeredBeforeRelease, 'answers before the lock was let go').toBe(0);
    expect(round.verdict.succeeded, 'exactly one operation succeeded').toHaveLength(1);
    expect(round.verdict.problems).toEqual([]);
    // The time is offered exactly when the booking is cancelled
    const times = await offeredToClient(browser, round.service.name, round.day);
    expect(times.includes('10:00')).toBe(round.verdict.winner === 'cancel');
  },
);

// TC-10-19
// US-10/AK10: Když přijdou současně potvrzení, zrušení, úprava a smazání téže rezervace, pak platí právě jedno pořadí a výsledek i auditní záznamy odpovídají tomuto pořadí; nikdy nevznikne potvrzená zrušená rezervace. (zdroj: M-3/AK7)
test(
  'confirmation and cancellation at once, cancellation clicked first: the booking is confirmed or cancelled, never both',
  { tag: ['@US-10', '@US-10/AK10', '@M-3/AK7', '@TC-10-19'] },
  async ({ page, browser, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock }) => {
    const round = await playRound(
      { page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock },
      { operations: PAIR, mode: 'together', order: ['cancel', 'confirm'], reason: 'client' },
    );
    await reportWinner('TC-10-19 round 2 (cancel, confirm)', `winner: ${String(round.verdict.winner)}; answers: ${JSON.stringify(round.outcomes)}`);
    expect(round.sentBeforeRelease, 'requests that left the browser').toBe(2);
    expect(round.answeredBeforeRelease, 'answers before the lock was let go').toBe(0);
    expect(round.verdict.succeeded, 'exactly one operation succeeded').toHaveLength(1);
    expect(round.verdict.problems).toEqual([]);
    const times = await offeredToClient(browser, round.service.name, round.day);
    expect(times.includes('10:00')).toBe(round.verdict.winner === 'cancel');
  },
);

// TC-10-19
// US-10/AK10: Když přijdou současně potvrzení, zrušení, úprava a smazání téže rezervace, pak platí právě jedno pořadí a výsledek i auditní záznamy odpovídají tomuto pořadí; nikdy nevznikne potvrzená zrušená rezervace. (zdroj: M-3/AK7)
// Řízené kolo: potvrzení uspěje, zastaralé zrušení skončí STALE a čas se dál nenabízí.
test(
  'one by one, the confirmation wins: the stale cancellation is refused as out of date and 10:00 is not offered',
  { tag: ['@US-10', '@US-10/AK10', '@M-3/AK7', '@TC-10-19'] },
  async ({ page, browser, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock }) => {
    const round = await playRound(
      { page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock },
      { operations: PAIR, mode: 'one by one', order: ['confirm', 'cancel'], reason: 'client' },
    );
    await reportWinner('TC-10-19 controlled round (confirm wins)', `winner: ${String(round.verdict.winner)}; answers: ${JSON.stringify(round.outcomes)}`);
    expect(round.verdict.winner).toBe('confirm');
    expect(round.outcomes.cancel).toBe(`error ${codes.stale}`);
    expect(round.verdict.problems).toEqual([]);
    expect(await offeredToClient(browser, round.service.name, round.day)).not.toContain('10:00');
  },
);

// TC-10-19
// US-10/AK10: Když přijdou současně potvrzení, zrušení, úprava a smazání téže rezervace, pak platí právě jedno pořadí a výsledek i auditní záznamy odpovídají tomuto pořadí; nikdy nevznikne potvrzená zrušená rezervace. (zdroj: M-3/AK7)
// Řízené kolo: zrušení uspěje, zastaralé potvrzení skončí NOT_PENDING a čas se nabízí.
test(
  'one by one, the cancellation wins: the stale confirmation is refused as not pending and 10:00 is offered',
  { tag: ['@US-10', '@US-10/AK10', '@M-3/AK7', '@TC-10-19'] },
  async ({ page, browser, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock }) => {
    const round = await playRound(
      { page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock },
      { operations: PAIR, mode: 'one by one', order: ['cancel', 'confirm'], reason: 'client' },
    );
    await reportWinner('TC-10-19 controlled round (cancel wins)', `winner: ${String(round.verdict.winner)}; answers: ${JSON.stringify(round.outcomes)}`);
    expect(round.verdict.winner).toBe('cancel');
    expect(round.outcomes.confirm).toBe(`error ${codes.notPending}`);
    expect(round.row).toMatchObject({ status: 'cancelled', cancelledBy: 'client' });
    expect(round.verdict.problems).toEqual([]);
    expect(await offeredToClient(browser, round.service.name, round.day)).toContain('10:00');
  },
);

// --- TC-10-33: the edit of the note from the detail and the confirmation from the overview at once ---

// TC-10-33
// US-10/AK10: Když přijdou současně potvrzení, zrušení, úprava a smazání téže rezervace, pak platí právě jedno pořadí a výsledek i auditní záznamy odpovídají tomuto pořadí; nikdy nevznikne potvrzená zrušená rezervace. (zdroj: M-3/AK7)
test(
  'edit from the detail and confirmation from the overview at once, edit clicked first: one of the two allowed orders',
  { tag: ['@US-10', '@US-10/AK10', '@M-3/AK7', '@TC-10-33'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock }) => {
    const round = await playEditAndConfirm({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock }, { editFirst: true });
    await reportWinner('TC-10-33 round 1 (edit clicked first)', `${round.winner}; edit answered "${round.editOutcome}"`);
    expect(round.confirmHttpStatus, 'the answer of the confirmation from the overview').toBe(200);
    expect(round.row.status).toBe('confirmed');
    expect(round.problems).toEqual([]);
  },
);

// TC-10-33
// US-10/AK10: Když přijdou současně potvrzení, zrušení, úprava a smazání téže rezervace, pak platí právě jedno pořadí a výsledek i auditní záznamy odpovídají tomuto pořadí; nikdy nevznikne potvrzená zrušená rezervace. (zdroj: M-3/AK7)
test(
  'edit from the detail and confirmation from the overview at once, confirmation clicked first: one of the two allowed orders',
  { tag: ['@US-10', '@US-10/AK10', '@M-3/AK7', '@TC-10-33'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock }) => {
    const round = await playEditAndConfirm({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock }, { editFirst: false });
    await reportWinner('TC-10-33 round 2 (confirmation clicked first)', `${round.winner}; edit answered "${round.editOutcome}"`);
    expect(round.confirmHttpStatus, 'the answer of the confirmation from the overview').toBe(200);
    expect(round.row.status).toBe('confirmed');
    expect(round.problems).toEqual([]);
  },
);
