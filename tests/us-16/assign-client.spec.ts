// US-16 AK10: the detail of a confirmed booking: the client can be assigned and changed with "Uložit klienta", the same client again changes
// nothing, "Nový klient" creates a card from the booking, and every change is written to the audit.
// Test cases: docs/test-cases/US-16-prirazeni-rezervace-ke-klientovi.md (TC-16-15, TC-16-16).
import { us16Texts } from '../../data/us16';
import { Us16Audit, Us16Detail } from '../../pages/us16-owner-pages';
import { signInOwner } from '../../support/overview-session';
import { cardLabel } from '../../support/us16-data';
import { expect, test } from '../../support/us16-fixtures';
import { createService, farDay } from '../../support/us16-start';

// TC-16-15
// US-16/AK10: Když majitelka otevře detail potvrzené rezervace, pak jde klienta přiřadit nebo změnit a změna se zapíše do auditu. (zdroj: M-6/AK6)
test(
  'a client can be assigned and changed in the detail of a confirmed booking, the same client again changes nothing, the changes are in the audit',
  { tag: ['@US-16', '@US-16/AK10', '@M-6/AK6', '@TC-16-15', '@core'] },
  async ({ page, ownerPassword, testOwner, testServices, assignData }) => {
    // Arrange: a confirmed booking R without a client; clients E and F without a match
    const service = await createService(testServices);
    const booking = await assignData.addBooking({ service, isoDay: farDay(15), from: '10:00', to: '11:00', status: 'confirmed' });
    const clientE = await assignData.createCard();
    const clientF = await assignData.createCard();
    await signInOwner(page, ownerPassword, testOwner);
    const detail = new Us16Detail(page);

    // Step 1: the detail says that nobody is assigned
    await detail.open(booking.id);
    await expect(detail.client).toHaveText(us16Texts.none);
    expect(await assignData.booking(booking.id)).toMatchObject({ clientId: null, version: 1 });

    // Step 2: E chosen, "Uložit klienta": "Uloženo.", the booking belongs to E, the version went up
    await detail.choice(booking.name).choose(cardLabel(clientE));
    expect((await detail.assign()).status).toBe(200);
    await expect(detail.assignSaved).toHaveText(us16Texts.saved);
    await expect(detail.client).toHaveText(cardLabel(clientE));
    expect(await assignData.booking(booking.id)).toMatchObject({ clientId: clientE.id, version: 2 });

    // Step 3: F chosen, "Uložit klienta": the booking belongs to F
    await detail.choice(booking.name).choose(cardLabel(clientF));
    expect((await detail.assign()).status).toBe(200);
    await expect(detail.client).toHaveText(cardLabel(clientF));
    expect(await assignData.booking(booking.id)).toMatchObject({ clientId: clientF.id, version: 3 });

    // Step 4: "Uložit klienta" again without a change: "Uloženo.", but the client, the version and the audit stay
    expect((await detail.assign()).status).toBe(200);
    await expect(detail.assignSaved).toHaveText(us16Texts.saved);
    expect(await assignData.booking(booking.id)).toMatchObject({ clientId: clientF.id, version: 3 });
    const records = await assignData.auditActions(booking.id, 'booking.client_assigned');
    expect(records).toHaveLength(2);
    expect(records[0]).toMatchObject({ actor: 'owner', before: null, after: { clientId: clientE.id } });
    expect(records[1]).toMatchObject({ actor: 'owner', before: { clientId: clientE.id }, after: { clientId: clientF.id } });
    expect(await assignData.card(clientE.id)).toEqual(clientE);
    expect(await assignData.card(clientF.id)).toEqual(clientF);

    // Step 5: the history of the booking in the audit shows both changes (the newest on top)
    await detail.auditLink.click();
    const audit = new Us16Audit(page);
    await expect(audit.rowsOf(us16Texts.auditAssigned)).toHaveCount(2);
    await expect(audit.newestRowOf(us16Texts.auditAssigned)).toContainText(`${clientE.name} → ${clientF.name}`);
    await expect(audit.oldestRowOf(us16Texts.auditAssigned)).toContainText(clientE.name);
    await expect(audit.oldestRowOf(us16Texts.auditAssigned)).not.toContainText(clientF.name);
  },
);

// TC-16-16
// US-16/AK10: Když majitelka otevře detail potvrzené rezervace, pak jde klienta přiřadit nebo změnit a změna se zapíše do auditu. (zdroj: M-6/AK6)
test(
  '"Nový klient" in the detail of a confirmed booking creates a card from the booking and the change is in the audit',
  { tag: ['@US-16', '@US-16/AK10', '@M-6/AK6', '@TC-16-16'] },
  async ({ page, ownerPassword, testOwner, testServices, assignData }) => {
    // Arrange: a confirmed booking R at the client's home with an address, without a client and without a match
    const service = await createService(testServices);
    const booking = await assignData.addBooking({
      service,
      isoDay: farDay(16),
      from: '10:00',
      to: '11:00',
      status: 'confirmed',
      location: 'client_home',
      address: 'Dlouhá 12, Praha',
    });
    assignData.trackCardPhone(booking.phone);
    await signInOwner(page, ownerPassword, testOwner);
    const detail = new Us16Detail(page);

    // Steps 1 and 2: the detail, "Nový klient" is chosen
    await detail.open(booking.id);
    expect(await detail.choice(booking.name).chosenLabel()).toBe(`${us16Texts.newClient}: ${booking.name}`);

    // Step 3: "Uložit klienta" without touching the choice
    expect((await detail.assign()).status).toBe(200);

    // Assert: a new card with the name, phone and address of the booking; the booking belongs to it; the change is in the audit
    const cards = await assignData.cardsByPhone(booking.phone);
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({ name: booking.name, phone: booking.phone, address: booking.address });
    await expect(detail.client).toHaveText(cardLabel(cards[0]));
    expect(await assignData.booking(booking.id)).toMatchObject({ clientId: cards[0].id, version: 2 });
    const records = await assignData.auditActions(booking.id, 'booking.client_assigned');
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({ actor: 'owner', before: null, after: { clientId: cards[0].id } });
    expect(await assignData.auditActions(cards[0].id, 'client.created')).toHaveLength(1);
  },
);
