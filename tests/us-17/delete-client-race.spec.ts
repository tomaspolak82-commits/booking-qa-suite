// US-17 AK21 to AK24: deleting a client at the same moment as another operation on that client (assigning a booking, confirming a booking,
// writing a booking by hand, adding a note). One of the two wins, the other gets an understandable message, never "Něco se pokazilo".
// Test cases: docs/test-cases/US-17-poznamky-a-smazani-klienta.md (TC-17-65 to TC-17-68).
//
// How the race is made (docs/decisions.md, "Souběh v testech"; support/client-race.ts): the test holds the lock of the client's row
// (SELECT ... FOR UPDATE) in a connection of its own, sends the two operations in the order of the steps, waits until the database shows
// both of them waiting, and only then lets the lock go. Which of the two the database wakes first is not decided by the test, so each part
// compares the end with the two allowed ends and with the complete state in the database (the test case does not name the winner):
//  - the deletion came first: the client and its notes are gone and the other operation got "Vyberte prosím klienta z nabídky." (or, for
//    a note, an understandable message);
//  - the other operation came first: it is saved and the deletion got "Klient má přiřazenou rezervaci ..." (or, for a note, the question
//    comes again with 2 notes).
import { clientTexts } from '../../data/client-texts';
import { OwnerBookingDetailPage } from '../../pages/owner-booking-detail-page';
import { OwnerClientCardPage } from '../../pages/owner-client-card-page';
import { OwnerManualBookingPage } from '../../pages/owner-manual-booking-page';
import type { BookingOfCard, CardRow, TestClientCards } from '../../support/client-cards';
import { expect, test } from '../../support/client-fixtures';
import type { ClientRowLock } from '../../support/client-race';
import { dayFromToday, firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { signInOwner } from '../../support/overview-session';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';

// Both operations stand at the row of the client; the lock goes only now, so they really overlap.
async function letBothWaitThenGo(lock: ClientRowLock): Promise<void> {
  await expect.poll(() => lock.waitingConnections(), { message: 'both operations must be waiting for the row of the client' }).toBe(2);
  await lock.release();
}

// The end of a race of the deletion and an operation that needs the client: the client is gone ("deleted") or it stays ("kept").
async function endOf(cards: TestClientCards, clientId: string): Promise<'deleted' | 'kept'> {
  return (await cards.card(clientId)) === undefined ? 'deleted' : 'kept';
}

// TC-17-65
// US-17/AK21: Když se smazání klienta potká současně s přiřazením rezervace tomuto klientovi, pak vyhraje jedna operace
// a u druhé se objeví srozumitelná hláška, nikdy technická chyba. (zdroj: M-6/AK8)
test(
  'deleting a client and assigning a booking to it at the same moment: one wins, the other gives an understandable message',
  { tag: ['@US-17', '@US-17/AK21', '@M-6/AK8', '@TC-17-65'] },
  async ({ page, ownerPassword, testOwner, testServices, clientCards, clientRowLock }) => {
    // Arrange: two clients without a booking, each with one note; two confirmed bookings without a client
    const service = await testServices.create({ name: uniqueName('QA Souboh sluzba'), description: 'Test.', durationMinutes: 60, priceCzk: 700, active: true });
    const clientsAndBookings: { client: CardRow; booking: BookingOfCard }[] = [];
    for (const day of [270, 271]) {
      const client = await clientCards.create();
      await clientCards.addNote(client.id, { noteDate: dayFromToday(-1).iso, text: uniqueName('QA Poznamka') });
      const booking = await clientCards.addBooking({ service, clientId: null, isoDay: dayFromToday(day).iso, from: '10:00', to: '11:00', status: 'confirmed' });
      clientsAndBookings.push({ client, booking });
    }
    await signInOwner(page, ownerPassword, testOwner);
    const detailPage = await page.context().newPage();
    const card = new OwnerClientCardPage(page);
    const detail = new OwnerBookingDetailPage(detailPage);

    // Part 1 (steps 1 to 5): the deletion is sent first, then the assignment
    const first = clientsAndBookings[0];
    await card.open(first.client.id);
    await card.askToDelete();
    await expect(card.deleteAlert).toHaveText(clientTexts.deleteWarning(1));
    await detail.open(first.booking.id);
    await detail.chooseClient(first.booking.customerName, first.client.id);
    await clientRowLock.hold(first.client.id);
    const deletion1 = await card.startConfirmDelete();
    const assignment1 = await detail.startAssign();
    await letBothWaitThenGo(clientRowLock);
    await Promise.all([deletion1.answer, assignment1.answer]);

    // Assert part 1: one of the two ends, complete in the database, and the message that belongs to it
    const end1 = await endOf(clientCards, first.client.id);
    if (end1 === 'deleted') {
      expect(await clientCards.noteCount(first.client.id)).toBe(0);
      expect((await clientCards.bookingState(first.booking.id))?.clientId).toBeNull();
      await expect(page).toHaveURL(/\/sprava\/klienti$/);
      await expect(detail.alertWith(clientTexts.errors.clientNotFound)).toBeVisible();
    } else {
      expect(await clientCards.noteCount(first.client.id)).toBe(1);
      expect((await clientCards.bookingState(first.booking.id))?.clientId).toBe(first.client.id);
      expect(await (await deletion1.answer).state()).toEqual({ status: 'error', code: 'CLIENT_HAS_BOOKINGS' });
      await expect(card.deleteAlert).toBeVisible();
      await expect(card.deleteAlert).toHaveText(clientTexts.errors.hasBookings);
      await expect(detail.assignSaved).toHaveText(clientTexts.saved);
    }
    await expect(card.deleteAlert.filter({ hasText: clientTexts.errors.unexpected })).toHaveCount(0);
    await expect(detail.alertWith(clientTexts.errors.unexpected)).toHaveCount(0);

    // Part 2 (steps 6 to 10): the second client; now the assignment is sent first, then the deletion
    const second = clientsAndBookings[1];
    await card.open(second.client.id);
    await card.askToDelete();
    await expect(card.deleteAlert).toHaveText(clientTexts.deleteWarning(1));
    await detail.open(second.booking.id);
    await detail.chooseClient(second.booking.customerName, second.client.id);
    await clientRowLock.hold(second.client.id);
    const assignment2 = await detail.startAssign();
    const deletion2 = await card.startConfirmDelete();
    await letBothWaitThenGo(clientRowLock);
    await Promise.all([deletion2.answer, assignment2.answer]);

    // Assert part 2: the same
    const end2 = await endOf(clientCards, second.client.id);
    if (end2 === 'deleted') {
      expect(await clientCards.noteCount(second.client.id)).toBe(0);
      expect((await clientCards.bookingState(second.booking.id))?.clientId).toBeNull();
      await expect(page).toHaveURL(/\/sprava\/klienti$/);
      await expect(detail.alertWith(clientTexts.errors.clientNotFound)).toBeVisible();
    } else {
      expect(await clientCards.noteCount(second.client.id)).toBe(1);
      expect((await clientCards.bookingState(second.booking.id))?.clientId).toBe(second.client.id);
      expect(await (await deletion2.answer).state()).toEqual({ status: 'error', code: 'CLIENT_HAS_BOOKINGS' });
      await expect(card.deleteAlert).toBeVisible();
      await expect(card.deleteAlert).toHaveText(clientTexts.errors.hasBookings);
      await expect(detail.assignSaved).toHaveText(clientTexts.saved);
    }
    await expect(card.deleteAlert.filter({ hasText: clientTexts.errors.unexpected })).toHaveCount(0);
    await expect(detail.alertWith(clientTexts.errors.unexpected)).toHaveCount(0);
  },
);

// TC-17-66
// US-17/AK22: Když se smazání klienta potká současně s potvrzením rezervace přiřazené tomuto klientovi, pak vyhraje jedna operace
// a u druhé se objeví srozumitelná hláška, nikdy technická chyba. (zdroj: M-6/AK8)
test(
  'deleting a client and confirming a booking with it at the same moment: one wins, the other gives an understandable message',
  { tag: ['@US-17', '@US-17/AK22', '@M-6/AK8', '@TC-17-66'] },
  async ({ page, ownerPassword, testOwner, testServices, clientCards, clientRowLock }) => {
    // Arrange: two clients without a booking, each with one note; two pending bookings
    const service = await testServices.create({ name: uniqueName('QA Souboh sluzba'), description: 'Test.', durationMinutes: 60, priceCzk: 700, active: true });
    const clientsAndBookings: { client: CardRow; booking: BookingOfCard }[] = [];
    for (const day of [272, 273]) {
      const client = await clientCards.create();
      await clientCards.addNote(client.id, { noteDate: dayFromToday(-1).iso, text: uniqueName('QA Poznamka') });
      const booking = await clientCards.addBooking({ service, clientId: null, isoDay: dayFromToday(day).iso, from: '10:00', to: '11:00', status: 'pending' });
      clientsAndBookings.push({ client, booking });
    }
    await signInOwner(page, ownerPassword, testOwner);
    const detailPage = await page.context().newPage();
    const card = new OwnerClientCardPage(page);
    const detail = new OwnerBookingDetailPage(detailPage);

    // Part 1 (steps 1 to 5): the deletion first, then the confirmation with this client
    const first = clientsAndBookings[0];
    await card.open(first.client.id);
    await card.askToDelete();
    await expect(card.deleteAlert).toHaveText(clientTexts.deleteWarning(1));
    await detail.open(first.booking.id);
    await detail.chooseClient(first.booking.customerName, first.client.id);
    await clientRowLock.hold(first.client.id);
    const deletion1 = await card.startConfirmDelete();
    const confirmation1 = await detail.startConfirm(first.booking.customerName);
    await letBothWaitThenGo(clientRowLock);
    await Promise.all([deletion1.answer, confirmation1.answer]);

    // Assert part 1
    const end1 = await endOf(clientCards, first.client.id);
    if (end1 === 'deleted') {
      expect(await clientCards.noteCount(first.client.id)).toBe(0);
      expect(await clientCards.bookingState(first.booking.id)).toMatchObject({ status: 'pending', clientId: null });
      await expect(page).toHaveURL(/\/sprava\/klienti$/);
      await expect(detail.alertWith(clientTexts.errors.clientNotFound)).toBeVisible();
    } else {
      expect(await clientCards.noteCount(first.client.id)).toBe(1);
      expect(await clientCards.bookingState(first.booking.id)).toMatchObject({ status: 'confirmed', clientId: first.client.id });
      expect(await (await deletion1.answer).state()).toEqual({ status: 'error', code: 'CLIENT_HAS_BOOKINGS' });
      await expect(card.deleteAlert).toBeVisible();
      await expect(card.deleteAlert).toHaveText(clientTexts.errors.hasBookings);
      await expect(detail.status).toHaveText(clientTexts.status.confirmed);
    }
    await expect(card.deleteAlert.filter({ hasText: clientTexts.errors.unexpected })).toHaveCount(0);
    await expect(detail.alertWith(clientTexts.errors.unexpected)).toHaveCount(0);

    // Part 2 (steps 6 to 10): the second client; the confirmation first, then the deletion
    const second = clientsAndBookings[1];
    await card.open(second.client.id);
    await card.askToDelete();
    await expect(card.deleteAlert).toHaveText(clientTexts.deleteWarning(1));
    await detail.open(second.booking.id);
    await detail.chooseClient(second.booking.customerName, second.client.id);
    await clientRowLock.hold(second.client.id);
    const confirmation2 = await detail.startConfirm(second.booking.customerName);
    const deletion2 = await card.startConfirmDelete();
    await letBothWaitThenGo(clientRowLock);
    await Promise.all([deletion2.answer, confirmation2.answer]);

    // Assert part 2
    const end2 = await endOf(clientCards, second.client.id);
    if (end2 === 'deleted') {
      expect(await clientCards.noteCount(second.client.id)).toBe(0);
      expect(await clientCards.bookingState(second.booking.id)).toMatchObject({ status: 'pending', clientId: null });
      await expect(page).toHaveURL(/\/sprava\/klienti$/);
      await expect(detail.alertWith(clientTexts.errors.clientNotFound)).toBeVisible();
    } else {
      expect(await clientCards.noteCount(second.client.id)).toBe(1);
      expect(await clientCards.bookingState(second.booking.id)).toMatchObject({ status: 'confirmed', clientId: second.client.id });
      expect(await (await deletion2.answer).state()).toEqual({ status: 'error', code: 'CLIENT_HAS_BOOKINGS' });
      await expect(card.deleteAlert).toBeVisible();
      await expect(card.deleteAlert).toHaveText(clientTexts.errors.hasBookings);
      await expect(detail.status).toHaveText(clientTexts.status.confirmed);
    }
    await expect(card.deleteAlert.filter({ hasText: clientTexts.errors.unexpected })).toHaveCount(0);
    await expect(detail.alertWith(clientTexts.errors.unexpected)).toHaveCount(0);
  },
);

// TC-17-67
// US-17/AK23: Když se smazání klienta potká současně s ručním zápisem rezervace pro tohoto klienta, pak vyhraje jedna operace
// a u druhé se objeví srozumitelná hláška, nikdy technická chyba. (zdroj: M-6/AK8)
test(
  'deleting a client and writing a booking for it by hand at the same moment: one wins, the other gives an understandable message',
  { tag: ['@US-17', '@US-17/AK23', '@M-6/AK8', '@TC-17-67'] },
  async ({ page, db, ownerPassword, testOwner, testServices, clientCards, clientRowLock }) => {
    // Arrange: an open day from the day after tomorrow without anything of anybody else; an active service of 60 minutes; two clients
    // without a booking, each with one note
    const day = firstOpenDayFromDayAfterTomorrow();
    await requireEmptyDays(db, [day.iso]);
    const service = await testServices.create({ name: uniqueName('QA Souboh sluzba'), description: 'Test.', durationMinutes: 60, priceCzk: 700, active: true });
    type Prepared = { client: CardRow; time: string; customerName: string };
    const clients: Prepared[] = [];
    for (const time of ['10:00', '12:00']) {
      const client = await clientCards.create();
      await clientCards.addNote(client.id, { noteDate: dayFromToday(-1).iso, text: uniqueName('QA Poznamka') });
      const customerName = uniqueName('QA Rucni zapis');
      clientCards.trackBookingName(customerName);
      clients.push({ client, time, customerName });
    }
    await signInOwner(page, ownerPassword, testOwner);
    const manualPage = await page.context().newPage();
    const card = new OwnerClientCardPage(page);
    const manual = new OwnerManualBookingPage(manualPage);
    const writing = (entry: Prepared) => ({
      serviceName: service.name,
      place: 'u nás' as const,
      isoDay: day.iso,
      time: entry.time,
      name: entry.customerName,
      phone: uniquePhone(),
    });

    // Part 1 (steps 1 to 5): the deletion first, then the booking at 10:00 with the first client
    const first = clients[0];
    await card.open(first.client.id);
    await card.askToDelete();
    await expect(card.deleteAlert).toHaveText(clientTexts.deleteWarning(1));
    await manual.open();
    await manual.fill(writing(first));
    await manual.chooseClient(first.client.id);
    await clientRowLock.hold(first.client.id);
    const deletion1 = await card.startConfirmDelete();
    const writing1 = await manual.startSubmit();
    await letBothWaitThenGo(clientRowLock);
    await Promise.all([deletion1.answer, writing1.answer]);

    // Assert part 1
    const end1 = await endOf(clientCards, first.client.id);
    const bookings1 = await clientCards.bookingsOfCustomer(first.customerName);
    if (end1 === 'deleted') {
      expect(await clientCards.noteCount(first.client.id)).toBe(0);
      expect(bookings1).toEqual([]);
      await expect(page).toHaveURL(/\/sprava\/klienti$/);
      await expect(manual.alertWith(clientTexts.errors.clientNotFound)).toBeVisible();
    } else {
      expect(await clientCards.noteCount(first.client.id)).toBe(1);
      expect(bookings1.map((booking) => booking.clientId)).toEqual([first.client.id]);
      expect(await (await deletion1.answer).state()).toEqual({ status: 'error', code: 'CLIENT_HAS_BOOKINGS' });
      await expect(card.deleteAlert).toBeVisible();
      await expect(card.deleteAlert).toHaveText(clientTexts.errors.hasBookings);
      await expect(manualPage).toHaveURL(/\/sprava\/rezervace\/[0-9a-f-]{36}$/);
    }
    await expect(card.deleteAlert.filter({ hasText: clientTexts.errors.unexpected })).toHaveCount(0);
    await expect(manual.alertWith(clientTexts.errors.unexpected)).toHaveCount(0);

    // Part 2 (steps 6 to 10): the second client; the booking at 12:00 first, then the deletion
    const second = clients[1];
    await card.open(second.client.id);
    await card.askToDelete();
    await expect(card.deleteAlert).toHaveText(clientTexts.deleteWarning(1));
    await manual.open();
    await manual.fill(writing(second));
    await manual.chooseClient(second.client.id);
    await clientRowLock.hold(second.client.id);
    const writing2 = await manual.startSubmit();
    const deletion2 = await card.startConfirmDelete();
    await letBothWaitThenGo(clientRowLock);
    await Promise.all([deletion2.answer, writing2.answer]);

    // Assert part 2
    const end2 = await endOf(clientCards, second.client.id);
    const bookings2 = await clientCards.bookingsOfCustomer(second.customerName);
    if (end2 === 'deleted') {
      expect(await clientCards.noteCount(second.client.id)).toBe(0);
      expect(bookings2).toEqual([]);
      await expect(page).toHaveURL(/\/sprava\/klienti$/);
      await expect(manual.alertWith(clientTexts.errors.clientNotFound)).toBeVisible();
    } else {
      expect(await clientCards.noteCount(second.client.id)).toBe(1);
      expect(bookings2.map((booking) => booking.clientId)).toEqual([second.client.id]);
      expect(await (await deletion2.answer).state()).toEqual({ status: 'error', code: 'CLIENT_HAS_BOOKINGS' });
      await expect(card.deleteAlert).toBeVisible();
      await expect(card.deleteAlert).toHaveText(clientTexts.errors.hasBookings);
      await expect(manualPage).toHaveURL(/\/sprava\/rezervace\/[0-9a-f-]{36}$/);
    }
    await expect(card.deleteAlert.filter({ hasText: clientTexts.errors.unexpected })).toHaveCount(0);
    await expect(manual.alertWith(clientTexts.errors.unexpected)).toHaveCount(0);
  },
);

// TC-17-68
// US-17/AK24: Když se smazání klienta potká současně s přidáním poznámky k tomuto klientovi, pak vyhraje jedna operace a u druhé se objeví srozumitelná hláška, nikdy technická chyba. (zdroj: M-6/AK8)
test(
  'deleting a client and adding a note to it at the same moment: one wins, the other gives an understandable message',
  { tag: ['@US-17', '@US-17/AK24', '@M-6/AK8', '@TC-17-68'] },
  async ({ page, ownerPassword, testOwner, clientCards, clientRowLock }) => {
    // Arrange: two clients without a booking, each with one note; the first window shows the card and asks, the second one is the same card
    const clients: CardRow[] = [];
    for (let index = 0; index < 2; index += 1) {
      const client = await clientCards.create();
      await clientCards.addNote(client.id, { noteDate: dayFromToday(-1).iso, text: uniqueName('QA Poznamka') });
      clients.push(client);
    }
    await signInOwner(page, ownerPassword, testOwner);
    const secondPage = await page.context().newPage();
    const window1 = new OwnerClientCardPage(page);
    const window2 = new OwnerClientCardPage(secondPage);
    const mark = await clientCards.auditMark();

    // Part 1 (steps 1 to 5): the deletion in the first window first, then the new note in the second one
    const first = clients[0];
    await window1.open(first.id);
    await window2.open(first.id);
    await window1.askToDelete();
    await expect(window1.deleteAlert).toHaveText(clientTexts.deleteWarning(1));
    await clientRowLock.hold(first.id);
    const deletion1 = await window1.startConfirmDelete();
    const note1 = await window2.startAddNote(uniqueName('QA Nova poznamka'));
    await letBothWaitThenGo(clientRowLock);
    await Promise.all([deletion1.answer, note1.answer]);

    // Assert part 1
    const end1 = await endOf(clientCards, first.id);
    const audit1 = (await clientCards.auditAfter(mark, first.id)).filter((entry) => entry.action === 'client.deleted');
    if (end1 === 'deleted') {
      expect(await clientCards.noteCount(first.id)).toBe(0);
      expect(audit1).toHaveLength(1);
      await expect(page).toHaveURL(/\/sprava\/klienti$/);
      // The card is gone, so the second window shows no form to carry the message (see the report); the answer carries the code
      expect(await (await note1.answer).state()).toEqual({ status: 'error', code: 'CLIENT_NOT_FOUND' });
    } else {
      expect(await clientCards.noteCount(first.id)).toBe(2);
      expect(audit1).toEqual([]);
      await expect(window1.deleteAlert).toHaveText(clientTexts.deleteWarning(2));
      await expect(window2.newNoteSaved).toHaveText(clientTexts.saved);
    }

    // Part 2 (steps 6 to 10): the second client; the note first, then the deletion
    const second = clients[1];
    await window1.open(second.id);
    await window2.open(second.id);
    await window1.askToDelete();
    await expect(window1.deleteAlert).toHaveText(clientTexts.deleteWarning(1));
    await clientRowLock.hold(second.id);
    const note2 = await window2.startAddNote(uniqueName('QA Nova poznamka'));
    const deletion2 = await window1.startConfirmDelete();
    await letBothWaitThenGo(clientRowLock);
    await Promise.all([deletion2.answer, note2.answer]);

    // Assert part 2
    const end2 = await endOf(clientCards, second.id);
    const audit2 = (await clientCards.auditAfter(mark, second.id)).filter((entry) => entry.action === 'client.deleted');
    if (end2 === 'deleted') {
      expect(await clientCards.noteCount(second.id)).toBe(0);
      expect(audit2).toHaveLength(1);
      await expect(page).toHaveURL(/\/sprava\/klienti$/);
      expect(await (await note2.answer).state()).toEqual({ status: 'error', code: 'CLIENT_NOT_FOUND' });
    } else {
      expect(await clientCards.noteCount(second.id)).toBe(2);
      expect(audit2).toEqual([]);
      await expect(window1.deleteAlert).toHaveText(clientTexts.deleteWarning(2));
      await expect(window2.newNoteSaved).toHaveText(clientTexts.saved);
    }
  },
);
