// US-16 AK8 and AK9: writing a booking by hand ("Zapsat rezervaci"): the client of the card file is chosen as at a confirmation; with a match
// in the card file nothing is saved until the owner chooses. Test cases: docs/test-cases/US-16-prirazeni-rezervace-ke-klientovi.md
// (TC-16-11, TC-16-12, TC-16-13, TC-16-21). Preparation as in the batch US-12: clock of the server on today 12:00, an empty day D, default rules.
import { us16Texts } from '../../data/us16';
import { Us16Detail, Us16Manual } from '../../pages/us16-owner-pages';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { cardLabel } from '../../support/us16-data';
import { expect, test } from '../../support/us16-fixtures';
import { startManual } from '../../support/us16-start';

// TC-16-11
// US-16/AK8: Když majitelka zapíše rezervaci ručně, pak jde klienta přiřadit stejně jako při potvrzení. (zdroj: M-6/AK6)
test(
  'a booking written by hand can be given to a client of the card file',
  { tag: ['@US-16', '@US-16/AK8', '@M-6/AK6', '@TC-16-11'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, assignData }) => {
    // Arrange: client E with no match for the written booking; an empty day D; the booking has its own name and phone
    const { service, day } = await startManual({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const clientE = await assignData.createCard();
    const name = uniqueName('QA Zapis');
    const phone = uniquePhone();
    assignData.trackBookingName(name);
    assignData.trackCardPhone(phone);
    assignData.trackCardName(name);
    const manual = new Us16Manual(page);

    // Steps 1 and 2: the form offers "Nový klient", E is among the choices
    await manual.open();
    expect(await manual.choice.chosenLabel()).toBe(us16Texts.newClient);
    expect(await manual.choice.labelsOfGroup(us16Texts.others)).toContain(cardLabel(clientE));

    // Steps 3 to 5: the values, E chosen, "Zapsat rezervaci"
    await manual.fill({ serviceName: service.name, place: 'u nás', isoDay: day, time: '10:00', name, phone });
    await manual.choice.choose(cardLabel(clientE));
    const clientCreatedBefore = await assignData.auditCount('client.created');
    const answer = await manual.submit();
    expect(answer.status).toBe(200);
    const bookingId = await manual.waitForSavedBooking();

    // Assert: the booking is confirmed and belongs to E, no card was made, E is unchanged, the record of the creation names E
    const stored = await assignData.bookingsByName(name);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ id: bookingId, status: 'confirmed', clientId: clientE.id });
    expect(await assignData.cardsByPhone(phone)).toEqual([]);
    expect(await assignData.cardsByName(name)).toEqual([]);
    expect(await assignData.card(clientE.id)).toEqual(clientE);
    const created = await assignData.auditActions(bookingId, 'booking.created');
    expect(created).toHaveLength(1);
    expect(created[0].after).toMatchObject({ status: 'confirmed', clientId: clientE.id });
    expect(await assignData.auditCount('client.created')).toBe(clientCreatedBefore);
    expect(await assignData.audit(clientE.id)).toEqual([]);
    await expect(new Us16Detail(page).client).toHaveText(cardLabel(clientE));
  },
);

// TC-16-12
// US-16/AK9: Když majitelka zapíše rezervaci ručně a existuje klient se stejným telefonem nebo jménem, pak se rezervace neuloží, dokud majitelka klienta nezvolí. (zdroj: M-6/AK6)
test(
  'a booking written by hand with a match in the card file is not saved until the owner chooses the client',
  { tag: ['@US-16', '@US-16/AK9', '@M-6/AK6', '@TC-16-12', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, assignData }) => {
    // Arrange: client M has the phone of the written booking and another name
    const { service, day } = await startManual({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const phone = uniquePhone();
    const clientM = await assignData.createCard({ phone });
    const name = uniqueName('QA Zapis');
    assignData.trackBookingName(name);
    assignData.trackCardName(name);
    const manual = new Us16Manual(page);
    await manual.open();
    await manual.fill({ serviceName: service.name, place: 'u nás', isoDay: day, time: '10:00', name, phone });

    // Step 3: "Zapsat rezervaci" without touching the choice: nothing is saved, the form asks
    const first = await manual.submit();
    expect(first.status).toBe(200);
    expect(await first.state()).toMatchObject({ status: 'confirm' });
    await expect(manual.offerAlert).toBeVisible();
    await expect(manual.offerAlert).toHaveText(us16Texts.suggestedHeading);
    await expect(manual.field('Jméno')).toHaveValue(name);
    await expect(manual.field('Telefon')).toHaveValue(phone);
    expect(await assignData.bookingsByName(name)).toEqual([]);
    expect(await assignData.cardsByPhone(phone)).toEqual([clientM]);

    // Step 4: M is among the matches and nobody is chosen
    expect(await manual.choice.labelsOfGroup(us16Texts.suggested)).toContain(cardLabel(clientM));
    expect(await manual.choice.chosenLabel()).toBeUndefined();

    // Step 5: M chosen, "Zapsat rezervaci": saved, it belongs to M, no new card
    await manual.choice.choose(cardLabel(clientM));
    expect((await manual.submit()).status).toBe(200);
    const bookingId = await manual.waitForSavedBooking();
    const stored = await assignData.bookingsByName(name);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ id: bookingId, status: 'confirmed', clientId: clientM.id });
    expect(await assignData.cardsByPhone(phone)).toEqual([clientM]);
    expect(await assignData.cardsByName(name)).toEqual([]);
  },
);

// TC-16-13
// US-16/AK9: Když majitelka zapíše rezervaci ručně a existuje klient se stejným telefonem nebo jménem, pak se rezervace neuloží, dokud majitelka klienta nezvolí. (zdroj: M-6/AK6)
test(
  'after the offer of a match the owner can knowingly choose "Nový klient" and the booking is saved with a new card',
  { tag: ['@US-16', '@US-16/AK9', '@M-6/AK6', '@TC-16-13'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, assignData }) => {
    // Arrange: client M has the name of the written booking and another phone
    const { service, day } = await startManual({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const name = uniqueName('QA Zapis');
    const phone = uniquePhone();
    const clientM = await assignData.createCard({ name });
    assignData.trackBookingName(name);
    assignData.trackCardPhone(phone);
    const manual = new Us16Manual(page);
    await manual.open();
    await manual.fill({ serviceName: service.name, place: 'u nás', isoDay: day, time: '10:00', name, phone });

    // Step 1: the first sending is not saved, the form offers the match and "Nový klient" is not chosen any more
    expect((await manual.submit()).status).toBe(200);
    await expect(manual.offerAlert).toBeVisible();
    expect(await manual.choice.labelsOfGroup(us16Texts.suggested)).toContain(cardLabel(clientM));
    expect(await manual.choice.chosenLabel()).toBeUndefined();
    expect(await assignData.bookingsByName(name)).toEqual([]);

    // Steps 2 and 3: "Nový klient" chosen on purpose, "Zapsat rezervaci"
    await manual.choice.choose(us16Texts.newClient);
    expect((await manual.submit()).status).toBe(200);
    const bookingId = await manual.waitForSavedBooking();

    // Assert: confirmed with a new card made from the booking; M did not get it and is unchanged
    const cards = await assignData.cardsByPhone(phone);
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({ name, phone });
    expect(cards[0].id).not.toBe(clientM.id);
    const stored = await assignData.bookingsByName(name);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ id: bookingId, status: 'confirmed', clientId: cards[0].id });
    expect(await assignData.card(clientM.id)).toEqual(clientM);
    expect(await assignData.bookingsOfCard(clientM.id)).toEqual([]);
  },
);

// TC-16-21
// US-16/AK8: Když majitelka zapíše rezervaci ručně, pak jde klienta přiřadit stejně jako při potvrzení. (zdroj: M-6/AK6)
test(
  'a booking written by hand at the client home with the default "Nový klient" creates a card with the address',
  { tag: ['@US-16', '@US-16/AK8', '@M-6/AK6', '@TC-16-21'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, assignData }) => {
    // Arrange: nobody in the card file has the name or the phone of the written booking (other clients exist)
    const { service, day } = await startManual({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    await assignData.createCard();
    const name = uniqueName('QA Zapis');
    const phone = uniquePhone();
    const address = `${uniqueName('QA Ulice')}, Praha`;
    assignData.trackBookingName(name);
    assignData.trackCardPhone(phone);
    assignData.trackCardName(name);
    const manual = new Us16Manual(page);
    await manual.open();
    await manual.fill({ serviceName: service.name, place: 'u klienta', isoDay: day, time: '10:00', name, phone, address });

    // Step 3: the choice is left as it is: "Nový klient"
    expect(await manual.choice.chosenLabel()).toBe(us16Texts.newClient);

    // Step 4: "Zapsat rezervaci"
    expect((await manual.submit()).status).toBe(200);
    const bookingId = await manual.waitForSavedBooking();

    // Assert: one new card with the name, phone and address of the booking, the booking is confirmed and belongs to it
    const cards = await assignData.cardsByPhone(phone);
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({ name, phone, address });
    const stored = await assignData.bookingsByName(name);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ id: bookingId, status: 'confirmed', clientId: cards[0].id, customerAddress: address });
    const created = await assignData.auditActions(bookingId, 'booking.created');
    expect(created).toHaveLength(1);
    expect(created[0].after).toMatchObject({ clientId: cards[0].id });
    expect(await assignData.auditActions(cards[0].id, 'client.created')).toHaveLength(1);
    await expect(new Us16Detail(page).client).toHaveText(cardLabel(cards[0]));
  },
);
