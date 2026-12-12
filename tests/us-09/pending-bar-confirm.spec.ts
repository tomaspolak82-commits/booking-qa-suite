// US-09 AK2 and AK3: confirming from the bar removes the booking from the bar; with no pending booking the bar shows only the
// sentence "Žádná rezervace nečeká na potvrzení.". The confirmation itself (and its rules) is US-10, the choice of the client
// at confirming is US-16; here it is only the way the bar changes.
// Test cases: docs/test-cases/US-09-prehled-rezervaci.md (TC-09-04, TC-09-05, TC-09-06).
import { overviewTexts } from '../../data/overview';
import { expect, test } from '../../support/overview-fixtures';
import { addBooking, pendingIds, statusOf } from '../../support/overview-data';
import { addDays, weekOf } from '../../support/overview-days';
import { startOverview } from '../../support/overview-session';

// Nothing pending in the whole database is a precondition of the tests of the empty bar (docs, "Cizí data").
function requireNoForeignPending(ids: string[], own: string[] = []): void {
  const foreign = ids.filter((id) => !own.includes(id));
  if (foreign.length > 0) throw new Error(`BLOKOVÁNO: cizí čekající rezervace (${foreign.join(', ')})`);
}

// TC-09-04
// US-09/AK2: Když majitelka potvrdí čekající rezervaci tlačítkem Potvrdit v liště, pak rezervace z lišty zmizí. (zdroj: M-1/AK1)
test(
  'confirming from the bar removes that booking from the bar and leaves the others',
  { tag: ['@US-09', '@US-09/AK2', '@M-1/AK1', '@TC-09-04'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testBookings, confirmedCards }) => {
    // Arrange: L on the shown day D0+9 (the later term), M on D0+1 (the earlier term, so M is before L in the bar); neither shares
    // name or phone with a card, so the client select is on "Nový klient". D0+9 lies in the free stretch VD-35 to VD+42 that
    // startOverview checked, so nothing of anybody else is there (otherwise it ended as BLOKOVÁNO).
    const { overview, service, d0 } = await startOverview({ page, db, ownerPassword, testOwner, serverClock, testServices });
    const shownDay = addDays(d0, 9);
    const l = await addBooking(testBookings, service, { isoDay: shownDay, from: '10:00', to: '11:00', status: 'pending' });
    const m = await addBooking(testBookings, service, { isoDay: addDays(d0, 1), from: '10:00', to: '11:00', status: 'pending' });
    confirmedCards.track(l.name, l.phone);
    confirmedCards.track(m.name, m.phone);
    expect(await overview.open(`/sprava?pohled=den&den=${shownDay}`)).toBe(200);
    await overview.expectDays([shownDay]);
    expect(await overview.ownNamesInBar([l.name, m.name])).toEqual([m.name, l.name]);
    await expect(overview.bookingRowIn(shownDay, l.name)).toHaveCount(1);

    // Act: "Potvrdit" of L in the bar
    const answer = await overview.confirmFromBar(l.name);

    // Assert: the answer of this click, then the page drawn again: L is gone from the bar, M stays with its button
    expect(answer.status).toBe(200);
    await expect(overview.pendingRow(l.name)).toHaveCount(0);
    await expect(overview.pendingRow(m.name)).toHaveCount(1);
    await expect(overview.confirmInBar(m.name)).toBeVisible();
    // Assert: L is still in its day, now confirmed and without the button
    await expect(overview.bookingRowIn(shownDay, l.name)).toHaveCount(1);
    await expect(overview.bookingStatus(l.name)).toHaveText(overviewTexts.status.confirmed);
    await expect(overview.confirmInDay(l.name)).toHaveCount(0);

    // Assert: the database
    expect(await statusOf(db, l.id)).toBe('confirmed');
    expect(await statusOf(db, m.id)).toBe('pending');
  },
);

// TC-09-05
// US-09/AK3: Když žádná rezervace nečeká na potvrzení, pak lišta ukáže text „Žádná rezervace nečeká na potvrzení“. (zdroj: M-1/AK1)
test(
  'with no pending booking the bar shows only the sentence that none is waiting',
  { tag: ['@US-09', '@US-09/AK3', '@M-1/AK1', '@TC-09-05'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testBookings }) => {
    // Arrange: nothing pending in the whole database, before and after the own bookings are written (N confirmed, O cancelled)
    requireNoForeignPending(await pendingIds(db));
    const { overview, service, d0 } = await startOverview({ page, db, ownerPassword, testOwner, serverClock, testServices });
    const n = await addBooking(testBookings, service, { isoDay: d0, from: '10:00', to: '11:00', status: 'confirmed' });
    const o = await addBooking(testBookings, service, { isoDay: d0, from: '11:00', to: '11:30', status: 'cancelled' });
    expect(await statusOf(db, n.id), 'the preparation wrote the wrong state of N').toBe('confirmed');
    expect(await statusOf(db, o.id), 'the preparation wrote the wrong state of O').toBe('cancelled');
    requireNoForeignPending(await pendingIds(db));

    // Act
    expect(await overview.open('/sprava')).toBe(200);
    await overview.expectDays(weekOf(d0));

    // Assert: only the sentence in the bar: no row, no button, no heading
    await expect(overview.noPendingText).toBeVisible();
    await expect(overview.pendingRows).toHaveCount(0);
    await expect(overview.anyConfirmInBar).toHaveCount(0);
    await expect(overview.pendingHeading).toHaveCount(0);
    // Assert: the confirmed and the cancelled booking are in the day, so they are not counted into the bar
    await expect(overview.bookingRowIn(d0, n.name)).toHaveCount(1);
    await expect(overview.bookingRowIn(d0, o.name)).toHaveCount(1);
  },
);

// TC-09-06
// US-09/AK3: Když žádná rezervace nečeká na potvrzení, pak lišta ukáže text „Žádná rezervace nečeká na potvrzení“. (zdroj: M-1/AK1)
// Hraniční případ: po potvrzení poslední čekající rezervace.
test(
  'after the last pending booking is confirmed the bar shows the sentence that none is waiting',
  { tag: ['@US-09', '@US-09/AK3', '@M-1/AK1', '@TC-09-06'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testBookings, confirmedCards }) => {
    // Arrange: P is the only pending booking in the database
    requireNoForeignPending(await pendingIds(db));
    const { overview, service, d0 } = await startOverview({ page, db, ownerPassword, testOwner, serverClock, testServices });
    const p = await addBooking(testBookings, service, { isoDay: addDays(d0, 1), from: '10:00', to: '11:00', status: 'pending' });
    confirmedCards.track(p.name, p.phone);
    expect(await statusOf(db, p.id), 'the preparation wrote the wrong state of P').toBe('pending');
    requireNoForeignPending(await pendingIds(db), [p.id]);
    expect(await pendingIds(db)).toEqual([p.id]);

    // Act: the bar shows P
    expect(await overview.open('/sprava')).toBe(200);
    await expect(overview.pendingRow(p.name)).toHaveCount(1);
    await expect(overview.noPendingText).toHaveCount(0);
    const answer = await overview.confirmFromBar(p.name);

    // Assert: the answer of the click, then the bar with the sentence only
    expect(answer.status).toBe(200);
    await expect(overview.noPendingText).toBeVisible();
    await expect(overview.pendingRows).toHaveCount(0);
    await expect(overview.anyConfirmInBar).toHaveCount(0);
    await expect(overview.pendingHeading).toHaveCount(0);

    // Assert: the database
    expect(await statusOf(db, p.id)).toBe('confirmed');
    expect(await pendingIds(db)).toEqual([]);
  },
);
