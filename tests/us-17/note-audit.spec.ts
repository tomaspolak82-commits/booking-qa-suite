// US-17 AK17 and AK27: what the audit records about a card and its notes (never the text of a note or the contacts of the client), and how the
// audit names a client that was deleted. Deleting a client itself is in delete-client.spec.ts.
// Test cases: docs/test-cases/US-17-poznamky-a-smazani-klienta.md (TC-17-59, TC-17-70).
import { clientTexts } from '../../data/client-texts';
import { OwnerClientAuditPage } from '../../pages/owner-client-audit-page';
import { OwnerClientCardPage } from '../../pages/owner-client-card-page';
import { expect, test } from '../../support/client-fixtures';
import { uniquePhone } from '../../support/phones';
import { signInOwner } from '../../support/overview-session';
import { uniqueName } from '../../support/services';

// TC-17-59
// US-17/AK17: Když majitelka přidá, upraví nebo smaže poznámku nebo upraví kartu klienta, pak žádný auditní záznam klienta
// ani poznámky neobsahuje text poznámky ani kontakty klienta (ověřeno v databázi). (zdroj: M-6/AK5)
test(
  'the audit entries about the card and the notes hold neither the text of a note nor the contacts',
  { tag: ['@US-17', '@US-17/AK17', '@M-6/AK5', '@TC-17-59'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: a client with a unique name, phone and address; the unique texts and the new contacts are made here
    const client = await clientCards.create({ name: uniqueName('QA Auditni jmeno'), phone: uniquePhone(), address: `${uniqueName('QA Ulice')} 5, Praha` });
    const firstText = uniqueName('QA Prvni text poznamky');
    const secondText = uniqueName('QA Druhy text poznamky');
    const newContacts = { name: uniqueName('QA Nove auditni jmeno'), phone: uniquePhone(), address: `${uniqueName('QA Nova ulice')} 7, Brno` };
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);
    const mark = await clientCards.auditMark();

    // Act 1: a note is added
    await card.addNote(firstText);
    await expect(card.newNoteSaved).toHaveText(clientTexts.saved);
    const [note] = await clientCards.notes(client.id);
    expect(note.text).toBe(firstText);

    // Act 2: its text is changed
    await card.saveNote(note.id, { text: secondText });
    await expect(card.noteSaved(note.id)).toHaveText(clientTexts.saved);

    // Act 3: the note is deleted
    await card.deleteNote(note.id);
    await expect(card.note(note.id)).toHaveCount(0);

    // Act 4: the name, the phone and the address are changed
    await card.fillContacts(newContacts);
    await card.saveContacts();
    await expect(card.contactsSaved).toHaveText(clientTexts.saved);
    expect(await clientCards.requireCard(client.id)).toMatchObject(newContacts);

    // Assert: four new entries about this client, and nowhere in them a text of a note or a contact, old or new
    const entries = await clientCards.auditAfter(mark, client.id);
    expect(entries.map((entry) => entry.action)).toEqual(['note.created', 'note.updated', 'note.deleted', 'client.updated']);
    const forbidden = [
      firstText,
      secondText,
      client.name,
      client.phone,
      client.phone.replaceAll(' ', ''),
      client.address ?? '',
      newContacts.name,
      newContacts.phone,
      newContacts.phone.replaceAll(' ', ''),
      newContacts.address,
    ];
    for (const entry of entries) {
      for (const value of forbidden) expect(entry.content, `the entry ${entry.action} must not hold "${value}"`).not.toContain(value);
    }
  },
);

// TC-17-70
// US-17/AK27: Když majitelka otevře výpis auditu, pak je u záznamů smazaného klienta napsáno „smazaný klient“. (zdroj: M-6/AK9)
test(
  'the audit names a deleted client "smazaný klient" and no longer by its name',
  { tag: ['@US-17', '@US-17/AK27', '@M-6/AK9', '@TC-17-70'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: a client without a booking and with a unique name
    const client = await clientCards.create({ name: uniqueName('QA Smazany klient') });
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);
    const audit = new OwnerClientAuditPage(page);
    const mark = await clientCards.auditMark();

    // Step 1 and 2: the phone is changed, then a note is added
    await card.open(client.id);
    await card.fillContacts({ phone: uniquePhone() });
    await card.saveContacts();
    await expect(card.contactsSaved).toHaveText(clientTexts.saved);
    await card.addNote(uniqueName('QA Poznamka'));
    await expect(card.newNoteSaved).toHaveText(clientTexts.saved);

    // Step 3: the audit of the client lists both entries with the name as a link to the card
    await audit.open(client.id);
    await expect(audit.rows).toHaveCount(2);
    await expect(audit.rowsOf(clientTexts.audit.clientUpdated)).toHaveCount(1);
    await expect(audit.cardLinkIn(audit.rowsOf(clientTexts.audit.clientUpdated), client.name)).toBeVisible();
    await expect(audit.rowsOf(clientTexts.audit.noteCreated)).toHaveCount(1);
    await expect(audit.cardLinkIn(audit.rowsOf(clientTexts.audit.noteCreated), client.name)).toBeVisible();

    // Step 4: the client is deleted
    await card.open(client.id);
    await card.askToDelete();
    await expect(card.deleteForGoodButton).toBeVisible();
    await card.confirmDelete();
    await expect(page).toHaveURL(/\/sprava\/klienti$/);

    // Step 5 and assert: the same audit lists three entries (the deletion is the third), each says "smazaný klient" and none has the name
    await audit.open(client.id);
    await expect(audit.rows).toHaveCount(3);
    await expect(audit.rows).toContainText([clientTexts.deletedClient, clientTexts.deletedClient, clientTexts.deletedClient]);
    await expect(audit.rowsOf(clientTexts.audit.clientDeleted)).toHaveCount(1);
    await expect(audit.rows.filter({ hasText: client.name })).toHaveCount(0);

    // Assert: the entries stay in the database after the client is gone
    const entries = await clientCards.auditAfter(mark, client.id);
    expect(entries.map((entry) => entry.action)).toEqual(['client.updated', 'note.created', 'client.deleted']);
    expect(await clientCards.card(client.id)).toBeUndefined();
  },
);
