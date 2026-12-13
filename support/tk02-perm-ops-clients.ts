// Operations on the card file (TK-02 AK11): change the contacts of a card, add, change and delete a note, delete a card in two steps.
// Cards and notes are written straight into the table (support/tk02-records.ts) with invented values.
import { uniqueName } from './services';
import { fingerprintOf, type Op } from './tk02-perm-op';
import type { PermEnv } from './tk02-perm-env';
import type { Card } from './tk02-records';

// updateClientAction: "Uložit kontakty"; the copy carries the other values of its own card, only the name is new.
export async function updateClient(env: PermEnv): Promise<Op> {
  const sample = await env.records.card();
  const target = await env.records.card();
  const control = await env.records.card();
  const copy = await env.owner.updateClient(sample.id, uniqueName('QA Karta vzorove jmeno'));
  const own = (card: Card, name: string): Record<string, string> => ({ clientId: card.id, version: '1', name, phone: card.phone, address: card.address });
  return {
    name: 'updateClientAction',
    shape: 'state',
    refused: copy.withFields(own(target, uniqueName('QA Karta nove jmeno'))),
    secrets: [target.name],
    readTarget: () => env.tk02.card(target.id),
    control: async () => copy.withFields(own(control, uniqueName('QA Karta nove jmeno'))),
    readControl: () => env.tk02.card(control.id),
    outcome: { kind: 'state', status: 'saved', changes: true },
  };
}

// addNoteAction: "Přidat poznámku" to a card. The notes of a card are read as a whole, so a note that appeared is a change.
export async function addNote(env: PermEnv): Promise<Op> {
  const sample = await env.records.card();
  const target = await env.records.card();
  const control = await env.records.card();
  const copy = await env.owner.addNote(sample.id, uniqueName('QA Soukroma poznamka vzor'));
  return {
    name: 'addNoteAction',
    shape: 'state',
    refused: copy.withFields({ clientId: target.id, text: uniqueName('QA Soukroma poznamka nova') }),
    secrets: [target.name, target.phone],
    readTarget: () => env.tk02.notesOf(target.id),
    control: async () => copy.withFields({ clientId: control.id, text: uniqueName('QA Soukroma poznamka nova') }),
    readControl: () => env.tk02.notesOf(control.id),
    outcome: { kind: 'state', status: 'saved', changes: true },
  };
}

// updateNoteAction ("Uložit poznámku") and deleteNoteAction ("Smazat poznámku") of one note. The notes belong to cards of their own.
export async function changeNote(env: PermEnv, kind: 'update' | 'delete'): Promise<Op> {
  const sampleCard = await env.records.card();
  const sampleNote = await env.records.note(sampleCard.id);
  const targetNote = await env.records.note((await env.records.card()).id);
  const controlNote = await env.records.note((await env.records.card()).id);
  if (kind === 'update') {
    const copy = await env.owner.updateNote(sampleCard.id, sampleNote.id, uniqueName('QA Soukroma poznamka vzor'));
    return {
      name: 'updateNoteAction',
      shape: 'state',
      refused: copy.withFields({ noteId: targetNote.id, text: uniqueName('QA Soukroma poznamka nova') }),
      secrets: [targetNote.text],
      readTarget: () => env.tk02.note(targetNote.id),
      control: async () => copy.withFields({ noteId: controlNote.id, text: uniqueName('QA Soukroma poznamka nova') }),
      readControl: () => env.tk02.note(controlNote.id),
      outcome: { kind: 'state', status: 'saved', changes: true },
    };
  }
  const copy = await env.owner.deleteNote(sampleCard.id, sampleNote.id);
  return {
    name: 'deleteNoteAction',
    shape: 'state',
    refused: copy.withFields({ noteId: targetNote.id }),
    secrets: [targetNote.text],
    readTarget: () => env.tk02.note(targetNote.id),
    control: async () => copy.withFields({ noteId: controlNote.id }),
    readControl: () => env.tk02.note(controlNote.id),
    outcome: { kind: 'state', status: 'saved', changes: true },
  };
}

// deleteClientAction in both steps: "Smazat klienta" asks (and says how many notes go with it), "Smazat natrvalo" deletes a card without bookings.
export async function deleteClient(env: PermEnv): Promise<[Op, Op]> {
  const sample = await env.records.card();
  await env.records.note(sample.id);
  const target = await env.records.card();
  const targetNote = await env.records.note(target.id);
  const control = await env.records.card();
  await env.records.note(control.id);
  const steps = await env.owner.deleteClient(sample.id);
  const readOf = (card: Card) => async (): Promise<string> => `${await env.tk02.card(card.id)} notes: ${await env.tk02.notesOf(card.id)}`;
  const secrets = [target.name, target.phone, target.address, targetNote.text];
  const firstControl = steps.first.withFields({ clientId: control.id });
  const first: Op = {
    name: 'deleteClientAction (first step)',
    shape: 'state',
    refused: steps.first.withFields({ clientId: target.id }),
    secrets,
    readTarget: readOf(target),
    control: async () => firstControl,
    readControl: readOf(control),
    outcome: { kind: 'state', status: 'confirm', changes: false },
  };
  const second: Op = {
    name: 'deleteClientAction (second step)',
    shape: 'state',
    refused: steps.second.withFields({ clientId: target.id }),
    secrets,
    readTarget: readOf(target),
    control: async (playwright, validCookie) => {
      const asked = await firstControl.withCookieHeader(validCookie).send(playwright);
      return steps.second.withFields({ clientId: control.id, confirm: fingerprintOf(asked) });
    },
    readControl: readOf(control),
    outcome: { kind: 'redirect', to: /^\/sprava\/klienti$/, changes: true },
  };
  return [first, second];
}
