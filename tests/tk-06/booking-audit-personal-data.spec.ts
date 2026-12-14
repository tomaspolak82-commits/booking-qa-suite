// TK-06 AK10 and AK12: the owner's actions on a booking (confirm, edit, cancel, delete, assign to a client of the card file) write
// their audit records without any personal value of the client, also not as text inside another value.
// Test cases: docs/test-cases/TK-06-zapis-a-obsah-auditu.md (TC-06-65, TC-06-66).
import { TEST_SERVICE } from '../../data/booking-data';
import { Tk06BookingActions } from '../../pages/tk06-booking-actions';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { signInOwner } from '../../support/overview-session';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { personalValuesIn, phoneForms } from '../../support/tk06-audit';
import { orderedAuditEntries } from '../../support/tk06-audit-order';
import { expect, test } from '../../support/tk06-fixtures';

const PERSONAL_FIELDS = ['customerName', 'customerPhone', 'customerAddress', 'note'];

// TC-06-65
// TK-06/AK10: Když se provedou akce s rezervací (vytvoření, potvrzení, úprava jména, telefonu, adresy a poznámky, zrušení a smazání), pak žádný auditní záznam `booking.*` neobsahuje jméno, telefon, adresu ani poznámku klienta, ani jako text uvnitř hodnoty. (zdroj: M-11/AK2)
test(
  'confirming, editing, cancelling and deleting a booking write four records without any personal value',
  { tag: ['@TK-06', '@TK-06/AK10', '@M-11/AK2', '@TC-06-65', '@core'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testBookings, cards, auditTrail }) => {
    // Arrange: a pending booking R at the client home written by the test, with old values; and new values the owner will write
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const day = firstOpenDayFromDayAfterTomorrow();
    await requireEmptyDays(db, [day.iso]);
    const old = { name: uniqueName('QA Stare Jmeno'), phone: uniquePhone(), address: uniqueName('QA Stare Adresa'), note: uniqueName('QA Stare Poznamka') };
    const fresh = { name: uniqueName('QA Nove Jmeno'), phone: uniquePhone(), address: uniqueName('QA Nove Adresa'), note: uniqueName('QA Nove Poznamka') };
    testBookings.track(fresh.name);
    // The confirmation makes a card of the card file from the old name and phone; it is removed after the test
    cards.trackPhone(old.phone);
    const bookingId = await testBookings.insertOccupying({
      service,
      isoDay: day.iso,
      from: '10:00',
      to: '11:00',
      status: 'pending',
      location: 'client_home',
      address: old.address,
      customerName: old.name,
      customerPhone: old.phone,
      note: old.note,
    });
    await signInOwner(page, ownerPassword, testOwner);
    const owner = new Tk06BookingActions(page);
    const mark = await auditTrail.mark();

    // Precondition: the old values are stored in R
    expect(await testBookings.findByCustomerName(old.name)).toHaveLength(1);
    expect((await testBookings.findByCustomerName(old.name))[0]).toMatchObject({ customerPhone: old.phone, customerAddress: old.address, note: old.note });

    // Step 1: "Potvrdit" (the choice of the client is "Nový klient" by itself, there is no card of the same name or phone)
    await owner.open(bookingId);
    expect(await (await owner.confirm(old.name)).state()).toEqual({ status: 'saved' });
    expect((await testBookings.stateOf(bookingId)).status).toBe('confirmed');

    // Step 2: the owner writes the new name, phone, address and note and clicks "Uložit změny"
    await owner.open(bookingId);
    expect(await (await owner.edit(fresh)).state()).toEqual({ status: 'saved' });
    const edited = await testBookings.findByCustomerName(fresh.name);
    expect(edited).toHaveLength(1);
    expect(edited[0]).toMatchObject({ customerPhone: fresh.phone, customerAddress: fresh.address, note: fresh.note });

    // Step 3: cancelled with "Ruším já"
    await owner.open(bookingId);
    expect(await (await owner.cancelByOwner()).state()).toEqual({ status: 'saved' });
    expect((await testBookings.stateOf(bookingId)).status).toBe('cancelled');

    // Step 4: "Smazat rezervaci" deletes nothing and asks; "Smazat natrvalo" deletes and goes to the overview
    await owner.open(bookingId);
    expect(await (await owner.askToDelete()).state()).toEqual({ status: 'confirm' });
    const deleted = await owner.deleteForGood();
    expect(deleted.redirectTarget()).toBe('/sprava');
    expect(await testBookings.findByCustomerName(fresh.name)).toHaveLength(0);

    // Assert: four records of R in this order, all of the owner
    const entries = orderedAuditEntries(await auditTrail.afterFor(mark, bookingId));
    expect(entries.map((entry) => entry.action)).toEqual(['booking.confirmed', 'booking.updated', 'booking.cancelled', 'booking.deleted']);
    expect(entries.map((entry) => entry.actor)).toEqual(['owner', 'owner', 'owner', 'owner']);

    // Assert: the edit only names the fields that changed (all four), without values
    expect(entries[1].after?.changedPersonal?.split(',').sort()).toEqual([...PERSONAL_FIELDS].sort());

    // Assert: no record holds any of the eight values (phones with and without spaces), searched in the whole record as text
    const values = [old.name, ...phoneForms(old.phone), old.address, old.note, fresh.name, ...phoneForms(fresh.phone), fresh.address, fresh.note];
    for (const entry of entries) expect(personalValuesIn(entry.text, values), entry.action).toEqual([]);
  },
);

// TC-06-66
// TK-06/AK12: Když majitelka přiřadí rezervaci ke klientovi (i při potvrzení, i změnou klienta v detailu), pak žádný auditní záznam `booking.*` neobsahuje jméno, telefon, adresu ani poznámku klienta, ani jako text uvnitř hodnoty. (zdroj: M-11/AK2)
test(
  'assigning bookings to a client of the card file writes no personal value of the booking or of the client',
  { tag: ['@TK-06', '@TK-06/AK12', '@M-11/AK2', '@TC-06-66'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testBookings, cards, auditTrail }) => {
    // Arrange: a card K, a pending booking P and a confirmed booking C without a client, each with its own unique values
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const day = firstOpenDayFromDayAfterTomorrow();
    await requireEmptyDays(db, [day.iso]);
    const card = { name: uniqueName('QA Karta Jmeno'), phone: uniquePhone() };
    const pending = { name: uniqueName('QA P Jmeno'), phone: uniquePhone(), address: uniqueName('QA P Adresa'), note: uniqueName('QA P Poznamka') };
    const confirmed = { name: uniqueName('QA C Jmeno'), phone: uniquePhone(), address: uniqueName('QA C Adresa'), note: uniqueName('QA C Poznamka') };
    const cardId = await cards.create(card.name, card.phone);
    // Step 3 makes a new card from the data of C; it is removed after the test
    cards.trackPhone(confirmed.phone);
    const pendingId = await testBookings.insertOccupying({
      service,
      isoDay: day.iso,
      from: '10:00',
      to: '11:00',
      status: 'pending',
      location: 'client_home',
      address: pending.address,
      customerName: pending.name,
      customerPhone: pending.phone,
      note: pending.note,
    });
    const confirmedId = await testBookings.insertOccupying({
      service,
      isoDay: day.iso,
      from: '13:00',
      to: '14:00',
      status: 'confirmed',
      location: 'client_home',
      address: confirmed.address,
      customerName: confirmed.name,
      customerPhone: confirmed.phone,
      note: confirmed.note,
    });
    await signInOwner(page, ownerPassword, testOwner);
    const owner = new Tk06BookingActions(page);
    const mark = await auditTrail.mark();

    // Precondition: the values are stored (in P, in C and in the card K)
    expect((await testBookings.findByCustomerName(pending.name))[0]).toMatchObject({ customerPhone: pending.phone, customerAddress: pending.address, note: pending.note });
    expect((await testBookings.findByCustomerName(confirmed.name))[0]).toMatchObject({ customerPhone: confirmed.phone, customerAddress: confirmed.address, note: confirmed.note });
    expect(await cards.stored(cardId)).toEqual(card);

    // Step 1: P, the client K and "Potvrdit"
    await owner.open(pendingId);
    await owner.chooseClient(pending.name, cardId);
    expect(await (await owner.confirm(pending.name)).state()).toEqual({ status: 'saved' });

    // Step 2: C, the client K and "Uložit klienta"
    await owner.open(confirmedId);
    await owner.chooseClient(confirmed.name, cardId);
    expect(await (await owner.saveClient()).state()).toEqual({ status: 'saved' });

    // Step 3: C, the client "Nový klient" and "Uložit klienta"
    await owner.open(confirmedId);
    await owner.chooseClient(confirmed.name, 'new');
    expect(await (await owner.saveClient()).state()).toEqual({ status: 'saved' });
    const newCardId = await cards.idByPhone(confirmed.phone);

    // Assert: P has the record of the confirmation naming the card K
    const ofPending = await auditTrail.afterFor(mark, pendingId);
    expect(ofPending).toHaveLength(1);
    expect(ofPending[0]).toMatchObject({ action: 'booking.confirmed', actor: 'owner' });
    expect(ofPending[0].after).toMatchObject({ clientId: cardId });

    // Assert: C has two records of the assignment, the first without an earlier client, the second with K as the earlier client
    const ofConfirmed = orderedAuditEntries(await auditTrail.afterFor(mark, confirmedId));
    expect(ofConfirmed.map((entry) => entry.action)).toEqual(['booking.client_assigned', 'booking.client_assigned']);
    expect(ofConfirmed.map((entry) => entry.actor)).toEqual(['owner', 'owner']);
    expect(ofConfirmed[0].before).toBeNull();
    expect(ofConfirmed[0].after).toEqual({ clientId: cardId });
    expect(ofConfirmed[1].before).toEqual({ clientId: cardId });
    expect(ofConfirmed[1].after).toEqual({ clientId: newCardId });

    // Assert: none of the three records holds any of the ten values (phones with and without spaces) anywhere in the whole record
    const values = [
      pending.name,
      ...phoneForms(pending.phone),
      pending.address,
      pending.note,
      confirmed.name,
      ...phoneForms(confirmed.phone),
      confirmed.address,
      confirmed.note,
      card.name,
      ...phoneForms(card.phone),
    ];
    for (const entry of [...ofPending, ...ofConfirmed]) expect(personalValuesIn(entry.text, values), `${entry.action} ${entry.entityId}`).toEqual([]);
  },
);
