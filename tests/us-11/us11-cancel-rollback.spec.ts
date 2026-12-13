// US-11 AK4: when the cancelling or the audit entry of one booking fails, none of the bookings of the list is cancelled. Test cases:
// docs/test-cases/US-11-hromadne-zruseni.md (TC-11-09, TC-11-10). The failure is made in the database on the last booking of the list (P3, the latest
// start), so the bookings processed before it show whether their changes were taken back. Before it is used, every failure is proved without the
// application (support/us11-cancel-data.ts): otherwise the test is BLOKOVÁNO.
import { cancelTexts, cancelledByOwnerV2, cancelledEntry, confirmedV1, pendingV1 } from '../../data/us11-cancel';
import { blockDay, pragueTerm } from '../../support/us11-cancel-days';
import { expect, test } from '../../support/us11-cancel-fixtures';

// TC-11-09
// US-11/AK4: Když při hromadném zrušení selže zrušení nebo zápis auditu u jedné rezervace, pak se nezruší žádná z nich. (zdroj: M-12/AK2)
test(
  'when the audit entry of one booking cannot be written none of the bookings is cancelled',
  { tag: ['@US-11', '@US-11/AK4', '@M-12/AK2', '@TC-11-09'] },
  async ({ cancel }) => {
    // Arrange: P1, C1 and P3 on day X; the audit entry "booking.cancelled" of P3 (the last one to be processed) fails
    const x = blockDay(9, 0);
    const service = await cancel.start(x, x);
    const p1 = await cancel.data.add({ service, term: pragueTerm(x, '09:00', '10:00'), status: 'pending' });
    const c1 = await cancel.data.add({ service, term: pragueTerm(x, '11:00', '12:00'), status: 'confirmed' });
    const p3 = await cancel.data.add({ service, term: pragueTerm(x, '14:00', '15:00'), status: 'pending' });
    const all = [p1.id, c1.id, p3.id];
    await cancel.data.armAuditFailure('booking.cancelled', p3.id);

    // Step 1: the owner shows the day and confirms: the general error, no list, no "Zrušit vše"
    const owner = await cancel.openPage();
    const shown = await owner.show(x);
    await cancel.data.requireOnlyOwn(shown.state.affected, x, x);
    expect(shown.verdict).toBe('HTTP 200 confirm');
    expect(shown.state.affected).toEqual([p1.id, c1.id, p3.id]);
    const failed = await owner.cancelAll();
    expect(failed.verdict).toBe('HTTP 200 error UNEXPECTED');
    await expect(owner.errorMessage).toHaveText(cancelTexts.unexpected);
    await expect(owner.cancelAllButton).toHaveCount(0);

    // Assert: nothing was cancelled, not even P1 and C1 that are processed first, and no audit entry of a cancelling was written
    expect(await cancel.data.states(all)).toMatchObject([pendingV1, confirmedV1, pendingV1]);
    expect(await cancel.data.cancelledAuditCount(all)).toBe(0);

    // Step 2 and 3: the failure is removed and the owner does it again: all three are cancelled, each with one entry
    await cancel.data.disarmAuditFailure();
    const again = await owner.show(x);
    expect(again.verdict).toBe('HTTP 200 confirm');
    expect(again.state.affected).toEqual([p1.id, c1.id, p3.id]);
    const done = await owner.cancelAll();
    expect(done.verdict).toBe('HTTP 200 saved');
    expect(done.state.done).toEqual([p1.id, c1.id, p3.id]);
    expect(await cancel.data.states(all)).toMatchObject([cancelledByOwnerV2, cancelledByOwnerV2, cancelledByOwnerV2]);
    expect(await cancel.data.audit(p1.id)).toEqual([cancelledEntry('pending')]);
    expect(await cancel.data.audit(c1.id)).toEqual([cancelledEntry('confirmed')]);
    expect(await cancel.data.audit(p3.id)).toEqual([cancelledEntry('pending')]);
  },
);

// TC-11-10, round 1 (the change of the row ends with an error)
// US-11/AK4: Když při hromadném zrušení selže zrušení nebo zápis auditu u jedné rezervace, pak se nezruší žádná z nich. (zdroj: M-12/AK2)
test(
  'when the change of one booking ends with an error none of the bookings is cancelled',
  { tag: ['@US-11', '@US-11/AK4', '@M-12/AK2', '@TC-11-10'] },
  async ({ cancel }) => {
    // Arrange: P1, C1 and P3 on day X; the database refuses every change of the row of P3 (a trigger of this one id)
    const x = blockDay(10, 0);
    const service = await cancel.start(x, x);
    const p1 = await cancel.data.add({ service, term: pragueTerm(x, '09:00', '10:00'), status: 'pending' });
    const c1 = await cancel.data.add({ service, term: pragueTerm(x, '11:00', '12:00'), status: 'confirmed' });
    const p3 = await cancel.data.add({ service, term: pragueTerm(x, '14:00', '15:00'), status: 'pending' });
    const all = [p1.id, c1.id, p3.id];
    await cancel.data.armRowUpdateError(p3.id);

    // Step 1: show and confirm: the general error
    const owner = await cancel.openPage();
    const shown = await owner.show(x);
    await cancel.data.requireOnlyOwn(shown.state.affected, x, x);
    expect(shown.verdict).toBe('HTTP 200 confirm');
    expect(shown.state.affected).toEqual([p1.id, c1.id, p3.id]);
    const failed = await owner.cancelAll();
    expect(failed.verdict).toBe('HTTP 200 error UNEXPECTED');
    await expect(owner.errorMessage).toHaveText(cancelTexts.unexpected);

    // Assert: nothing was cancelled and no audit entry was written
    expect(await cancel.data.states(all)).toMatchObject([pendingV1, confirmedV1, pendingV1]);
    expect(await cancel.data.cancelledAuditCount(all)).toBe(0);

    // Step 2 and 3: the obstacle is removed and the owner does it again: all three are cancelled
    await cancel.data.disarmRowTriggers();
    const again = await owner.show(x);
    expect(again.verdict).toBe('HTTP 200 confirm');
    const done = await owner.cancelAll();
    expect(done.verdict).toBe('HTTP 200 saved');
    expect(done.state.done).toEqual([p1.id, c1.id, p3.id]);
    expect(await cancel.data.states(all)).toMatchObject([cancelledByOwnerV2, cancelledByOwnerV2, cancelledByOwnerV2]);
    expect(await cancel.data.audit(p1.id)).toEqual([cancelledEntry('pending')]);
    expect(await cancel.data.audit(c1.id)).toEqual([cancelledEntry('confirmed')]);
    expect(await cancel.data.audit(p3.id)).toEqual([cancelledEntry('pending')]);
  },
);

// TC-11-10, round 2 (the change of the row quietly changes nothing)
// US-11/AK4: Když při hromadném zrušení selže zrušení nebo zápis auditu u jedné rezervace, pak se nezruší žádná z nich. (zdroj: M-12/AK2)
test(
  'when the change of one booking quietly changes no row none of the bookings is cancelled',
  { tag: ['@US-11', '@US-11/AK4', '@M-12/AK2', '@TC-11-10'] },
  async ({ cancel }) => {
    // Arrange: the same data in the days of the second round; a change of the row of P3 reports zero changed rows and no error
    const x = blockDay(10, 0, 2);
    const service = await cancel.start(x, x);
    const p1 = await cancel.data.add({ service, term: pragueTerm(x, '09:00', '10:00'), status: 'pending' });
    const c1 = await cancel.data.add({ service, term: pragueTerm(x, '11:00', '12:00'), status: 'confirmed' });
    const p3 = await cancel.data.add({ service, term: pragueTerm(x, '14:00', '15:00'), status: 'pending' });
    const all = [p1.id, c1.id, p3.id];
    await cancel.data.armRowUpdateSilent(p3.id);

    // Step 1: show and confirm: the general error, although the database reported no error
    const owner = await cancel.openPage();
    const shown = await owner.show(x);
    await cancel.data.requireOnlyOwn(shown.state.affected, x, x);
    expect(shown.verdict).toBe('HTTP 200 confirm');
    expect(shown.state.affected).toEqual([p1.id, c1.id, p3.id]);
    const failed = await owner.cancelAll();
    expect(failed.verdict).toBe('HTTP 200 error UNEXPECTED');
    await expect(owner.errorMessage).toHaveText(cancelTexts.unexpected);

    // Assert: nothing was cancelled and no audit entry was written
    expect(await cancel.data.states(all)).toMatchObject([pendingV1, confirmedV1, pendingV1]);
    expect(await cancel.data.cancelledAuditCount(all)).toBe(0);

    // Step 2 and 3: the obstacle is removed and the owner does it again: all three are cancelled
    await cancel.data.disarmRowTriggers();
    const again = await owner.show(x);
    expect(again.verdict).toBe('HTTP 200 confirm');
    const done = await owner.cancelAll();
    expect(done.verdict).toBe('HTTP 200 saved');
    expect(done.state.done).toEqual([p1.id, c1.id, p3.id]);
    expect(await cancel.data.states(all)).toMatchObject([cancelledByOwnerV2, cancelledByOwnerV2, cancelledByOwnerV2]);
    expect(await cancel.data.audit(p1.id)).toEqual([cancelledEntry('pending')]);
    expect(await cancel.data.audit(c1.id)).toEqual([cancelledEntry('confirmed')]);
    expect(await cancel.data.audit(p3.id)).toEqual([cancelledEntry('pending')]);
  },
);
