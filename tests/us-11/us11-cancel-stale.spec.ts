// US-11 AK5: when the list changed between showing and confirming, nothing is cancelled and the application shows the new list. Test cases:
// docs/test-cases/US-11-hromadne-zruseni.md (TC-11-11, 12, 16, 17). The change between the two steps is written straight into the table (a new
// booking, a swapped booking) or made by the owner in a second tab of the detail of a booking. Every test writes the bookings of its own block
// of days far ahead and removes them afterwards (also the card the confirmation of TC-11-12 creates).
import { cancelTexts, cancelledByOwnerV2, cancelledEntry, confirmedV1, pendingV1 } from '../../data/us11-cancel';
import { lineOf, requireAddress } from '../../support/us11-cancel-data';
import { blockDay, pragueTerm } from '../../support/us11-cancel-days';
import { expect, test } from '../../support/us11-cancel-fixtures';
import { uniqueName } from '../../support/services';

// TC-11-11
// US-11/AK5: Když se seznam rezervací mezi zobrazením a potvrzením změnil (např. přibyla nová rezervace), pak se nezruší nic a aplikace ukáže nový seznam. (zdroj: M-12/AK2)
test(
  'a booking that appeared between showing and confirming cancels nothing and the page shows the new list',
  { tag: ['@US-11', '@US-11/AK5', '@M-12/AK2', '@TC-11-11'] },
  async ({ cancel }) => {
    // Arrange: P1 pending and C1 confirmed on day X; P2 is written only after the list was shown
    const x = blockDay(11, 0);
    const service = await cancel.start(x, x);
    const p1 = await cancel.data.add({ service, term: pragueTerm(x, '09:00', '10:00'), status: 'pending' });
    const c1 = await cancel.data.add({ service, term: pragueTerm(x, '11:00', '12:00'), status: 'confirmed' });
    const owner = await cancel.openPage();

    // Step 1: the list with P1 and C1
    const shown = await owner.show(x);
    await cancel.data.requireOnlyOwn(shown.state.affected, x, x);
    expect(shown.verdict).toBe('HTTP 200 confirm');
    expect(shown.state.affected).toEqual([p1.id, c1.id]);

    // Step 2 and 3: a new booking P2 appears, the owner confirms the old list: nothing is cancelled, the new list has all three
    const p2 = await cancel.data.add({ service, term: pragueTerm(x, '14:00', '15:00'), status: 'pending' });
    const all = [p1.id, c1.id, p2.id];
    const stale = await owner.cancelAll();
    expect(stale.verdict).toBe('HTTP 200 confirm');
    expect(stale.state.code).toBeUndefined();
    expect(stale.state.fingerprint).not.toBe(shown.state.fingerprint);
    expect(stale.fingerprint.bookings).toEqual([[p1.id, 1], [c1.id, 1], [p2.id, 1]]);
    expect(stale.state.affected).toEqual(all);
    await expect(owner.count(3)).toBeVisible();
    await expect(owner.lines).toHaveText([lineOf(p1), lineOf(c1), lineOf(p2)]);
    expect(await cancel.data.states(all)).toMatchObject([pendingV1, confirmedV1, pendingV1]);
    expect(await cancel.data.auditOfAll(all)).toEqual([]);

    // Step 4: the new confirmation cancels all three
    const done = await owner.cancelAll();
    expect(done.verdict).toBe('HTTP 200 saved');
    expect(done.state.done).toEqual(all);
    expect(await cancel.data.states(all)).toMatchObject([cancelledByOwnerV2, cancelledByOwnerV2, cancelledByOwnerV2]);
    expect(await cancel.data.audit(p1.id)).toEqual([cancelledEntry('pending')]);
    expect(await cancel.data.audit(c1.id)).toEqual([cancelledEntry('confirmed')]);
    expect(await cancel.data.audit(p2.id)).toEqual([cancelledEntry('pending')]);
  },
);

// TC-11-12, round 1 (the second tab confirms P: the same list, one booking in another version)
// US-11/AK5: Když se seznam rezervací mezi zobrazením a potvrzením změnil (např. přibyla nová rezervace), pak se nezruší nic a aplikace ukáže nový seznam. (zdroj: M-12/AK2; i změna jen verze, M-12/AK4)
test(
  'a booking confirmed in a second tab makes the confirmation of the old list cancel nothing',
  { tag: ['@US-11', '@US-11/AK5', '@M-12/AK2', '@TC-11-12'] },
  async ({ cancel }) => {
    // Arrange: P pending and C confirmed (at the client's home) on day X
    const x = blockDay(12, 0, 1);
    const service = await cancel.start(x, x);
    const p = await cancel.data.add({ service, term: pragueTerm(x, '09:00', '10:00'), status: 'pending' });
    const c = await cancel.data.add({ service, term: pragueTerm(x, '11:00', '12:00'), status: 'confirmed', location: 'client_home' });
    const both = [p.id, c.id];
    const owner = await cancel.openPage();
    const second = await cancel.openSecondTab();

    // Step 1: tab A shows the list
    const shown = await owner.show(x);
    await cancel.data.requireOnlyOwn(shown.state.affected, x, x);
    expect(shown.verdict).toBe('HTTP 200 confirm');
    expect(shown.state.affected).toEqual(both);

    // Step 2: tab B confirms P (the card of the card file that it creates is removed afterwards); the list is the same, P is in version 2
    cancel.data.trackCard(p);
    await second.detail.open(p.id);
    const changed = await second.detail.confirm(p.name);
    expect(changed.status).toBe(200);
    expect(await changed.state()).toEqual({ status: 'saved' });
    await expect(second.detail.status).toHaveText(/potvrzená/);
    expect(await cancel.data.states(both)).toMatchObject([{ status: 'confirmed', cancelledBy: null, version: 2 }, confirmedV1]);

    // Step 3: tab A confirms the old list: nothing is cancelled, the new list has P in version 2 and C in version 1
    const stale = await owner.cancelAll();
    expect(stale.verdict).toBe('HTTP 200 confirm');
    expect(stale.state.fingerprint).not.toBe(shown.state.fingerprint);
    expect(stale.fingerprint.bookings).toEqual([[p.id, 2], [c.id, 1]]);
    expect(stale.state.affected).toEqual(both);
    await expect(owner.count(2)).toBeVisible();
    await expect(owner.lines).toHaveText([lineOf(p), lineOf(c)]);
    expect(await cancel.data.states(both)).toMatchObject([{ status: 'confirmed', version: 2 }, confirmedV1]);
    expect(await cancel.data.cancelledAuditCount(both)).toBe(0);

    // Step 4: the new confirmation cancels both, each with one entry
    const done = await owner.cancelAll();
    expect(done.verdict).toBe('HTTP 200 saved');
    expect(done.state.done).toEqual(both);
    expect(await cancel.data.states(both)).toMatchObject([{ status: 'cancelled', cancelledBy: 'owner', version: 3 }, cancelledByOwnerV2]);
    expect(await cancel.data.cancelledAudit(p.id)).toEqual([cancelledEntry('confirmed')]);
    expect(await cancel.data.cancelledAudit(c.id)).toEqual([cancelledEntry('confirmed')]);
  },
);

// TC-11-12, round 2 (the second tab changes only the note of C: the same list, one booking in another version)
// US-11/AK5: Když se seznam rezervací mezi zobrazením a potvrzením změnil (např. přibyla nová rezervace), pak se nezruší nic a aplikace ukáže nový seznam. (zdroj: M-12/AK2; i změna jen verze, M-12/AK4)
test(
  'a note changed in a second tab makes the confirmation of the old list cancel nothing',
  { tag: ['@US-11', '@US-11/AK5', '@M-12/AK2', '@TC-11-12'] },
  async ({ cancel }) => {
    // Arrange: P pending and C confirmed (at the client's home) on day X of the second round
    const x = blockDay(12, 0, 2);
    const service = await cancel.start(x, x);
    const p = await cancel.data.add({ service, term: pragueTerm(x, '09:00', '10:00'), status: 'pending' });
    const c = await cancel.data.add({ service, term: pragueTerm(x, '11:00', '12:00'), status: 'confirmed', location: 'client_home' });
    const both = [p.id, c.id];
    const owner = await cancel.openPage();
    const second = await cancel.openSecondTab();

    // Step 1: tab A shows the list
    const shown = await owner.show(x);
    await cancel.data.requireOnlyOwn(shown.state.affected, x, x);
    expect(shown.verdict).toBe('HTTP 200 confirm');
    expect(shown.state.affected).toEqual(both);

    // Step 2: tab B changes the note of C; the same bookings are in the list, C is in version 2
    const note = uniqueName('QA Nova poznamka');
    await second.detail.open(c.id);
    const changed = await second.detail.edit({ name: c.name, phone: c.phone, address: requireAddress(c), note });
    expect(changed.status).toBe(200);
    expect(await changed.state()).toEqual({ status: 'saved' });
    await expect(second.detail.noteValue).toHaveText(note);
    expect(await cancel.data.states(both)).toMatchObject([pendingV1, { status: 'confirmed', cancelledBy: null, version: 2, note }]);

    // Step 3: tab A confirms the old list: nothing is cancelled, the new list has P in version 1 and C in version 2
    const stale = await owner.cancelAll();
    expect(stale.verdict).toBe('HTTP 200 confirm');
    expect(stale.state.fingerprint).not.toBe(shown.state.fingerprint);
    expect(stale.fingerprint.bookings).toEqual([[p.id, 1], [c.id, 2]]);
    expect(stale.state.affected).toEqual(both);
    await expect(owner.count(2)).toBeVisible();
    await expect(owner.lines).toHaveText([lineOf(p), lineOf(c)]);
    expect(await cancel.data.states(both)).toMatchObject([pendingV1, { status: 'confirmed', version: 2 }]);
    expect(await cancel.data.cancelledAuditCount(both)).toBe(0);

    // Step 4: the new confirmation cancels both, each with one entry
    const done = await owner.cancelAll();
    expect(done.verdict).toBe('HTTP 200 saved');
    expect(done.state.done).toEqual(both);
    expect(await cancel.data.states(both)).toMatchObject([cancelledByOwnerV2, { status: 'cancelled', cancelledBy: 'owner', version: 3 }]);
    expect(await cancel.data.cancelledAudit(p.id)).toEqual([cancelledEntry('pending')]);
    expect(await cancel.data.cancelledAudit(c.id)).toEqual([cancelledEntry('confirmed')]);
  },
);

// TC-11-12, round 3 (the second tab cancels C: the new list is shorter)
// US-11/AK5: Když se seznam rezervací mezi zobrazením a potvrzením změnil (např. přibyla nová rezervace), pak se nezruší nic a aplikace ukáže nový seznam. (zdroj: M-12/AK2; i změna jen verze, M-12/AK4)
test(
  'a booking cancelled in a second tab makes the confirmation of the old list cancel nothing and the new list is shorter',
  { tag: ['@US-11', '@US-11/AK5', '@M-12/AK2', '@TC-11-12'] },
  async ({ cancel }) => {
    // Arrange: P pending and C confirmed (at the client's home) on day X of the third round
    const x = blockDay(12, 0, 3);
    const service = await cancel.start(x, x);
    const p = await cancel.data.add({ service, term: pragueTerm(x, '09:00', '10:00'), status: 'pending' });
    const c = await cancel.data.add({ service, term: pragueTerm(x, '11:00', '12:00'), status: 'confirmed', location: 'client_home' });
    const both = [p.id, c.id];
    const owner = await cancel.openPage();
    const second = await cancel.openSecondTab();

    // Step 1: tab A shows the list
    const shown = await owner.show(x);
    await cancel.data.requireOnlyOwn(shown.state.affected, x, x);
    expect(shown.verdict).toBe('HTTP 200 confirm');
    expect(shown.state.affected).toEqual(both);

    // Step 2: tab B cancels C with the reason "Ruším já": C leaves the list and has one entry "booking.cancelled" of its own
    await second.detail.open(c.id);
    const changed = await second.detail.cancelByOwner();
    expect(changed.status).toBe(200);
    expect(await changed.state()).toEqual({ status: 'saved' });
    await expect(second.detail.status).toHaveText(/zrušená/);
    expect(await cancel.data.states(both)).toMatchObject([pendingV1, cancelledByOwnerV2]);
    expect(await cancel.data.cancelledAudit(c.id)).toEqual([cancelledEntry('confirmed')]);

    // Step 3: tab A confirms the old list: nothing is cancelled, the new list has only P
    const stale = await owner.cancelAll();
    expect(stale.verdict).toBe('HTTP 200 confirm');
    expect(stale.state.fingerprint).not.toBe(shown.state.fingerprint);
    expect(stale.fingerprint.bookings).toEqual([[p.id, 1]]);
    expect(stale.state.affected).toEqual([p.id]);
    await expect(owner.count(1)).toBeVisible();
    await expect(owner.lines).toHaveText([lineOf(p)]);
    expect(await cancel.data.states(both)).toMatchObject([pendingV1, cancelledByOwnerV2]);
    expect(await cancel.data.cancelledAuditCount(both)).toBe(1);

    // Step 4: the new confirmation cancels P; C keeps its one entry from tab B
    const done = await owner.cancelAll();
    expect(done.verdict).toBe('HTTP 200 saved');
    expect(done.state.done).toEqual([p.id]);
    expect(await cancel.data.states(both)).toMatchObject([cancelledByOwnerV2, cancelledByOwnerV2]);
    expect(await cancel.data.cancelledAudit(p.id)).toEqual([cancelledEntry('pending')]);
    expect(await cancel.data.cancelledAudit(c.id)).toEqual([cancelledEntry('confirmed')]);
  },
);

// TC-11-16
// US-11/AK5: Když se seznam rezervací mezi zobrazením a potvrzením změnil (např. přibyla nová rezervace), pak se nezruší nic a aplikace ukáže nový seznam. (zdroj: M-12/AK2; prázdný nový seznam je z kódu: api.ts:788)
test(
  'when the only booking of the list disappears before the confirmation nothing is cancelled and the page says there is none',
  { tag: ['@US-11', '@US-11/AK5', '@M-12/AK2', '@TC-11-16'] },
  async ({ cancel }) => {
    // Arrange: the only pending booking P on day X
    const x = blockDay(16, 0);
    const service = await cancel.start(x, x);
    const p = await cancel.data.add({ service, term: pragueTerm(x, '09:00', '10:00'), status: 'pending' });
    const owner = await cancel.openPage();
    const second = await cancel.openSecondTab();

    // Step 1: tab A shows the list with P
    const shown = await owner.show(x);
    await cancel.data.requireOnlyOwn(shown.state.affected, x, x);
    expect(shown.verdict).toBe('HTTP 200 confirm');
    expect(shown.state.affected).toEqual([p.id]);

    // Step 2: tab B cancels P with the reason "Ruším já"
    await second.detail.open(p.id);
    const changed = await second.detail.cancelByOwner();
    expect(changed.status).toBe(200);
    expect(await changed.state()).toEqual({ status: 'saved' });
    await expect(second.detail.status).toHaveText(/zrušená/);

    // Step 3: tab A confirms the old list: the new list is empty, so the page says there is no booking and no list is shown
    const stale = await owner.cancelAll();
    expect(stale.verdict).toBe('HTTP 200 saved');
    expect(stale.state.done).toEqual([]);
    await expect(owner.nothing).toHaveText(cancelTexts.nothing);
    await expect(owner.list).toHaveCount(0);

    // Assert: P is cancelled by the owner in version 2 with the one entry of tab B; the confirmation of tab A wrote nothing
    expect(await cancel.data.states([p.id])).toMatchObject([cancelledByOwnerV2]);
    expect(await cancel.data.cancelledAudit(p.id)).toEqual([cancelledEntry('pending')]);
  },
);

// TC-11-17
// US-11/AK5: Když se seznam rezervací mezi zobrazením a potvrzením změnil (např. přibyla nová rezervace), pak se nezruší nic a aplikace ukáže nový seznam. (zdroj: M-12/AK2)
test(
  'a booking swapped for another one in the same term and version cancels nothing and the page shows the new list',
  { tag: ['@US-11', '@US-11/AK5', '@M-12/AK2', '@TC-11-17'] },
  async ({ cancel }) => {
    // Arrange: P1 and C1, both pending in version 1, on day X; C1 is swapped for C2 (same term, other name and phone, version 1) after the list was shown
    const x = blockDay(17, 0);
    const service = await cancel.start(x, x);
    const p1 = await cancel.data.add({ service, term: pragueTerm(x, '09:00', '10:00'), status: 'pending' });
    const c1 = await cancel.data.add({ service, term: pragueTerm(x, '11:00', '12:00'), status: 'pending' });
    const owner = await cancel.openPage();

    // Step 1: the list with P1 and C1
    const shown = await owner.show(x);
    await cancel.data.requireOnlyOwn(shown.state.affected, x, x);
    expect(shown.verdict).toBe('HTTP 200 confirm');
    expect(shown.state.affected).toEqual([p1.id, c1.id]);

    // Step 2 and 3: C1 is deleted and C2 written in its term; the owner confirms the old list: nothing is cancelled, the new list is P1 and C2
    await cancel.data.removeRow(c1.id);
    const c2 = await cancel.data.add({ service, term: pragueTerm(x, '11:00', '12:00'), status: 'pending' });
    const both = [p1.id, c2.id];
    const stale = await owner.cancelAll();
    expect(stale.verdict).toBe('HTTP 200 confirm');
    expect(stale.state.fingerprint).not.toBe(shown.state.fingerprint);
    expect(stale.fingerprint.bookings).toEqual([[p1.id, 1], [c2.id, 1]]);
    expect(stale.state.affected).toEqual(both);
    await expect(owner.count(2)).toBeVisible();
    await expect(owner.lines).toHaveText([lineOf(p1), lineOf(c2)]);
    await expect(owner.lineOf(c1.name)).toHaveCount(0);
    expect(await cancel.data.states(both)).toMatchObject([pendingV1, pendingV1]);
    expect(await cancel.data.auditOfAll(both)).toEqual([]);

    // Step 4: the new confirmation cancels P1 and C2
    const done = await owner.cancelAll();
    expect(done.verdict).toBe('HTTP 200 saved');
    expect(done.state.done).toEqual(both);
    expect(await cancel.data.states(both)).toMatchObject([cancelledByOwnerV2, cancelledByOwnerV2]);
    expect(await cancel.data.audit(p1.id)).toEqual([cancelledEntry('pending')]);
    expect(await cancel.data.audit(c2.id)).toEqual([cancelledEntry('pending')]);
  },
);
