// US-17 AK11: the history of the bookings on the card of a client (all states, newest first, a link to the detail, only the client's own).
// Test case: docs/test-cases/US-17-karta-klienta.md (TC-17-14).
import { clientTexts } from '../../data/client-texts';
import { OwnerBookingDetailPage } from '../../pages/owner-booking-detail-page';
import { OwnerClientCardPage } from '../../pages/owner-client-card-page';
import { expect, test } from '../../support/client-fixtures';
import { czechDatePattern, dayFromToday } from '../../support/dates';
import { signInOwner } from '../../support/overview-session';
import { uniqueName } from '../../support/services';

// TC-17-14
// US-17/AK11: Když majitelka otevře kartu klienta, pak historie ukáže všechny rezervace klienta ve všech stavech, nejnovější první, každou s odkazem na detail. (zdroj: M-6/AK4)
test(
  'the history lists the bookings of the client in all states, newest first, each with a link to its detail',
  { tag: ['@US-17', '@US-17/AK11', '@M-6/AK4', '@TC-17-14'] },
  async ({ page, ownerPassword, testOwner, testServices, clientCards }) => {
    // Arrange: a client with a confirmed booking a week ago, a cancelled one in 5 days and a pending one in 10 days; another client
    // has a booking of its own
    const service = await testServices.create({ name: uniqueName('QA Historie sluzba'), description: 'Test.', durationMinutes: 60, priceCzk: 700, active: true });
    const client = await clientCards.create();
    const other = await clientCards.create();
    const past = dayFromToday(-7);
    const middle = dayFromToday(5);
    const future = dayFromToday(10);
    await clientCards.addBooking({ service, clientId: client.id, isoDay: past.iso, from: '10:00', to: '11:00', status: 'confirmed' });
    const cancelled = await clientCards.addBooking({ service, clientId: client.id, isoDay: middle.iso, from: '10:00', to: '11:00', status: 'cancelled' });
    await clientCards.addBooking({ service, clientId: client.id, isoDay: future.iso, from: '10:00', to: '11:00', status: 'pending' });
    await clientCards.addBooking({ service, clientId: other.id, isoDay: dayFromToday(6).iso, from: '10:00', to: '11:00', status: 'confirmed' });
    expect(await clientCards.bookingsOfCard(client.id)).toHaveLength(3);
    expect(await clientCards.bookingsOfCard(other.id)).toHaveLength(1);
    await signInOwner(page, ownerPassword, testOwner);

    // Act 1: the owner opens the card
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);

    // Assert 1: exactly three bookings, in the order pending (in 10 days), cancelled (in 5 days), confirmed (a week ago), each with its
    // term, service, state and link to the detail; the booking of the other client is not there
    await expect(card.historyItems).toHaveCount(3);
    await expect(card.historyItems).toContainText([czechDatePattern(future), czechDatePattern(middle), czechDatePattern(past)]);
    await expect(card.historyItems).toContainText([service.name, service.name, service.name]);
    await expect(card.historyItems).toContainText([clientTexts.status.pending, clientTexts.status.cancelled, clientTexts.status.confirmed]);
    await expect(card.detailLinksOf(card.historyItems)).toHaveCount(3);

    // Act 2: the link of the middle booking (the cancelled one)
    await card.detailLinksOf(card.historyItems.filter({ hasText: clientTexts.status.cancelled })).click();

    // Assert 2: the detail of the cancelled booking
    await expect(page).toHaveURL(new RegExp(`/sprava/rezervace/${cancelled.id}$`));
    await expect(new OwnerBookingDetailPage(page).status).toHaveText(clientTexts.status.cancelled);
  },
);
