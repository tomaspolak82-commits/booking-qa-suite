// Operations on one booking (TK-02 AK2, AK4, AK8): confirm, cancel, edit, delete in two steps, assign a client and write a booking by hand.
// Each builder prepares a sample (the browser works on it), a target (the refused copy aims at it) and a control (the working copy aims at it).
import { randomUUID } from 'node:crypto';
import { uniquePhone } from './phones';
import { uniqueName } from './services';
import { bookingState, fingerprintOf, identity, type Op, trackCardsOf } from './tk02-perm-op';
import type { PermEnv } from './tk02-perm-env';
import type { Booking, Card } from './tk02-records';

// confirmAction: "Potvrdit" in the bar of the overview. The answer is the redrawn page, not a state (TC-02-64).
export async function confirmFromBar(env: PermEnv): Promise<Op> {
  const sample = await env.booking('pending');
  const target = await env.booking('pending');
  const control = await env.booking('pending');
  trackCardsOf(env, sample, control);
  const captured = await env.owner.confirmFromBar(sample.name);
  return {
    name: 'confirmAction',
    shape: 'page',
    refused: captured.copy.withFields({ bookingId: target.id }),
    secrets: identity(target),
    readTarget: bookingState(env, target),
    control: async () => captured.copy.withFields({ bookingId: control.id }),
    readControl: bookingState(env, control),
    outcome: { kind: 'page', changes: true },
    sampleAnswer: captured.answer,
  };
}

// confirmFromDetailAction: "Potvrdit" in the detail of a booking (TC-02-63).
export async function confirmFromDetail(env: PermEnv): Promise<Op> {
  const sample = await env.booking('pending');
  const target = await env.booking('pending');
  const control = await env.booking('pending');
  trackCardsOf(env, sample, control);
  const copy = await env.owner.confirmFromDetail(sample.id, sample.name);
  return {
    name: 'confirmFromDetailAction',
    shape: 'state',
    refused: copy.withFields({ bookingId: target.id }),
    secrets: identity(target),
    readTarget: bookingState(env, target),
    control: async () => copy.withFields({ bookingId: control.id }),
    readControl: bookingState(env, control),
    outcome: { kind: 'state', status: 'saved', changes: true },
  };
}

// cancelBookingAction: "Zrušit rezervaci" with the reason "Ruším já".
export async function cancelBooking(env: PermEnv): Promise<Op> {
  const sample = await env.booking('confirmed');
  const target = await env.booking('confirmed');
  const control = await env.booking('confirmed');
  const copy = await env.owner.cancelBooking(sample.id);
  return {
    name: 'cancelBookingAction',
    shape: 'state',
    refused: copy.withFields({ bookingId: target.id }),
    secrets: identity(target),
    readTarget: bookingState(env, target),
    control: async () => copy.withFields({ bookingId: control.id }),
    readControl: bookingState(env, control),
    outcome: { kind: 'state', status: 'saved', changes: true },
  };
}

// updateBookingAction: "Uložit změny"; the copy carries the fields of its own booking and only the name is new (otherwise it would move the term).
export async function updateBooking(env: PermEnv): Promise<Op> {
  const sample = await env.booking('confirmed');
  const target = await env.booking('confirmed');
  const control = await env.booking('confirmed');
  const copy = await env.owner.updateBooking(sample.id, uniqueName('QA Sprava vzorove jmeno'));
  const own = (booking: Booking, name: string): Record<string, string> => ({
    bookingId: booking.id,
    serviceId: env.service.id,
    location: 'studio',
    date: booking.isoDay,
    time: booking.from,
    name,
    phone: booking.phone,
    address: '',
    note: '',
  });
  return {
    name: 'updateBookingAction',
    shape: 'state',
    refused: copy.withFields(own(target, uniqueName('QA Sprava nove jmeno'))),
    // The name of the target is not in the copy (the copy brings a new one).
    secrets: [target.name],
    readTarget: bookingState(env, target),
    control: async () => copy.withFields(own(control, uniqueName('QA Sprava nove jmeno'))),
    readControl: bookingState(env, control),
    outcome: { kind: 'state', status: 'saved', changes: true },
  };
}

// deleteBookingAction in both steps: "Smazat rezervaci" only asks, "Smazat natrvalo" deletes. Both steps aim at the same target and control.
export async function deleteBooking(env: PermEnv): Promise<[Op, Op]> {
  const sample = await env.booking('confirmed');
  const target = await env.booking('confirmed');
  const control = await env.booking('confirmed');
  const steps = await env.owner.deleteBooking(sample.id);
  const firstControl = steps.first.withFields({ bookingId: control.id });
  const first: Op = {
    name: 'deleteBookingAction (first step)',
    shape: 'state',
    refused: steps.first.withFields({ bookingId: target.id }),
    secrets: identity(target),
    readTarget: bookingState(env, target),
    control: async () => firstControl,
    readControl: bookingState(env, control),
    outcome: { kind: 'state', status: 'confirm', changes: false },
  };
  const second: Op = {
    name: 'deleteBookingAction (second step)',
    shape: 'state',
    // The fingerprint of the sample is wrong for the target: the refusal does not depend on it (a valid one is TC-02-70).
    refused: steps.second.withFields({ bookingId: target.id }),
    secrets: identity(target),
    readTarget: bookingState(env, target),
    control: async (playwright, validCookie) => {
      const asked = await firstControl.withCookieHeader(validCookie).send(playwright);
      return steps.second.withFields({ bookingId: control.id, confirm: fingerprintOf(asked) });
    },
    readControl: bookingState(env, control),
    outcome: { kind: 'redirect', to: /^\/sprava$/, changes: true },
  };
  return [first, second];
}

// assignClientAction: "Uložit klienta" of a confirmed booking; the copy chooses a card of the card file.
export async function assignClient(env: PermEnv): Promise<Op> {
  const sample = await env.booking('confirmed');
  const target = await env.booking('confirmed');
  const control = await env.booking('confirmed');
  const targetCard: Card = await env.records.card();
  const controlCard: Card = await env.records.card();
  trackCardsOf(env, sample);
  const copy = await env.owner.assignClient(sample.id);
  return {
    name: 'assignClientAction',
    shape: 'state',
    refused: copy.withFields({ bookingId: target.id, client: targetCard.id }),
    secrets: [...identity(target), targetCard.name, targetCard.phone],
    readTarget: bookingState(env, target),
    control: async () => copy.withFields({ bookingId: control.id, client: controlCard.id }),
    readControl: bookingState(env, control),
    outcome: { kind: 'state', status: 'saved', changes: true },
  };
}

type Person = { name: string; phone: string };

// An invented client whose booking (and card) the application writes: found and removed by its name and phone.
function person(env: PermEnv, label: string): Person {
  const client = { name: uniqueName(`QA Sprava zapis ${label}`), phone: uniquePhone() };
  env.records.trackBookingName(client.name);
  env.records.trackCardName(client.name);
  env.records.trackCardPhone(client.phone);
  return client;
}

// What exists for a client after the owner's form: his bookings, his cards and all rows "booking.created" of the audit.
function readPerson(env: PermEnv, client: Person): () => Promise<string> {
  return async () =>
    `bookings: ${(await env.tk02.bookingsNamed(client.name)).length}, cards: ${await env.tk02.cardCountWithName(client.name)}/${await env.tk02.cardCountWithPhone(client.phone)}, ` +
    `booking.created: ${await env.tk02.auditCount('booking.created')}`;
}

// The fields a copy of the form of the owner's booking changes: a form code that was never used, the day, the time and the client's values.
const manualFields = (isoDay: string, time: string, client: Person): Record<string, string> => ({
  formToken: randomUUID(),
  date: isoDay,
  time,
  name: client.name,
  phone: client.phone,
});

const SAVED_BOOKING = /^\/sprava\/rezervace\/[0-9a-f-]{36}$/;

// createManualBookingAction ("Zapsat rezervaci"). The first op is the sending that saves (a time of the grid), the second the step after the warning
// about a time outside the grid ("Přesto uložit"), whose fingerprint the valid session gets by the first sending of the same values.
export async function manualBooking(env: PermEnv): Promise<[Op, Op]> {
  const { testSettings } = env.fixtures;
  await testSettings.useRules();
  const dayD = env.takeDay();
  const dayE = env.takeDay();
  await testSettings.requireOpeningHours(dayD, '09:00', '17:00');
  await testSettings.requireOpeningHours(dayE, '09:00', '17:00');
  const valuesOf = (isoDay: string, time: string, client: Person) => ({ serviceName: env.service.name, place: 'u nás' as const, isoDay, time, ...client });

  // Saved at once: the sample V is written by the owner, K is the control, N the target.
  const sampleV = person(env, 'V');
  const controlK = person(env, 'K');
  const targetN = person(env, 'N');
  const saved = await env.owner.writeBooking(valuesOf(dayD, '09:00', sampleV));
  const grid: Op = {
    name: 'createManualBookingAction (saved at once)',
    shape: 'state',
    refused: saved.withFields(manualFields(dayD, '13:00', targetN)),
    secrets: [],
    readTarget: readPerson(env, targetN),
    control: async () => saved.withFields(manualFields(dayD, '11:00', controlK)),
    readControl: readPerson(env, controlK),
    outcome: { kind: 'redirect', to: SAVED_BOOKING, changes: true },
  };

  // Outside the grid: the sample V2 is written after "Přesto uložit"; N2 is the target, K2 the control.
  const sampleV2 = person(env, 'V2');
  const controlK2 = person(env, 'K2');
  const targetN2 = person(env, 'N2');
  const steps = await env.owner.writeBookingOutsideGrid(valuesOf(dayE, '09:10', sampleV2));
  const targetFields = manualFields(dayE, '13:10', targetN2);
  const controlFields = manualFields(dayE, '11:10', controlK2);
  const targetAsked = await steps.first.withFields(targetFields).withCookieHeader(env.valid).send(env.playwright);
  const outside: Op = {
    name: 'createManualBookingAction (second step, outside the grid)',
    shape: 'state',
    refused: steps.second.withFields({ ...targetFields, confirm: fingerprintOf(targetAsked) }),
    secrets: [],
    readTarget: readPerson(env, targetN2),
    control: async (playwright, validCookie) => {
      const asked = await steps.first.withFields(controlFields).withCookieHeader(validCookie).send(playwright);
      return steps.second.withFields({ ...controlFields, confirm: fingerprintOf(asked) });
    },
    readControl: readPerson(env, controlK2),
    outcome: { kind: 'redirect', to: SAVED_BOOKING, changes: true },
  };
  return [grid, outside];
}
