// US-10 AK5 and AK6: the cancellation with the reason "Na přání klienta" or "Ruším já" saves the state "zrušená", who cancelled and one audit
// record with the state before and after. Test cases: docs/test-cases/US-10-potvrzeni-a-zruseni.md (TC-10-09 to TC-10-12).
import { HOME_ADDRESS, us10Texts } from '../../data/us10-confirm';
import { Us10ConfirmDetail } from '../../pages/us10-confirm-detail';
import { Us10ConfirmOverview } from '../../pages/us10-confirm-overview';
import { expect, test } from '../../support/us10-confirm-fixtures';
import { startUs10 } from '../../support/us10-confirm-start';

// TC-10-09
// US-10/AK5: Když majitelka zruší rezervaci s volbou „Na přání klienta“, pak se uloží stav zrušená, údaj, že zrušil klient, a auditní záznam. (zdroj: M-3/AK5)
test(
  'cancelling a confirmed booking at the wish of the client saves the state, who cancelled and the audit record',
  { tag: ['@US-10', '@US-10/AK5', '@M-3/AK5', '@TC-10-09'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData }) => {
    // Arrange: a confirmed booking R at the studio, written without a card of the card file
    const { service, day } = await startUs10({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const booking = await confirmData.addBooking({ service, isoDay: day, from: '10:00', to: '11:00', status: 'confirmed' });
    const before = await confirmData.row(booking.id);

    // Steps 2 and 3: the owner chooses "Na přání klienta" and cancels; the detail shows "zrušená"
    const detail = new Us10ConfirmDetail(page);
    await detail.open(booking.id);
    const answer = await detail.cancel('client');
    expect(answer.status).toBe(200);
    expect(await answer.state()).toEqual({ status: 'saved' });
    await expect(detail.status).toHaveText(us10Texts.status.cancelled);

    // Assert: the detail says who cancelled and offers no confirmation, edit or cancellation
    await expect(detail.cancelledBy).toContainText(us10Texts.cancelledBy.client);
    await expect(detail.confirmButton(booking.name)).toHaveCount(0);
    await expect(detail.editForm).toHaveCount(0);
    await expect(detail.cancelForm).toHaveCount(0);

    // Step 4: the overview of the day shows R as "zrušená"
    const overview = new Us10ConfirmOverview(page);
    await overview.openDay(day);
    await expect(overview.dayStatus(day, booking.name)).toHaveText(us10Texts.status.cancelled);

    // Assert: the database. Cancelled by the client, version 2, name, phone and start unchanged, one record of the cancellation
    const after = await confirmData.snapshot(booking.id);
    expect(after.row).toMatchObject({
      status: 'cancelled',
      cancelledBy: 'client',
      version: 2,
      customerName: before.customerName,
      customerPhone: before.customerPhone,
      startsAtTime: before.startsAtTime,
    });
    expect(after.audit).toHaveLength(1);
    expect(after.audit[0]).toMatchObject({
      action: 'booking.cancelled',
      actor: 'owner',
      before: { status: 'confirmed' },
      after: { status: 'cancelled', cancelledBy: 'client' },
    });
  },
);

// TC-10-10
// US-10/AK5: Když majitelka zruší rezervaci s volbou „Na přání klienta“, pak se uloží stav zrušená, údaj, že zrušil klient, a auditní záznam. (zdroj: M-3/AK5)
// Druhý výchozí stav: čekající rezervace; audit zapíše i původní stav.
test(
  'cancelling a pending booking at the wish of the client records the state before in the audit',
  { tag: ['@US-10', '@US-10/AK5', '@M-3/AK5', '@TC-10-10'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData }) => {
    // Arrange: a pending booking R
    const { service, day } = await startUs10({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const booking = await confirmData.addBooking({ service, isoDay: day, from: '10:00', to: '11:00', status: 'pending' });

    // Steps 1 and 2: "Na přání klienta", cancel; the detail shows "zrušená"
    const detail = new Us10ConfirmDetail(page);
    await detail.open(booking.id);
    const answer = await detail.cancel('client');
    expect(answer.status).toBe(200);
    expect(await answer.state()).toEqual({ status: 'saved' });
    await expect(detail.status).toHaveText(us10Texts.status.cancelled);

    // Assert: the database. Cancelled by the client, version 2, one record with the state before "čekající"
    const after = await confirmData.snapshot(booking.id);
    expect(after.row).toMatchObject({ status: 'cancelled', cancelledBy: 'client', version: 2 });
    expect(after.audit).toHaveLength(1);
    expect(after.audit[0]).toMatchObject({
      action: 'booking.cancelled',
      before: { status: 'pending' },
      after: { status: 'cancelled', cancelledBy: 'client' },
    });
  },
);

// TC-10-11
// US-10/AK6: Když majitelka zruší rezervaci s volbou „Ruším já“, pak se uloží stav zrušená, údaj, že zrušila majitelka, a auditní záznam. (zdroj: M-3/AK5)
test(
  'cancelling a pending booking by the owner saves the state, who cancelled and the audit record',
  { tag: ['@US-10', '@US-10/AK6', '@M-3/AK5', '@TC-10-11'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData }) => {
    // Arrange: a pending booking R
    const { service, day } = await startUs10({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const booking = await confirmData.addBooking({ service, isoDay: day, from: '10:00', to: '11:00', status: 'pending' });

    // Steps 1 and 2: "Ruším já", cancel; the detail shows "zrušená" and "zrušila majitelka"
    const detail = new Us10ConfirmDetail(page);
    await detail.open(booking.id);
    const answer = await detail.cancel('owner');
    expect(answer.status).toBe(200);
    expect(await answer.state()).toEqual({ status: 'saved' });
    await expect(detail.status).toHaveText(us10Texts.status.cancelled);
    await expect(detail.cancelledBy).toContainText(us10Texts.cancelledBy.owner);

    // Step 3: the overview of the day shows R as "zrušená"
    const overview = new Us10ConfirmOverview(page);
    await overview.openDay(day);
    await expect(overview.dayStatus(day, booking.name)).toHaveText(us10Texts.status.cancelled);

    // Assert: the database. Cancelled by the owner, version 2, one record of the cancellation
    const after = await confirmData.snapshot(booking.id);
    expect(after.row).toMatchObject({ status: 'cancelled', cancelledBy: 'owner', version: 2 });
    expect(after.audit).toHaveLength(1);
    expect(after.audit[0]).toMatchObject({
      action: 'booking.cancelled',
      actor: 'owner',
      before: { status: 'pending' },
      after: { status: 'cancelled', cancelledBy: 'owner' },
    });
  },
);

// TC-10-12
// US-10/AK6: Když majitelka zruší rezervaci s volbou „Ruším já“, pak se uloží stav zrušená, údaj, že zrušila majitelka, a auditní záznam. (zdroj: M-3/AK5)
// Druhý výchozí stav a druhé místo: potvrzená rezervace u klienta doma; adresa a ostatní údaje zůstanou.
test(
  'cancelling a confirmed booking at the client home by the owner keeps the address and records the state before',
  { tag: ['@US-10', '@US-10/AK6', '@M-3/AK5', '@TC-10-12'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData }) => {
    // Arrange: a confirmed booking R at the client home with an address of 5 to 200 characters
    const { service, day } = await startUs10({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const booking = await confirmData.addBooking({
      service,
      isoDay: day,
      from: '10:00',
      to: '11:00',
      status: 'confirmed',
      location: 'client_home',
      address: HOME_ADDRESS,
    });

    // Steps 1 and 2: "Ruším já", cancel; the detail shows "zrušená"
    const detail = new Us10ConfirmDetail(page);
    await detail.open(booking.id);
    const answer = await detail.cancel('owner');
    expect(answer.status).toBe(200);
    expect(await answer.state()).toEqual({ status: 'saved' });
    await expect(detail.status).toHaveText(us10Texts.status.cancelled);

    // Assert: the database. Cancelled by the owner, version 2, address and name unchanged, one record with the state before "potvrzená"
    const after = await confirmData.snapshot(booking.id);
    expect(after.row).toMatchObject({
      status: 'cancelled',
      cancelledBy: 'owner',
      version: 2,
      customerAddress: HOME_ADDRESS,
      customerName: booking.name,
    });
    expect(after.audit).toHaveLength(1);
    expect(after.audit[0]).toMatchObject({
      action: 'booking.cancelled',
      before: { status: 'confirmed' },
      after: { status: 'cancelled', cancelledBy: 'owner' },
    });
  },
);
