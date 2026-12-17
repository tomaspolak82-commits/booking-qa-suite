// US-17 AK18, AK19 and AK25: deleting a client without a booking: the question with the number of notes, the deletion with one audit entry, a
// card or a note that changed between the question and the confirmation, and a failing write of the audit.
// Test cases: docs/test-cases/US-17-poznamky-a-smazani-klienta.md (TC-17-60, TC-17-61, TC-17-62, TC-17-69, TC-17-71).
import { clientTexts } from '../../data/client-texts';
import { OwnerClientCardPage } from '../../pages/owner-client-card-page';
import { OwnerClientsPage } from '../../pages/owner-clients-page';
import { expect, test } from '../../support/client-fixtures';
import type { AuditRow } from '../../support/client-cards';
import { dayFromToday } from '../../support/dates';
import { signInOwner } from '../../support/overview-session';
import { uniqueName } from '../../support/services';

// The one entry `client.deleted` of the card: the number of notes as text, no value after the deletion, and nothing personal in the row.
function expectDeletionEntry(entries: AuditRow[], noteCount: number, forbidden: string[]): void {
  expect(entries.map((entry) => entry.action)).toEqual(['client.deleted']);
  expect(entries[0].before).toEqual({ noteCount: String(noteCount) });
  expect(entries[0].after).toBeNull();
  for (const value of forbidden) expect(entries[0].content, `the entry client.deleted must not hold "${value}"`).not.toContain(value);
}

// The question is on the card again: the button is visible and enabled and carries a non-empty fingerprint other than the old one.
async function expectNewQuestion(card: OwnerClientCardPage, oldFingerprint: string): Promise<void> {
  await expect(card.deleteForGoodButton).toBeVisible();
  await expect(card.deleteForGoodButton).toBeEnabled();
  await expect(card.deleteForGoodButton).not.toHaveAttribute('value', oldFingerprint);
  expect(await card.fingerprintOfConfirmation(), 'the fingerprint of the new question').not.toBe('');
}

// TC-17-60
// US-17/AK18: Když majitelka u klienta bez jakékoli rezervace (ani zrušené) vybere smazání, pak aplikace ukáže otázku s počtem jeho poznámek; po potvrzení se smaže karta i poznámky
// a zapíše se jeden záznam `client.deleted` s počtem poznámek, bez osobních údajů a bez textu poznámek. (zdroj: M-6/AK8)
test(
  'deleting a client with two notes asks first, then removes the card and the notes and writes one audit entry',
  { tag: ['@US-17', '@US-17/AK18', '@M-6/AK8', '@TC-17-60', '@core'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: a client without a booking with two notes; another client, so the list is not empty when it is checked
    const client = await clientCards.create({ address: 'Stará 12, Praha' });
    const witness = await clientCards.create();
    const texts = [uniqueName('QA Poznamka jedna'), uniqueName('QA Poznamka dve')];
    const noteIds = [
      await clientCards.addNote(client.id, { noteDate: dayFromToday(-3).iso, text: texts[0] }),
      await clientCards.addNote(client.id, { noteDate: dayFromToday(-2).iso, text: texts[1] }),
    ];
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);
    const mark = await clientCards.auditMark();

    // Step 2: "Smazat klienta" asks and says that it cannot be undone and how many notes go with it
    await card.askToDelete();
    await expect(card.deleteAlert).toHaveText(clientTexts.deleteWarning(2));
    await expect(card.deleteForGoodButton).toBeVisible();
    expect(await clientCards.countCards([client.id]), 'the client after the question').toBe(1);
    expect(await clientCards.noteCount(client.id), 'the notes after the question').toBe(2);

    // Step 3: "Smazat natrvalo" removes the card and moves to the list
    await card.confirmDelete();
    await expect(page).toHaveURL(/\/sprava\/klienti$/);
    const clients = new OwnerClientsPage(page);
    await expect(clients.nameLink(witness.name)).toBeVisible();
    await expect(clients.rowOf(client.name)).toHaveCount(0);

    // Assert: neither the client nor the notes are in the database; one entry client.deleted with the number of notes and nothing personal
    expect(await clientCards.countCards([client.id])).toBe(0);
    expect(await clientCards.noteCount(client.id)).toBe(0);
    expectDeletionEntry(await clientCards.auditAfter(mark, client.id), 2, [client.name, client.phone, 'Stará 12', ...texts]);
    for (const noteId of noteIds) {
      expect(await clientCards.auditAfter(mark, noteId), `no audit entry may be written under note id ${noteId}`).toEqual([]);
    }
  },
);

// TC-17-71
// US-17/AK18: Když majitelka u klienta bez jakékoli rezervace (ani zrušené) vybere smazání, pak aplikace ukáže otázku s počtem jeho poznámek; po potvrzení se smaže karta i poznámky
// a zapíše se jeden záznam `client.deleted` s počtem poznámek, bez osobních údajů a bez textu poznámek. (zdroj: M-6/AK8)
test(
  'deleting a client with no notes asks with the number 0 and removes the card',
  { tag: ['@US-17', '@US-17/AK18', '@M-6/AK8', '@TC-17-71'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: a client without a booking and without notes; another client, so the list is not empty when it is checked
    const client = await clientCards.create({ address: 'Stará 12, Praha' });
    const witness = await clientCards.create();
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);
    const mark = await clientCards.auditMark();

    // Step 2: the question with the number 0; the client is still in the database
    await card.askToDelete();
    await expect(card.deleteAlert).toHaveText(clientTexts.deleteWarning(0));
    expect(await clientCards.countCards([client.id]), 'the client after the question').toBe(1);

    // Step 3: the confirmation removes the card and moves to the list
    await card.confirmDelete();
    await expect(page).toHaveURL(/\/sprava\/klienti$/);
    const clients = new OwnerClientsPage(page);
    await expect(clients.nameLink(witness.name)).toBeVisible();
    await expect(clients.rowOf(client.name)).toHaveCount(0);

    // Assert: the client is gone, one entry client.deleted with the number 0 and nothing personal
    expect(await clientCards.countCards([client.id])).toBe(0);
    expectDeletionEntry(await clientCards.auditAfter(mark, client.id), 0, [client.name, client.phone, 'Stará 12']);
  },
);

// TC-17-61
// US-17/AK19: Když se karta nebo poznámka klienta změní mezi zobrazením otázky a potvrzením smazání, pak se nesmaže nic a otázka se ukáže znovu. (zdroj: M-6/AK8)
test(
  'a card changed between the question and the confirmation is not deleted and the question comes again',
  { tag: ['@US-17', '@US-17/AK19', '@M-6/AK8', '@TC-17-61'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: a client without a booking with one note; the first window shows the card and the question
    const client = await clientCards.create();
    await clientCards.addNote(client.id, { noteDate: dayFromToday(-1).iso, text: uniqueName('QA Poznamka') });
    await signInOwner(page, ownerPassword, testOwner);
    const first = new OwnerClientCardPage(page);
    await first.open(client.id);
    const mark = await clientCards.auditMark();
    await first.askToDelete();
    await expect(first.deleteAlert).toHaveText(clientTexts.deleteWarning(1));
    const oldFingerprint = await first.fingerprintOfConfirmation();

    // Step 2: the second window (the same login) changes the name of the client
    const secondPage = await page.context().newPage();
    const second = new OwnerClientCardPage(secondPage);
    await second.open(client.id);
    const newName = uniqueName('QA Nove jmeno');
    await second.fillContacts({ name: newName });
    await second.saveContacts();
    await expect(second.contactsSaved).toHaveText(clientTexts.saved);

    // Step 3: the first window confirms with the old fingerprint
    await page.bringToFront();
    const answer = await first.confirmDelete();

    // Assert: the server answered with the question again (no move to the list), and the fingerprint of the new question is another one
    expect((await answer.state())?.status).toBe('confirm');
    expect(answer.redirectTarget()).toBeUndefined();
    await expectNewQuestion(first, oldFingerprint);
    await expect(first.deleteAlert).toHaveText(clientTexts.deleteWarning(1));
    await expect(page).toHaveURL(new RegExp(`/sprava/klienti/${client.id}$`));

    // Assert: the database: the client with the new name and its note are there; no deletion was written
    expect(await clientCards.requireCard(client.id)).toMatchObject({ name: newName });
    expect(await clientCards.noteCount(client.id)).toBe(1);
    expect((await clientCards.auditAfter(mark, client.id)).filter((entry) => entry.action === 'client.deleted')).toEqual([]);
  },
);

// TC-17-62
// US-17/AK19: Když se karta nebo poznámka klienta změní mezi zobrazením otázky a potvrzením smazání, pak se nesmaže nic a otázka se ukáže znovu. (zdroj: M-6/AK8)
test(
  'a note changed between the question and the confirmation is not deleted and the question comes again',
  { tag: ['@US-17', '@US-17/AK19', '@M-6/AK8', '@TC-17-62'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: a client without a booking with one note; the first window shows the card and the question
    const client = await clientCards.create();
    const noteId = await clientCards.addNote(client.id, { noteDate: dayFromToday(-1).iso, text: uniqueName('QA Poznamka') });
    await signInOwner(page, ownerPassword, testOwner);
    const first = new OwnerClientCardPage(page);
    await first.open(client.id);
    const mark = await clientCards.auditMark();
    await first.askToDelete();
    await expect(first.deleteAlert).toHaveText(clientTexts.deleteWarning(1));
    const oldFingerprint = await first.fingerprintOfConfirmation();

    // Step 2: the second window changes the text of the note and saves it
    const secondPage = await page.context().newPage();
    const second = new OwnerClientCardPage(secondPage);
    await second.open(client.id);
    const newText = uniqueName('QA Nova poznamka');
    await second.saveNote(noteId, { text: newText });
    await expect(second.noteSaved(noteId)).toHaveText(clientTexts.saved);

    // Step 3: the first window confirms with the old fingerprint
    await page.bringToFront();
    const answer = await first.confirmDelete();

    // Assert: the question again with a new fingerprint, nothing deleted
    expect((await answer.state())?.status).toBe('confirm');
    expect(answer.redirectTarget()).toBeUndefined();
    await expectNewQuestion(first, oldFingerprint);
    await expect(first.deleteAlert).toHaveText(clientTexts.deleteWarning(1));
    await expect(page).toHaveURL(new RegExp(`/sprava/klienti/${client.id}$`));

    // Assert: the database: the client and the note with the new text; no deletion was written
    expect(await clientCards.countCards([client.id])).toBe(1);
    expect(await clientCards.notes(client.id)).toMatchObject([{ id: noteId, text: newText }]);
    expect((await clientCards.auditAfter(mark, client.id)).filter((entry) => entry.action === 'client.deleted')).toEqual([]);
  },
);

// TC-17-69
// US-17/AK25: Když při smazání klienta selže zápis auditu, pak karta i poznámky zůstanou. (zdroj: M-6/AK8)
test(
  'when the write of the audit fails the client and the notes stay, and the same deletion works once the failure is gone',
  { tag: ['@US-17', '@US-17/AK25', '@M-6/AK8', '@TC-17-69'] },
  async ({ page, ownerPassword, testOwner, clientCards, clientAuditFailure }) => {
    // Arrange: a client without a booking with two notes; the audit write of the deletion of this client is made to fail
    const client = await clientCards.create();
    await clientCards.addNote(client.id, { noteDate: dayFromToday(-3).iso, text: uniqueName('QA Poznamka jedna') });
    await clientCards.addNote(client.id, { noteDate: dayFromToday(-2).iso, text: uniqueName('QA Poznamka dve') });
    await clientAuditFailure.arm('client.deleted', client.id);
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);
    const mark = await clientCards.auditMark();

    // Step 1 and 2: the question, then the confirmation
    await card.askToDelete();
    await expect(card.deleteAlert).toHaveText(clientTexts.deleteWarning(2));
    await card.confirmDelete();

    // Assert 1: the message "Něco se pokazilo"; the client and both notes stay on the card and in the database; no deletion in the audit
    await expect(card.deleteAlert).toHaveText(clientTexts.errors.unexpected);
    await expect(card.notes).toHaveCount(2);
    expect(await clientCards.countCards([client.id])).toBe(1);
    expect(await clientCards.noteCount(client.id)).toBe(2);
    expect((await clientCards.auditAfter(mark, client.id)).filter((entry) => entry.action === 'client.deleted')).toEqual([]);

    // Step 3: the failure is taken away
    await clientAuditFailure.disarm();

    // Step 4 and 5: the same deletion again: question, confirmation
    await card.askToDelete();
    await expect(card.deleteAlert).toHaveText(clientTexts.deleteWarning(2));
    await card.confirmDelete();

    // Assert 2: the client and the notes are gone, the page moved to the list, one entry client.deleted
    await expect(page).toHaveURL(/\/sprava\/klienti$/);
    expect(await clientCards.countCards([client.id])).toBe(0);
    expect(await clientCards.noteCount(client.id)).toBe(0);
    expect((await clientCards.auditAfter(mark, client.id)).filter((entry) => entry.action === 'client.deleted')).toHaveLength(1);
  },
);
