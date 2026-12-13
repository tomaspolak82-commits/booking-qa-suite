// TK-06 AK1, AK3, AK8 and AK10: a booking made by the client writes exactly one audit record of its creation, in the same
// transaction, with the place and without personal data; a send that is refused writes none.
// Test cases: docs/test-cases/TK-06-zapis-a-obsah-auditu.md (TC-06-61, TC-06-62, TC-06-63).
import { CLIENT_HOME_PLACE, TEST_SERVICE } from '../../data/booking-data';
import { CLIENT_SLOT_TAKEN_TEXT } from '../../data/tk06';
import { BookingPage } from '../../pages/booking-page';
import { newClient } from '../../support/clients';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { personalValuesIn, phoneForms } from '../../support/tk06-audit';
import { expect, test } from '../../support/tk06-fixtures';

// TC-06-61
// TK-06/AK1: Když klient odešle platnou rezervaci, pak v databázi přibude právě jedna rezervace a právě jeden auditní záznam o jejím vytvoření (kdo = klient, kdy, co), oba uložené v téže transakci. (zdroj: L-1/AK1)
test(
  'a booking sent by the client adds exactly one audit record of its creation, saved in the same transaction',
  { tag: ['@TK-06', '@TK-06/AK1', '@L-1/AK1', '@TC-06-61'] },
  async ({ page, db, testServices, testBookings, auditTrail }) => {
    // Arrange: own service and client, the first open day from the day after tomorrow, the state of the audit and the clock of the database
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const client = newClient(testBookings);
    const day = firstOpenDayFromDayAfterTomorrow();
    await requireEmptyDays(db, [day.iso]);
    const mark = await auditTrail.mark();
    const started = await auditTrail.databaseNow();

    // Act: the client sends the booking at the studio
    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer('U nás', service.name, day.iso);
    await booking.chooseFirstTime();
    await booking.fillClient(client.name, client.phone);
    await booking.submitAndWaitForReply();
    await expect(booking.confirmationHeading).toBeVisible();
    const finished = await auditTrail.databaseNow();

    // Assert: one new booking waiting for the confirmation, at the studio
    const stored = await testBookings.findByCustomerName(client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ status: 'pending', location: 'studio', serviceName: service.name });

    // Assert: exactly one new audit record of anything, about this booking, of the client, with what happened (shape from the code: api.ts:203-210)
    const entries = await auditTrail.after(mark);
    expect(entries).toHaveLength(1);
    const [entry] = entries;
    const { startsAtMs } = await testBookings.instantsOf(stored[0].id);
    expect(entry).toMatchObject({ action: 'booking.created', actor: 'client', entityId: stored[0].id, before: null });
    expect(entry.after).toEqual({ status: 'pending', serviceId: service.id, startsAt: new Date(startsAtMs).toISOString(), location: 'studio' });

    // Assert: the time of the record lies between the two times of the database clock and equals the time the booking was saved (one transaction)
    expect(await auditTrail.timesOfCreation(entry.id, started, finished)).toEqual({ notBeforeStart: true, notAfterEnd: true, sameAsBooking: true });
  },
);

// TC-06-62
// TK-06/AK8: Když klient vytvoří rezervaci „U klienta“, pak auditní záznam o vytvoření obsahuje i místo. (zdroj: L-1/AK5)
// TK-06/AK10: Když se provedou akce s rezervací (vytvoření, potvrzení, úprava, zrušení a smazání), pak žádný auditní záznam `booking.*` neobsahuje jméno, telefon, adresu ani poznámku klienta, ani jako text uvnitř hodnoty. (zdroj: M-11/AK2)
test(
  'a booking at the client home writes the place to the audit and no personal data of the client',
  { tag: ['@TK-06', '@TK-06/AK8', '@L-1/AK5', '@TK-06/AK10', '@M-11/AK2', '@TC-06-62'] },
  async ({ page, db, testServices, testBookings, auditTrail }) => {
    // Arrange: a client with a unique name, phone, address and note
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const name = uniqueName('QA Osobni Jmeno');
    const phone = uniquePhone();
    const address = uniqueName('QA Osobni Adresa');
    const note = uniqueName('QA Osobni Poznamka');
    testBookings.track(name);
    const day = firstOpenDayFromDayAfterTomorrow();
    await requireEmptyDays(db, [day.iso]);
    const mark = await auditTrail.mark();

    // Act: the client sends the booking at the place "U vás doma"
    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer(CLIENT_HOME_PLACE, service.name, day.iso);
    await booking.chooseFirstTime();
    await booking.fillClient(name, phone);
    await booking.fillAddress(address);
    await booking.fillNote(note);
    await booking.submitAndWaitForReply();
    await expect(booking.confirmationHeading).toBeVisible();

    // Precondition: all four values are stored in the booking, so their absence from the audit proves something
    const stored = await testBookings.findByCustomerName(name);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ location: 'client_home', customerPhone: phone, customerAddress: address, note });

    // Assert: one record of the creation with the place, and none of the four values anywhere in the whole record
    const entries = await auditTrail.after(mark);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ action: 'booking.created', entityId: stored[0].id });
    expect(entries[0].after).toMatchObject({ location: 'client_home' });
    expect(personalValuesIn(entries[0].text, [name, ...phoneForms(phone), address, note])).toEqual([]);
  },
);

// TC-06-63
// TK-06/AK3: Když se změna neuloží (např. odeslání rezervace na obsazený čas), pak nevznikne žádný auditní záznam. (zdroj: L-1/AK3)
test(
  'a send for a time somebody took meanwhile saves nothing and writes nothing to the audit',
  { tag: ['@TK-06', '@TK-06/AK3', '@L-1/AK3', '@TC-06-63'] },
  async ({ page, db, testServices, testBookings, auditTrail }) => {
    // Arrange: own service, the client and the day
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const client = newClient(testBookings);
    const day = firstOpenDayFromDayAfterTomorrow();
    await requireEmptyDays(db, [day.iso]);

    // Steps 1 and 2: the client chooses the first offered time
    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer('U nás', service.name, day.iso);
    const time = await booking.chooseFirstTime();

    // Step 3: somebody else takes the time (written straight into the table, it writes no audit record); then the state of the audit
    const foreign = newClient(testBookings);
    await testBookings.insertForeign({ service, isoDay: day.iso, time, customerName: foreign.name, customerPhone: foreign.phone, address: 'Cizí ulice 1, Praha' });
    const mark = await auditTrail.mark();

    // Step 4: the client fills the name and phone and sends
    await booking.fillClient(client.name, client.phone);
    await booking.submitAndWaitForReply();

    // Assert: the message of the client, no booking of the client, the foreign booking is there
    await expect(booking.errorAlert).toContainText(CLIENT_SLOT_TAKEN_TEXT);
    await expect(booking.confirmation).toBeHidden();
    expect(await testBookings.findByCustomerName(client.name)).toHaveLength(0);
    expect(await testBookings.findByCustomerName(foreign.name)).toHaveLength(1);

    // Assert: not one new audit record of any kind
    expect(await auditTrail.after(mark)).toEqual([]);
  },
);
