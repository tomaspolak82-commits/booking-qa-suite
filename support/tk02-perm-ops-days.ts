// Operations on whole days (TK-02 AK4, AK7): cancelling and deleting the bookings of days in two steps, adding and removing a block.
// Blocks and bookings of a day are the test's own; every operation has three own days (support/tk02-perm-op.ts, DayRoles).
import { fingerprintOf, identity, type DayRoles, type Op, takeRoles, bookingState } from './tk02-perm-op';
import type { PermEnv } from './tk02-perm-env';
import type { Booking } from './tk02-records';

// Bookings on a day of the test: a pending one at 09:00 and a confirmed one at 11:00.
async function bookingsOnDay(env: PermEnv, isoDay: string): Promise<Booking[]> {
  return [await env.booking('pending', { isoDay, from: '09:00', to: '10:00' }), await env.booking('confirmed', { isoDay, from: '11:00', to: '12:00' })];
}

// cancelRangeAction in both steps: "Ukázat rezervace" only lists, "Zrušit vše" cancels the bookings of the day.
export async function cancelRange(env: PermEnv): Promise<[Op, Op]> {
  const days = takeRoles(env);
  await bookingsOnDay(env, days.sample);
  const target = await bookingsOnDay(env, days.target);
  const control = await bookingsOnDay(env, days.control);
  const steps = await env.owner.cancelRange(days.sample);
  const readTarget = () => env.tk02.bookings(target.map((booking) => booking.id));
  const readControl = () => env.tk02.bookings(control.map((booking) => booking.id));
  const firstControl = steps.first.withFields({ from: days.control });
  const first: Op = {
    name: 'cancelRangeAction (first step)',
    shape: 'state',
    refused: steps.first.withFields({ from: days.target }),
    secrets: target.flatMap(identity),
    readTarget,
    control: async () => firstControl,
    readControl,
    outcome: { kind: 'state', status: 'confirm', changes: false, affectedCount: 2 },
  };
  const second: Op = {
    name: 'cancelRangeAction (second step)',
    shape: 'state',
    refused: steps.second.withFields({ from: days.target }),
    secrets: target.flatMap(identity),
    readTarget,
    control: async (playwright, validCookie) => {
      const asked = await firstControl.withCookieHeader(validCookie).send(playwright);
      return steps.second.withFields({ from: days.control, confirm: fingerprintOf(asked) });
    },
    readControl,
    outcome: { kind: 'state', status: 'saved', changes: true },
  };
  return [first, second];
}

// deleteRangeAction in both steps: only cancelled bookings of the days are deleted, so each day holds one cancelled booking.
export async function deleteRange(env: PermEnv): Promise<[Op, Op]> {
  const days = takeRoles(env);
  const cancelledOn = (isoDay: string): Promise<Booking> => env.booking('cancelled', { isoDay, from: '09:00', to: '10:00' });
  await cancelledOn(days.sample);
  const target = await cancelledOn(days.target);
  const control = await cancelledOn(days.control);
  const steps = await env.owner.deleteRange(days.sample);
  const firstControl = steps.first.withFields({ from: days.control });
  const first: Op = {
    name: 'deleteRangeAction (first step)',
    shape: 'state',
    refused: steps.first.withFields({ from: days.target }),
    secrets: identity(target),
    readTarget: bookingState(env, target),
    control: async () => firstControl,
    readControl: bookingState(env, control),
    outcome: { kind: 'state', status: 'confirm', changes: false, affectedCount: 1 },
  };
  const second: Op = {
    name: 'deleteRangeAction (second step)',
    shape: 'state',
    refused: steps.second.withFields({ from: days.target }),
    secrets: identity(target),
    readTarget: bookingState(env, target),
    control: async (playwright, validCookie) => {
      const asked = await firstControl.withCookieHeader(validCookie).send(playwright);
      return steps.second.withFields({ from: days.control, confirm: fingerprintOf(asked) });
    },
    readControl: bookingState(env, control),
    outcome: { kind: 'state', status: 'saved', changes: true },
  };
  return [first, second];
}

// addBlockAction for part of a day (10:00 to 11:00) or for a whole day. The days are given: a block must not overlap another one of its day, so
// a whole-day operation and an hours operation do not share a day where both write.
export async function addBlock(env: PermEnv, wholeDay: boolean, days: DayRoles): Promise<Op> {
  const copy = wholeDay ? await env.owner.addWholeDayBlock(days.sample) : await env.owner.addBlock(days.sample, '10:00', '11:00');
  return {
    name: wholeDay ? 'addBlockAction (whole day)' : 'addBlockAction (hours)',
    shape: 'state',
    refused: copy.withFields({ date: days.target }),
    secrets: [],
    readTarget: () => env.tk02.blocksOfDay(days.target),
    control: async () => copy.withFields({ date: days.control }),
    readControl: () => env.tk02.blocksOfDay(days.control),
    outcome: { kind: 'state', status: 'saved', changes: true },
  };
}

// removeBlockAction: "Odstranit" in the row of a block (13:00 to 14:00, or the whole day). The blocks of the three roles are written straight into the table.
export async function removeBlock(env: PermEnv, wholeDay: boolean, days: DayRoles): Promise<Op> {
  const make = (isoDay: string): Promise<string> => (wholeDay ? env.records.wholeDayBlock(isoDay) : env.records.block(isoDay, '13:00', '14:00'));
  await make(days.sample);
  const target = await make(days.target);
  const control = await make(days.control);
  const copy = await env.owner.removeBlock(days.sample, wholeDay ? undefined : { from: '13:00', to: '14:00' });
  return {
    name: wholeDay ? 'removeBlockAction (whole day)' : 'removeBlockAction (hours)',
    shape: 'state',
    refused: copy.withFields({ blockId: target }),
    secrets: [],
    readTarget: () => env.tk02.block(target),
    control: async () => copy.withFields({ blockId: control }),
    readControl: () => env.tk02.block(control),
    outcome: { kind: 'state', status: 'saved', changes: true },
  };
}
