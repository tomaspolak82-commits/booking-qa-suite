// US-17 AK3 to AK10 and AK28: editing the contacts of a card (name, phone, address): what is saved, what is refused, the phone written
// in another way, and a form that was opened before the card changed. Every sending is proved by the database, not only by the message.
// Test cases: docs/test-cases/US-17-karta-klienta.md (TC-17-04 to TC-17-13, TC-17-16).
import { clientTexts } from '../../data/client-texts';
import { OwnerClientCardPage } from '../../pages/owner-client-card-page';
import { OwnerClientsPage } from '../../pages/owner-clients-page';
import { expect, test } from '../../support/client-fixtures';
import { addressOfLength, textOfLength } from '../../support/client-text';
import { signInOwner } from '../../support/overview-session';
import { uniqueName } from '../../support/services';

const ORIGINAL_PHONE = '602 111 222';
const ORIGINAL_ADDRESS = 'Stará 12, Praha';

// TC-17-04
// US-17/AK3: Když majitelka upraví na kartě jméno a telefon (např. `777 123 456`), pak se kontakty uloží; telefon o 8 číslicích nebo prázdné jméno se neuloží. (zdroj: M-6/AK4)
test(
  'editing the name and the phone saves the contacts and keeps the address',
  { tag: ['@US-17', '@US-17/AK3', '@M-6/AK4', '@TC-17-04', '@core'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: a client with an address and the phone 602 111 222
    const client = await clientCards.create({ phone: ORIGINAL_PHONE, address: ORIGINAL_ADDRESS });
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);

    // Act
    const newName = uniqueName('QA Nove jmeno');
    await card.fillContacts({ name: newName, phone: '777 123 456' });
    await card.saveContacts();

    // Assert: the message, the top of the card, the database
    await expect(card.contactsSaved).toHaveText(clientTexts.saved);
    await expect(card.heading).toHaveText(`${newName} · 777 123 456`);
    expect(await clientCards.requireCard(client.id)).toMatchObject({ name: newName, phone: '777 123 456', address: ORIGINAL_ADDRESS });

    // Assert: the card opened again and the list show the same
    await card.open(client.id);
    await expect(card.heading).toHaveText(`${newName} · 777 123 456`);
    await expect(card.nameField).toHaveValue(newName);
    await expect(card.phoneField).toHaveValue('777 123 456');
    await expect(card.addressField).toHaveValue(ORIGINAL_ADDRESS);
    const clients = new OwnerClientsPage(page);
    await clients.open();
    await expect(clients.rowOf(newName)).toContainText(`${newName} · 777 123 456`);
  },
);

// TC-17-05
// US-17/AK3: Když majitelka upraví na kartě jméno a telefon (např. `777 123 456`), pak se kontakty uloží; telefon o 8 číslicích nebo prázdné jméno se neuloží. (zdroj: M-6/AK4)
test(
  'a phone of 8 digits, an empty name and a name of spaces are not saved',
  { tag: ['@US-17', '@US-17/AK3', '@M-6/AK4', '@TC-17-05'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: a client with the phone 602 111 222
    const client = await clientCards.create({ phone: ORIGINAL_PHONE });
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);
    const unchanged = async (): Promise<void> => {
      expect(await clientCards.requireCard(client.id)).toMatchObject({ name: client.name, phone: ORIGINAL_PHONE, version: 1 });
    };

    // Step 2: a phone of 8 digits passes the field and the server refuses it
    await card.fillContacts({ phone: '777 123 45' });
    await card.saveContacts();
    await expect(card.contactsError).toHaveText(clientTexts.errors.invalidPhone);
    await unchanged();

    // Step 3: the phone back, the name emptied; the browser's own check is switched off, so the refusal comes from the application
    await card.switchOffBrowserChecksOfContacts();
    await card.fillContacts({ name: '', phone: ORIGINAL_PHONE });
    await card.saveContacts();
    await expect(card.contactsError).toHaveText(clientTexts.errors.invalidInput);
    await unchanged();

    // Step 4: a name of spaces only
    await card.switchOffBrowserChecksOfContacts();
    await card.fillContacts({ name: '   ', phone: ORIGINAL_PHONE });
    await card.saveContacts();
    await expect(card.contactsError).toHaveText(clientTexts.errors.invalidInput);
    await unchanged();
  },
);

// TC-17-06
// US-17/AK4: Když majitelka zadá na kartě telefon o 10 číslicích, s předvolbou `00420…`, s předvolbou `+421…`, s první číslicí 0 nebo s písmeny,
// pak se každý z těchto telefonů neuloží (stejná kontrola jako u klienta). (zdroj: M-6/AK4, R-08/AK1)
test(
  'five wrong ways to write a phone are not saved',
  { tag: ['@US-17', '@US-17/AK4', '@M-6/AK4', '@R-08/AK1', '@TC-17-06'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: a client with the phone 602 111 222
    const client = await clientCards.create({ phone: ORIGINAL_PHONE });
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);

    // Act and assert, one phone after another: ten digits, 00420, +421, a zero first, a letter
    for (const phone of ['777 123 4567', '00420 777 123 456', '+421 777 123 456', '077 123 456', '777 12a 456']) {
      await card.fillContacts({ phone });
      await expect(card.phoneField).toHaveValue(phone);
      await card.saveContacts();
      await expect(card.contactsError, `the answer to the phone "${phone}"`).toHaveText(clientTexts.errors.invalidPhone);
      expect(await clientCards.requireCard(client.id), `the phone "${phone}" must not be saved`).toMatchObject({ phone: ORIGINAL_PHONE, version: 1 });
    }
  },
);

// TC-17-07
// US-17/AK5: Když majitelka zadá na kartě jméno o 100 znacích, pak se uloží; jméno o 101 znacích se neuloží. (zdroj: M-6/AK4, R-09/AK1)
test(
  'a name of 100 characters is saved',
  { tag: ['@US-17', '@US-17/AK5', '@M-6/AK4', '@R-09/AK1', '@TC-17-07'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: a client with a short name
    const client = await clientCards.create();
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);
    const name = textOfLength(uniqueName('QA Jmeno'), 100);
    expect(name).toHaveLength(100);

    // Act
    await card.fillContacts({ name });
    await expect(card.nameField).toHaveValue(name);
    await card.saveContacts();

    // Assert: the message, the whole name on the card, the database
    await expect(card.contactsSaved).toHaveText(clientTexts.saved);
    await expect(card.nameField).toHaveValue(name);
    const stored = await clientCards.requireCard(client.id);
    expect(stored.name).toBe(name);
    expect(stored.name).toHaveLength(100);
  },
);

// TC-17-08
// US-17/AK5: Když majitelka zadá na kartě jméno o 100 znacích, pak se uloží; jméno o 101 znacích se neuloží. (zdroj: M-6/AK4, R-09/AK1)
test(
  'a name of 101 characters is not saved',
  { tag: ['@US-17', '@US-17/AK5', '@M-6/AK4', '@R-09/AK1', '@TC-17-08'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: a client with a short name
    const client = await clientCards.create();
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);
    const name = textOfLength(uniqueName('QA Jmeno'), 101);

    // Act: the limit of the field is taken off, so what the field would cut off reaches the server
    await card.switchOffBrowserChecksOfContacts();
    await card.fillContacts({ name });
    await expect(card.nameField).toHaveValue(name);
    await card.saveContacts();

    // Assert: the refusal of the application (not the database), nothing saved
    await expect(card.contactsError).toHaveText(clientTexts.errors.invalidInput);
    expect(await clientCards.requireCard(client.id)).toMatchObject({ name: client.name, version: 1 });
  },
);

// TC-17-09
// US-17/AK6: Když majitelka zadá na kartě adresu o 5 znacích nebo o 200 znacích bez mezer na okrajích, pak se uloží. (zdroj: M-6/AK4)
test(
  'an address of 5 and an address of 200 characters are saved',
  { tag: ['@US-17', '@US-17/AK6', '@M-6/AK4', '@TC-17-09'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: a client without an address
    const client = await clientCards.create({ address: null });
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);
    const short = addressOfLength(5);
    const long = addressOfLength(200);

    // Step 2: 5 characters
    await card.fillContacts({ address: short });
    await card.saveContacts();
    await expect(card.contactsSaved).toHaveText(clientTexts.saved);
    await expect(card.addressField).toHaveValue(short);
    expect((await clientCards.requireCard(client.id)).address).toBe(short);

    // Step 3: 200 characters over the saved one (the form was drawn again after the first save)
    await card.fillContacts({ address: long });
    await expect(card.addressField).toHaveValue(long);
    await card.saveContacts();
    await expect(card.contactsSaved).toHaveText(clientTexts.saved);
    await expect(card.addressField).toHaveValue(long);
    const stored = (await clientCards.requireCard(client.id)).address;
    expect(stored).toBe(long);
    expect(stored).toHaveLength(200);
  },
);

// TC-17-10
// US-17/AK7: Když majitelka zadá na kartě adresu o 4 nebo 201 znacích, pak se neuloží. (zdroj: M-6/AK4)
test(
  'an address of 4 and an address of 201 characters are not saved',
  { tag: ['@US-17', '@US-17/AK7', '@M-6/AK4', '@TC-17-10'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: a client with an address
    const client = await clientCards.create({ address: ORIGINAL_ADDRESS });
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);

    // Step 2: 4 characters
    await card.fillContacts({ address: addressOfLength(4) });
    await card.saveContacts();
    await expect(card.contactsError).toHaveText(clientTexts.errors.invalidAddress);
    expect((await clientCards.requireCard(client.id)).address).toBe(ORIGINAL_ADDRESS);

    // Step 3: 201 characters (the limit of the field is taken off, so the whole text reaches the server)
    const tooLong = addressOfLength(201);
    await card.switchOffBrowserChecksOfContacts();
    await card.fillContacts({ address: tooLong });
    await expect(card.addressField).toHaveValue(tooLong);
    await card.saveContacts();
    await expect(card.contactsError).toHaveText(clientTexts.errors.invalidAddress);
    expect(await clientCards.requireCard(client.id)).toMatchObject({ address: ORIGINAL_ADDRESS, version: 1 });
  },
);

// TC-17-11
// US-17/AK8: Když majitelka zadá na kartě adresu `  abcd  ` (po odstranění mezer na okrajích 4 znaky) nebo adresu jen z mezer, pak se neuloží. (zdroj: M-6/AK4)
test(
  'an address that is 4 characters between spaces and an address of spaces only are not saved',
  { tag: ['@US-17', '@US-17/AK8', '@M-6/AK4', '@TC-17-11'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: a client with an address, so a deleted address would show
    const client = await clientCards.create({ address: ORIGINAL_ADDRESS });
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);

    // Step 2: two spaces, four letters, two spaces
    await card.fillContacts({ address: '  abcd  ' });
    await expect(card.addressField).toHaveValue('  abcd  ');
    await card.saveContacts();
    expect((await clientCards.requireCard(client.id)).address, 'the address after "  abcd  "').toBe(ORIGINAL_ADDRESS);
    await expect(card.contactsError).toHaveText(clientTexts.errors.invalidAddress);

    // Step 3: spaces only
    await card.fillContacts({ address: '   ' });
    await expect(card.addressField).toHaveValue('   ');
    await card.saveContacts();
    expect((await clientCards.requireCard(client.id)).address, 'the address after spaces only').toBe(ORIGINAL_ADDRESS);
    await expect(card.contactsError).toHaveText(clientTexts.errors.invalidAddress);
  },
);

// TC-17-12
// US-17/AK9: Když majitelka na kartě vymaže pole adresy a uloží, pak se adresa odstraní. (zdroj: M-6/AK4)
test(
  'clearing the address field and saving removes the address',
  { tag: ['@US-17', '@US-17/AK9', '@M-6/AK4', '@TC-17-12'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: a client with an address
    const client = await clientCards.create({ phone: ORIGINAL_PHONE, address: ORIGINAL_ADDRESS });
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);

    // Act
    await card.fillContacts({ address: '' });
    await card.saveContacts();

    // Assert: the message; after the card is opened again the field is empty and the name and the phone are as before
    await expect(card.contactsSaved).toHaveText(clientTexts.saved);
    await card.open(client.id);
    await expect(card.addressField).toHaveValue('');
    await expect(card.nameField).toHaveValue(client.name);
    await expect(card.phoneField).toHaveValue(ORIGINAL_PHONE);
    const stored = await clientCards.requireCard(client.id);
    expect(stored.address).toBeNull();
    expect(stored).toMatchObject({ name: client.name, phone: ORIGINAL_PHONE });
  },
);

// TC-17-13
// US-17/AK10: Když majitelka odešle úpravu karty ze zastaralého formuláře (karta se mezitím změnila), pak se úprava neuloží. (zdroj: M-6/AK4)
test(
  'an edit sent from a form that is out of date is not saved',
  { tag: ['@US-17', '@US-17/AK10', '@M-6/AK4', '@TC-17-13'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: a client with the phone 602 111 222; the first window shows the card
    const client = await clientCards.create({ phone: ORIGINAL_PHONE });
    await signInOwner(page, ownerPassword, testOwner);
    const first = new OwnerClientCardPage(page);
    await first.open(client.id);

    // Step 2: the second window (the same login) changes the phone and saves
    const secondPage = await page.context().newPage();
    const second = new OwnerClientCardPage(secondPage);
    await second.open(client.id);
    await second.fillContacts({ phone: '777 123 456' });
    await second.saveContacts();
    await expect(second.contactsSaved).toHaveText(clientTexts.saved);

    // Step 3: the first window (the old card) changes the name and saves
    await page.bringToFront();
    await first.fillContacts({ name: uniqueName('QA Nove jmeno') });
    await first.saveContacts();

    // Assert: the message that the card changed meanwhile; the phone of the second window, the old name
    await expect(first.contactsError).toHaveText(clientTexts.errors.stale);
    expect(await clientCards.requireCard(client.id)).toMatchObject({ name: client.name, phone: '777 123 456', version: 2 });
  },
);

// TC-17-16
// US-17/AK28: Když majitelka na kartě zadá telefon v jiném zápisu (např. `+420777123456`), pak se uloží a na kartě se ukáže ve tvaru `777 123 456`. (zdroj: M-6/AK4)
test(
  'a phone written another way is saved and shown as 777 123 456',
  { tag: ['@US-17', '@US-17/AK28', '@M-6/AK4', '@TC-17-16'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: three clients with the phone 602 111 222
    const clients = [
      await clientCards.create({ phone: ORIGINAL_PHONE }),
      await clientCards.create({ phone: ORIGINAL_PHONE }),
      await clientCards.create({ phone: ORIGINAL_PHONE }),
    ];
    const spellings = ['+420777123456', '777123456', '+420 777 123 456'];
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);

    // Act and assert, one client after another
    for (const [index, client] of clients.entries()) {
      await card.open(client.id);
      await card.fillContacts({ phone: spellings[index] });
      await card.saveContacts();
      await expect(card.contactsSaved, `the answer to "${spellings[index]}"`).toHaveText(clientTexts.saved);
      await expect(card.heading).toHaveText(`${client.name} · 777 123 456`);
      expect((await clientCards.requireCard(client.id)).phone, `the stored phone for "${spellings[index]}"`).toBe('777 123 456');
      await card.open(client.id);
      await expect(card.phoneField).toHaveValue('777 123 456');
    }

    // Assert: the list shows the same for all three
    const list = new OwnerClientsPage(page);
    await list.open();
    for (const client of clients) await expect(list.rowOf(client.name)).toContainText(`${client.name} · 777 123 456`);
  },
);
