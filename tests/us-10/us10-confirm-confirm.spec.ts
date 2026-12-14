// US-10 AK1: the owner confirms a pending booking, from the detail and from the overview; the confirmation is written to the audit log.
// Test cases: docs/test-cases/US-10-potvrzeni-a-zruseni.md (TC-10-01, TC-10-02).
import { us10Texts } from '../../data/us10-confirm';
import { Us10ConfirmDetail } from '../../pages/us10-confirm-detail';
import { Us10ConfirmOverview } from '../../pages/us10-confirm-overview';
import { expect, test } from '../../support/us10-confirm-fixtures';
import { startUs10 } from '../../support/us10-confirm-start';

// TC-10-01
// US-10/AK1: Když majitelka potvrdí čekající rezervaci, pak se stav změní na potvrzená a potvrzení se zapíše do auditního logu. (zdroj: M-3/AK1)
test(
  'confirming a pending booking from its detail changes the state and writes one audit record',
  { tag: ['@US-10', '@US-10/AK1', '@M-3/AK1', '@TC-10-01', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData }) => {
    // Arrange: a pending booking R at the studio, 10:00 to 11:00, with a name and phone of its own
    const { service, day } = await startUs10({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const booking = await confirmData.addBooking({ service, isoDay: day, from: '10:00', to: '11:00', status: 'pending' });

    // Step 1: the state before the confirmation
    const before = await confirmData.snapshot(booking.id);
    expect(before.row.status).toBe('pending');
    expect(before.audit).toEqual([]);

    // Step 2: the detail shows "čeká na potvrzení" and the button "Potvrdit"
    const detail = new Us10ConfirmDetail(page);
    await detail.open(booking.id);
    await expect(detail.status).toHaveText(us10Texts.status.pending);
    await expect(detail.confirmButton(booking.name)).toBeVisible();

    // Steps 3 and 4: the click is answered without an error and the detail shows "potvrzená" and no button "Potvrdit"
    const answer = await detail.confirm(booking.name);
    expect(answer.status).toBe(200);
    expect(await answer.state()).toEqual({ status: 'saved' });
    await expect(detail.status).toHaveText(us10Texts.status.confirmed);
    await expect(detail.confirmButton(booking.name)).toHaveCount(0);

    // Step 5: the overview of the day shows R as confirmed and not in the bar "Čeká na potvrzení"
    const overview = new Us10ConfirmOverview(page);
    await overview.openDay(day);
    await expect(overview.dayStatus(day, booking.name)).toHaveText(us10Texts.status.confirmed);
    await expect(overview.pendingRow(booking.name)).toHaveCount(0);

    // Assert: the database. Confirmed, name, phone and time unchanged, one record of the confirmation by the owner and no other one
    const after = await confirmData.snapshot(booking.id);
    expect(after.row).toMatchObject({
      status: 'confirmed',
      cancelledBy: null,
      version: 2,
      customerName: booking.name,
      customerPhone: booking.phone,
      startsAtTime: '10:00',
      endsAtTime: '11:00',
    });
    expect(after.audit).toHaveLength(1);
    expect(after.audit[0]).toMatchObject({ action: 'booking.confirmed', actor: 'owner', before: { status: 'pending' }, after: { status: 'confirmed' } });
    // The only other key of the record may be the client of the card file (US-16 owns it)
    expect(Object.keys(after.audit[0].after ?? {}).filter((key) => key !== 'clientId' && key !== 'status')).toEqual([]);
  },
);

// TC-10-02
// US-10/AK1: Když majitelka potvrdí čekající rezervaci, pak se stav změní na potvrzená a potvrzení se zapíše do auditního logu. (zdroj: M-3/AK1)
// Tady cesta z přehledu: tlačítko u řádku dne, které posílá potvrzení bez čísla verze.
test(
  'confirming a pending booking from the overview changes the state and writes one audit record',
  { tag: ['@US-10', '@US-10/AK1', '@M-3/AK1', '@TC-10-02'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData }) => {
    // Arrange: a pending booking R at the studio, 10:00 to 11:00
    const { service, day } = await startUs10({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const booking = await confirmData.addBooking({ service, isoDay: day, from: '10:00', to: '11:00', status: 'pending' });

    // Step 1: R is in the bar and in the row of the day, with the state "čeká na potvrzení"
    const overview = new Us10ConfirmOverview(page);
    await overview.openDay(day);
    await expect(overview.pendingRow(booking.name)).toBeVisible();
    await expect(overview.dayStatus(day, booking.name)).toHaveText(us10Texts.status.pending);

    // Steps 2 and 3: the click in the row of the day is answered and the row shows "potvrzená"
    const answer = await overview.confirmInDayRow(booking.name);
    expect(answer.status).toBe(200);
    await expect(overview.dayStatus(day, booking.name)).toHaveText(us10Texts.status.confirmed);

    // Assert: gone from the bar, no button "Potvrdit" in the row any more
    await expect(overview.pendingRow(booking.name)).toHaveCount(0);
    await expect(overview.confirmInDay(booking.name)).toHaveCount(0);

    // Assert: the database. Confirmed, one record of the confirmation by the owner
    const after = await confirmData.snapshot(booking.id);
    expect(after.row).toMatchObject({ status: 'confirmed', cancelledBy: null, version: 2 });
    expect(after.audit).toHaveLength(1);
    expect(after.audit[0]).toMatchObject({ action: 'booking.confirmed', actor: 'owner', before: { status: 'pending' }, after: { status: 'confirmed' } });
  },
);
