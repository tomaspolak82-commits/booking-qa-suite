// US-16 AK6 and AK7: a booking is not assigned to a client by itself (even with the same phone written in another way), and an edit of the
// card of a client does not change the name, phone and address the booking keeps.
// Test cases: docs/test-cases/US-16-prirazeni-rezervace-ke-klientovi.md (TC-16-09, TC-16-10).
import { TEST_SERVICE } from '../../data/booking-data';
import { us16Texts } from '../../data/us16';
import { BookingPage } from '../../pages/booking-page';
import { Us16Bar, Us16Card, Us16DayView, Us16Detail } from '../../pages/us16-owner-pages';
import { dayFromToday, firstOpenDayFromDayAfterTomorrow, pragueInstant } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { signInOwner } from '../../support/overview-session';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { cardLabel } from '../../support/us16-data';
import { expect, test } from '../../support/us16-client-fixtures';
import { createService, farDay } from '../../support/us16-start';

// TC-16-09
// US-16/AK6: Když existuje klient se stejným telefonem jako rezervace, pak se rezervace přesto nepřiřadí sama a bez volby majitelky zůstane bez klienta. (zdroj: M-6/AK2)
test(
  'a booking with the phone of a client written in another way is not assigned by itself and is not confirmed without a choice',
  { tag: ['@US-16', '@US-16/AK6', '@M-6/AK2', '@TC-16-09'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testSettings, serverClock, testBookings, assignData, clientProtection }) => {
    // Arrange: client C with the phone P as the card stores it; an own service
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const phone = uniquePhone();
    const clientC = await assignData.createCard({ phone });
    const customerName = uniqueName('QA Klient');
    testBookings.track(customerName);
    const day = firstOpenDayFromDayAfterTomorrow();
    void clientProtection;
    await requireEmptyDays(db, [day.iso]);
    await testSettings.useRules();
    await testSettings.requireOpeningHours(day.iso, '09:00', '17:00');
    await serverClock.set(pragueInstant(dayFromToday(0).iso, '12:00'));

    // Step 1: the client (a visitor of the web, no login of the owner yet) sends a booking with the phone written as "+420 P"
    const booking = new BookingPage(page);
    await booking.open();
    await booking.showOffer('U nás', service.name, day.iso);
    await booking.chooseFirstTime();
    await booking.fillClient(customerName, `+420 ${phone}`);
    await booking.submit();
    await expect(booking.confirmationHeading).toBeVisible();

    // Assert: the booking is pending, keeps the phone in the stored form and belongs to nobody; C has no booking
    const stored = await assignData.bookingsByName(customerName);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ status: 'pending', clientId: null, customerPhone: phone });

    // Steps 2 and 3: the owner finds the booking in the bar; C is among the matches and nothing is chosen
    await signInOwner(page, ownerPassword, testOwner);
    const bar = new Us16Bar(page);
    await bar.open();
    await expect(bar.row(customerName)).toBeVisible();
    const choice = bar.choice(customerName);
    expect(await choice.labelsOfGroup(us16Texts.suggested)).toContain(cardLabel(clientC));
    expect(await choice.chosenLabel()).toBeUndefined();

    // Step 4: "Potvrdit" without a choice: the browser stops the form, the booking stays pending and without a client
    expect(await bar.clickConfirmCountingSubmits(customerName)).toBe(0);
    expect(await assignData.booking(stored[0].id)).toMatchObject({ status: 'pending', clientId: null, version: 1 });
    expect(await assignData.card(clientC.id)).toEqual(clientC);
    expect(await assignData.bookingsOfCard(clientC.id)).toEqual([]);
  },
);

// TC-16-10
// US-16/AK7: Když majitelka upraví jméno, telefon nebo adresu na kartě klienta, pak rezervace přiřazené ke klientovi mají dál jméno, telefon a adresu, které klient zadal. (zdroj: M-6/AK2)
test(
  'changing the name, phone and address on the card leaves the booking with the values the client gave',
  { tag: ['@US-16', '@US-16/AK7', '@M-6/AK2', '@TC-16-10'] },
  async ({ page, ownerPassword, testOwner, testServices, assignData }) => {
    // Arrange: card C and a confirmed booking R at the client's home that belongs to C; the card has the same values as the booking
    const service = await createService(testServices);
    const original = { name: uniqueName('QA Klient'), phone: uniquePhone(), address: 'Dlouhá 12, Praha' };
    const clientC = await assignData.createCard(original);
    const day = farDay(10);
    const booking = await assignData.addBooking({
      service,
      isoDay: day,
      from: '10:00',
      to: '11:00',
      status: 'confirmed',
      location: 'client_home',
      ...original,
      clientId: clientC.id,
    });
    const changed = { name: uniqueName('QA Zmena'), phone: uniquePhone(), address: 'Nová 99, Brno' };
    await signInOwner(page, ownerPassword, testOwner);
    const detail = new Us16Detail(page);
    const expectBookingValues = async (): Promise<void> => {
      expect(await detail.valueOf('Jméno')).toBe(original.name);
      expect(await detail.valueOf('Telefon')).toBe(original.phone);
      expect(await detail.valueOf('Adresa')).toBe(original.address);
    };

    // Steps 1 to 4: the detail shows the values; the card is opened through its link and the three values are changed and saved
    await detail.open(booking.id);
    await expectBookingValues();
    await detail.cardLink.click();
    await expect(page).toHaveURL(new RegExp(`/sprava/klienti/${clientC.id}$`));
    const card = new Us16Card(page);
    await expect(card.contactsForm).toBeVisible();
    await card.fillContacts(changed);
    await card.saveContacts();
    await expect(card.savedMessage).toHaveText(us16Texts.saved);

    // Assert: the database: the card has the new values, the booking the old ones and still belongs to C
    expect(await assignData.card(clientC.id)).toMatchObject(changed);
    expect(await assignData.booking(booking.id)).toMatchObject({
      customerName: original.name,
      customerPhone: original.phone,
      customerAddress: original.address,
      clientId: clientC.id,
    });

    // Step 5: the detail opened again: the data of the booking are the old ones, the client is the card with its new name and phone
    await detail.open(booking.id);
    await expectBookingValues();
    await expect(detail.client).toHaveText(cardLabel(changed));

    // Step 6: the overview of the day shows the old name and phone of the booking
    const dayView = new Us16DayView(page);
    await dayView.open(day);
    await expect(dayView.row(day, original.name)).toContainText(original.phone);
    await expect(dayView.row(day, changed.name)).toHaveCount(0);
  },
);
