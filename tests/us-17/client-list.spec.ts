// US-17 AK1, AK2 and AK26: the list of the clients (alphabetical, whole, with phones and links), no way to create a client on it, and the
// label "bez rezervací". The card itself (contacts, history, notes) is in the other files of this folder.
// Test cases: docs/test-cases/US-17-karta-klienta.md (TC-17-01, TC-17-02, TC-17-03, TC-17-15).
import { randomInt } from 'node:crypto';
import { clientTexts } from '../../data/client-texts';
import { OwnerClientCardPage } from '../../pages/owner-client-card-page';
import { OwnerClientsPage } from '../../pages/owner-clients-page';
import { expect, test } from '../../support/client-fixtures';
import { dayFromToday } from '../../support/dates';
import { signInOwner } from '../../support/overview-session';
import { uniqueName } from '../../support/services';

// TC-17-01
// US-17/AK1: Když majitelka otevře seznam klientů, pak vidí všechny klienty abecedně podle jména s telefonem, každého s odkazem na jeho kartu; seznam nemá hledání ani stránkování. (zdroj: M-6/AK3)
test(
  'the list shows the clients in Czech alphabetical order, each with a phone and a link to the card',
  { tag: ['@US-17', '@US-17/AK1', '@M-6/AK3', '@TC-17-01'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: six clients with one unique beginning of the name; inserted in an order that is not the alphabetical one
    const prefix = uniqueName('QA Seznam');
    const surnames = ['Dvořák', 'Chalupa', 'Cibulka', 'Ivanová', 'Čermák', 'Hájek'];
    const cards = new Map<string, { name: string; phone: string }>();
    for (const surname of surnames) {
      const card = await clientCards.create({ name: `${prefix} ${surname}` });
      cards.set(surname, { name: card.name, phone: card.phone });
    }
    await signInOwner(page, ownerPassword, testOwner);

    // Act 1: the owner opens "Klienti" in the menu
    const clients = new OwnerClientsPage(page);
    await clients.openFromNavigation();

    // Assert 1: all six, each with its phone, in the Czech order (Č after C, Ch after H)
    const inOrder = ['Cibulka', 'Čermák', 'Dvořák', 'Hájek', 'Chalupa', 'Ivanová'];
    await expect(clients.rowsWithPrefix(prefix)).toHaveCount(6);
    await expect(clients.rowsWithPrefix(prefix)).toContainText(inOrder.map((surname) => `${cards.get(surname)?.name} · ${cards.get(surname)?.phone}`));
    for (const surname of inOrder) await expect(clients.nameLink(cards.get(surname)?.name ?? '')).toBeVisible();

    // Act 2: the owner clicks the name of Čermák
    const cermak = cards.get('Čermák');
    if (!cermak) throw new Error('the card of Čermák was not prepared');
    await clients.openCardOf(cermak.name);

    // Assert 2: the card of Čermák with the name and the phone at the top
    await expect(new OwnerClientCardPage(page).heading).toHaveText(`${cermak.name} · ${cermak.phone}`);
  },
);

// TC-17-02
// US-17/AK1: Když majitelka otevře seznam klientů, pak vidí všechny klienty abecedně podle jména s telefonem, každého s odkazem na jeho kartu; seznam nemá hledání ani stránkování. (zdroj: M-6/AK3)
test(
  'the list shows all 60 clients on one page, with no search field and no paging',
  { tag: ['@US-17', '@US-17/AK1', '@M-6/AK3', '@TC-17-02'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: 60 clients with one unique beginning of the name
    const prefix = uniqueName('QA Mnoho');
    await clientCards.createMany(prefix, 60);
    await signInOwner(page, ownerPassword, testOwner);

    // Act
    const clients = new OwnerClientsPage(page);
    await clients.openFromNavigation();

    // Assert: all 60 on this one page; nothing to search with and no other page to go to
    await expect(clients.rowsWithPrefix(prefix)).toHaveCount(60);
    await expect(clients.searchFields).toHaveCount(0);
    await expect(clients.textFields).toHaveCount(0);
    await expect(clients.pagingLinks).toHaveCount(0);
  },
);

// TC-17-03
// US-17/AK2: Když majitelka hledá způsob, jak klienta založit samostatně, pak žádný není;
// klient vznikne jen potvrzením rezervace, ručním zápisem nebo volbou „Nový klient“ v detailu potvrzené rezervace. (zdroj: M-6/AK3)
test(
  'neither the list nor the card has a way to create a client, and the list says how a client arises',
  { tag: ['@US-17', '@US-17/AK2', '@M-6/AK3', '@TC-17-03'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: one client; the number of all clients before the owner opens anything
    const card = await clientCards.create();
    await signInOwner(page, ownerPassword, testOwner);
    const before = await clientCards.countAllCards();

    // Act 1: the list
    const clients = new OwnerClientsPage(page);
    await clients.openFromNavigation();

    // Assert 1: the introduction says how a client arises; no button, no field, no link that would create one
    await expect(clients.nameLink(card.name)).toBeVisible();
    await expect(clients.intro(clientTexts.intro)).toBeVisible();
    await expect(clients.buttons).toHaveCount(0);
    await expect(clients.textFields).toHaveCount(0);
    await expect(clients.creatingControls).toHaveCount(0);

    // Act 2: the card of the prepared client
    await clients.openCardOf(card.name);

    // Assert 2: the card has contacts to edit, but no control that would create a client
    const cardPage = new OwnerClientCardPage(page);
    await expect(cardPage.heading).toHaveText(`${card.name} · ${card.phone}`);
    await expect(cardPage.creatingControls).toHaveCount(0);

    // Assert 3: the database holds as many clients as before
    expect(await clientCards.countAllCards()).toBe(before);
  },
);

// TC-17-15
// US-17/AK26: Když majitelka otevře seznam klientů, pak jsou klienti bez rezervací označeni „bez rezervací“. (zdroj: M-6/AK9)
test(
  'only the client with no booking at all is marked "bez rezervací"',
  { tag: ['@US-17', '@US-17/AK26', '@M-6/AK9', '@TC-17-15'] },
  async ({ page, ownerPassword, testOwner, testServices, clientCards }) => {
    // Arrange: A without a booking, B with one cancelled booking, C with one confirmed booking (days far from today, so nothing of
    // other tests is on them)
    const service = await testServices.create({ name: uniqueName('QA Karta sluzba'), description: 'Test.', durationMinutes: 60, priceCzk: 700, active: true });
    const a = await clientCards.create();
    const b = await clientCards.create();
    const c = await clientCards.create();
    const firstDay = randomInt(200, 400);
    await clientCards.addBooking({ service, clientId: b.id, isoDay: dayFromToday(firstDay).iso, from: '10:00', to: '11:00', status: 'cancelled' });
    await clientCards.addBooking({ service, clientId: c.id, isoDay: dayFromToday(firstDay + 1).iso, from: '10:00', to: '11:00', status: 'confirmed' });
    expect(await clientCards.bookingsOfCard(a.id), 'the preparation gave client A a booking').toEqual([]);
    expect((await clientCards.bookingsOfCard(b.id)).map((booking) => booking.status)).toEqual(['cancelled']);
    expect((await clientCards.bookingsOfCard(c.id)).map((booking) => booking.status)).toEqual(['confirmed']);
    await signInOwner(page, ownerPassword, testOwner);

    // Act
    const clients = new OwnerClientsPage(page);
    await clients.openFromNavigation();

    // Assert: the label is in the row of A and in no other
    await expect(clients.rowOf(a.name)).toContainText(clientTexts.withoutBookings);
    await expect(clients.rowOf(b.name)).toBeVisible();
    await expect(clients.rowOf(b.name)).not.toContainText(clientTexts.withoutBookings);
    await expect(clients.rowOf(c.name)).toBeVisible();
    await expect(clients.rowOf(c.name)).not.toContainText(clientTexts.withoutBookings);
  },
);
