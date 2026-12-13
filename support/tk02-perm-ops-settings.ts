// Operations on services and on the settings (TK-02 AK6): add, edit, switch off and on and delete a service; save the schedule, the rules and the contact.
// The settings are one global record each: the control copy changes the same record the refused copy aims at, after the refused ones were
// compared; the fixtures testSettings and testContact put the original values back after the test.
import { uniquePhone } from './phones';
import { uniqueName } from './services';
import type { Op } from './tk02-perm-op';
import type { PermEnv } from './tk02-perm-env';

const weekdayOf = (isoDay: string): number => new Date(`${isoDay}T12:00:00Z`).getUTCDay() || 7;

// saveServiceAction without serviceId: "Přidat službu". A service that does not exist yet has no ID, so it is counted by its name.
export async function addService(env: PermEnv): Promise<Op> {
  const values = (name: string) => ({ name, description: 'Test.', durationMinutes: '60', priceCzk: '700' });
  const sampleName = uniqueName('QA Sprava nova sluzba');
  const targetName = uniqueName('QA Sprava nova sluzba');
  const controlName = uniqueName('QA Sprava nova sluzba');
  for (const name of [sampleName, targetName, controlName]) env.records.trackServiceName(name);
  const copy = await env.owner.addService(values(sampleName));
  return {
    name: 'saveServiceAction (add)',
    shape: 'state',
    refused: copy.withFields({ name: targetName }),
    secrets: [],
    readTarget: async () => `services named: ${await env.tk02.serviceCountNamed(targetName)}, service.created: ${await env.tk02.auditCount('service.created')}`,
    control: async () => copy.withFields({ name: controlName }),
    readControl: async () => `services named: ${await env.tk02.serviceCountNamed(controlName)}`,
    outcome: { kind: 'state', status: 'saved', changes: true },
    invalid: { copy: copy.withFields({ name: '' }), code: 'INVALID_INPUT' },
  };
}

// saveServiceAction with serviceId: "Uložit změny" of a service; the copy carries the other values of its own service, only the name is new.
export async function editService(env: PermEnv): Promise<Op> {
  const sample = await env.records.service();
  const target = await env.records.service();
  const control = await env.records.service();
  const copy = await env.owner.editService(sample.name, { name: uniqueName('QA Sprava vzorova sluzba') });
  const own = (service: { id: string; description: string }, name: string): Record<string, string> => ({
    serviceId: service.id,
    name,
    description: service.description,
    durationMinutes: '60',
    priceCzk: '700',
  });
  return {
    name: 'saveServiceAction (edit)',
    shape: 'state',
    refused: copy.withFields(own(target, uniqueName('QA Sprava nova sluzba'))),
    secrets: [target.name],
    readTarget: () => env.tk02.service(target.id),
    control: async () => copy.withFields(own(control, uniqueName('QA Sprava nova sluzba'))),
    readControl: () => env.tk02.service(control.id),
    outcome: { kind: 'state', status: 'saved', changes: true },
  };
}

// setServiceActiveAction: "Vypnout" of an offered service (`on` false) or "Znovu zapnout" of a switched off one (`on` true).
export async function setServiceActive(env: PermEnv, on: boolean): Promise<Op> {
  const sample = await env.records.service({ active: !on });
  const target = await env.records.service({ active: !on });
  const control = await env.records.service({ active: !on });
  const copy = on ? await env.owner.activateService(sample.name) : await env.owner.deactivateService(sample.name);
  return {
    name: on ? 'setServiceActiveAction (switch on)' : 'setServiceActiveAction (switch off)',
    shape: 'state',
    refused: copy.withFields({ serviceId: target.id }),
    secrets: [],
    readTarget: () => env.tk02.service(target.id),
    control: async () => copy.withFields({ serviceId: control.id }),
    readControl: () => env.tk02.service(control.id),
    outcome: { kind: 'state', status: 'saved', changes: true },
  };
}

// deleteServiceAction: "Smazat" of a service nobody has booked.
export async function deleteService(env: PermEnv): Promise<Op> {
  const sample = await env.records.service();
  const target = await env.records.service();
  const control = await env.records.service();
  const copy = await env.owner.deleteService(sample.name);
  return {
    name: 'deleteServiceAction',
    shape: 'state',
    refused: copy.withFields({ serviceId: target.id }),
    secrets: [target.name, target.description],
    readTarget: () => env.tk02.service(target.id),
    control: async () => copy.withFields({ serviceId: control.id }),
    readControl: () => env.tk02.service(control.id),
    outcome: { kind: 'state', status: 'saved', changes: true },
  };
}

// saveScheduleAction: the weekday of an own day is open 09:00 to 17:00 for the test; the refused copy brings 08:00 to 12:00 (docs), the control
// copy only opens earlier (08:00 to 17:00), so no booking of anybody can be left outside the new hours and ask for a confirmation.
export async function saveSchedule(env: PermEnv): Promise<Op> {
  const day = env.takeDay();
  const weekday = weekdayOf(day);
  await env.fixtures.testSettings.setWeekday(day, { closed: false, opensAt: '09:00', closesAt: '17:00' });
  const copy = await env.owner.saveSchedule();
  return {
    name: 'saveScheduleAction',
    shape: 'state',
    refused: copy.withFields({ [`opensAt-${weekday}`]: '08:00', [`closesAt-${weekday}`]: '12:00' }),
    secrets: [],
    readTarget: () => env.tk02.schedule(),
    control: async () => copy.withFields({ [`opensAt-${weekday}`]: '08:00', [`closesAt-${weekday}`]: '17:00' }),
    readControl: () => env.tk02.schedule(),
    outcome: { kind: 'state', status: 'saved', changes: true },
    // The weekday ends before it starts (08:00 is the end, 12:00 the start).
    invalid: { copy: copy.withFields({ [`opensAt-${weekday}`]: '12:00', [`closesAt-${weekday}`]: '08:00' }), code: 'SCHEDULE_DAYS' },
  };
}

// saveRulesAction: the interval of the grid is 30 minutes for the test, the copies bring 15.
export async function saveRules(env: PermEnv): Promise<Op> {
  await env.fixtures.testSettings.useRules();
  const copy = await env.owner.saveRules();
  return {
    name: 'saveRulesAction',
    shape: 'state',
    refused: copy.withFields({ slotIntervalMinutes: '15' }),
    secrets: [],
    readTarget: () => env.tk02.rules(),
    control: async () => copy.withFields({ slotIntervalMinutes: '15' }),
    readControl: () => env.tk02.rules(),
    outcome: { kind: 'state', status: 'saved', changes: true },
    invalid: { copy: copy.withFields({ slotIntervalMinutes: 'abc' }), code: 'INVALID_INPUT' },
  };
}

// saveContactAction: the copies bring invented phones.
export async function saveContact(env: PermEnv): Promise<Op> {
  const { testContact } = env.fixtures;
  await testContact.set(await testContact.current());
  const copy = await env.owner.saveContact();
  const refusedPhone = uniquePhone();
  const controlPhone = uniquePhone();
  return {
    name: 'saveContactAction',
    shape: 'state',
    refused: copy.withFields({ phone: refusedPhone }),
    secrets: [],
    readTarget: () => env.tk02.contact(),
    control: async () => copy.withFields({ phone: controlPhone }),
    readControl: () => env.tk02.contact(),
    outcome: { kind: 'state', status: 'saved', changes: true },
  };
}
