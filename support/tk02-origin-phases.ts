// Eight genuine writing phases: four existing deletion/range captures and four warning paths.
import { OriginPhases } from '../pages/tk02-origin-phases';
import type { PermEnv } from './tk02-perm-env';
import { deleteBooking } from './tk02-perm-ops-bookings';
import { deleteClient } from './tk02-perm-ops-clients';
import { cancelRange, deleteRange } from './tk02-perm-ops-days';
import { fingerprintOf, type Op } from './tk02-perm-op';
import { targetFingerprint } from './tk02-origin-matrix';
import { uniqueName } from './services';
import { uniquePhone } from './phones';

export const WARNING_PATHS = ['schedule', 'block', 'edit', 'manual'] as const;
export type WarningPath = typeof WARNING_PATHS[number];
export const WRITING_PATHS = ['delete-booking', 'delete-client', 'cancel-days', 'delete-days', ...WARNING_PATHS] as const;
export type WritingPath = typeof WRITING_PATHS[number];

export async function writingPath(env: PermEnv, path: WritingPath): Promise<Op[]> {
  const pair = path === 'delete-booking' ? await deleteBooking(env)
    : path === 'delete-client' ? await deleteClient(env)
    : path === 'cancel-days' ? await cancelRange(env)
    : path === 'delete-days' ? await deleteRange(env) : undefined;
  if (pair) return [pair[0], await targetFingerprint(env, pair[0], pair[1])];
  const day = env.takeDay();
  await env.fixtures.testSettings.useRules();
  await env.fixtures.testSettings.setWeekday(day, { closed: false, opensAt: '09:00', closesAt: '17:00' });
  const capture = new OriginPhases(env.fixtures.page, env.address);
  let readTarget: () => Promise<string>;
  let name: string;
  let captured: Awaited<ReturnType<OriginPhases['schedule']>>;
  let before: string;
  let auditBefore: number;
  const redirect = path === 'manual';
  if (path === 'manual') {
    name = 'createManualBookingAction';
    const person = { name: uniqueName('QA Origin manual'), phone: uniquePhone() };
    await env.records.card({ name: person.name });
    env.records.trackBookingName(person.name);
    env.records.trackCardPhone(person.phone);
    readTarget = async () => JSON.stringify({ bookings: await env.tk02.bookingsNamed(person.name), cards: await env.tk02.cardCountWithName(person.name) });
    before = await readTarget();
    auditBefore = await env.tk02.auditCount();
    captured = await capture.manual({ serviceName: env.service.name, place: 'u nás', isoDay: day, time: '13:05', ...person });
  } else {
    const booking = await env.booking('confirmed', { isoDay: day, from: '13:00', to: '14:00' });
    name = path === 'schedule' ? 'saveScheduleAction' : path === 'block' ? 'addBlockAction' : 'updateBookingAction';
    readTarget = async () => `${await env.tk02.booking(booking.id)}|${await env.tk02.schedule()}|${await env.tk02.blocksOfDay(day)}`;
    before = await readTarget();
    auditBefore = await env.tk02.auditCount();
    const weekday = new Date(`${day}T12:00:00Z`).getUTCDay() || 7;
    if (path === 'schedule' && await env.tk02.bookingsOutsideNewHours(weekday, '09:00', '12:00') !== 1) throw new Error('BLOKOVÁNO: the schedule warning would affect foreign bookings');
    captured = path === 'schedule' ? await capture.schedule(weekday) : path === 'block' ? await capture.block(day) : await capture.edit(booking.id);
  }
  if (before !== await readTarget() || auditBefore !== await env.tk02.auditCount()) throw new Error(`BLOKOVÁNO: ${name} wrote during the question preparation`);
  for (const reply of captured.replies) {
    if (reply.status !== 200 || reply.statusOfState() !== 'confirm') throw new Error(`BLOKOVÁNO: ${name} did not ask for confirmation`);
    fingerprintOf(reply);
  }
  if (path === 'manual') {
    const clients = captured.replies[1].state()?.clients as { checked?: unknown } | undefined;
    if (typeof clients?.checked !== 'string' || clients.checked === '') throw new Error('BLOKOVÁNO: the second manual step has no checked client match');
    if (captured.copies[2].fieldValue('clientChecked') !== clients.checked) throw new Error('BLOKOVÁNO: the writing manual copy does not carry checked');
  }
  return captured.copies.map((copy, index): Op => ({
    name: `${name} (${path}, phase ${index + 1})`, shape: 'state', refused: copy, secrets: [], readTarget,
    control: async () => copy, readControl: readTarget,
    outcome: index < captured.copies.length - 1 ? { kind: 'state', status: 'confirm', changes: false }
      : redirect ? { kind: 'redirect', to: /^\/sprava\/rezervace\/[0-9a-f-]{36}$/, changes: true }
      : { kind: 'state', status: 'saved', changes: true },
  }));
}
