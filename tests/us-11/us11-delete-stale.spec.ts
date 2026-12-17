// US-11 AK13, AK14 and AK15: a confirmation of the deletion that does not belong to the list now (another range of days, a list that changed meanwhile,
// one booking that changed, one booking exchanged for another, or a confirmation issued for the mass cancelling) deletes nothing and the application
// shows the new list. Test cases: docs/test-cases/US-11-hromadne-smazani.md (TC-11-37 to TC-11-40 and TC-11-47 to TC-11-49).
import { Tk06BookingActions } from '../../pages/tk06-booking-actions';
import { requiredIds } from '../../support/us11-delete-answer';
import { deleted, fingerprintOf, idsOf, labelsOf, type Own, span, unchanged } from '../../support/us11-delete-data';
import { expect, test } from '../../support/us11-delete-fixtures';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { addDays, copyOf, firstDayOf, startDelete } from '../../support/us11-delete-start';

// TC-11-37
// US-11/AK13: Když potvrzení smazání přijde k jinému rozmezí dní, než pro které se zobrazil seznam, nebo se seznam rezervací mezi zobrazením a potvrzením změnil, pak se nesmaže nic a aplikace ukáže nový seznam. (zdroj: M-12/AK4)
test(
  'a confirmation sent for another range of days deletes nothing and the application shows the new list',
  { tag: ['@US-11', '@US-11/AK13', '@M-12/AK4', '@TC-11-37'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: Z1 on X and Z2 on X+1; the list for X to X+1 is shown and the request of "Smazat natrvalo" is captured and not sent
    const x = firstDayOf(37);
    const next = addDays(x, 1);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });
    const z1 = await deleteData.add({ label: 'Z1', service, status: 'cancelled', ...span(x, '09:00', '10:00') });
    const z2 = await deleteData.add({ label: 'Z2', service, status: 'cancelled', ...span(next, '10:00', '11:00') });
    const all = [z1, z2];
    await deletePage.fill(x, next);
    const shown = await deletePage.show();
    expect(shown.status).toBe('confirm');
    expect(shown.fingerprint).toBe(fingerprintOf(x, next, all));
    await expect(deletePage.deleteButton).toBeVisible();
    const original = await copyOf({ extraHTTPHeaders }, await deletePage.captureConfirm());
    const api = page.context().request;

    // Act and assert: the same confirmation sent for a wider, shifted, shortened range and for one day: nothing is deleted, the new list is asked for
    const other = [
      { step: 'the last day moved to X+2', copy: original.withFields({ to: addDays(x, 2) }), first: x, last: addDays(x, 2), expected: [z1, z2] },
      { step: 'the first day moved to X-1', copy: original.withFields({ from: addDays(x, -1) }), first: addDays(x, -1), last: next, expected: [z1, z2] },
      { step: 'the last day moved to X', copy: original.withFields({ to: x }), first: x, last: x, expected: [z1] },
      { step: 'the range moved to X+1 to X+2', copy: original.withFields({ from: next, to: addDays(x, 2) }), first: next, last: addDays(x, 2), expected: [z2] },
      { step: 'the last day left out', copy: original.withFields({ to: '' }), first: x, last: x, expected: [z1] },
    ];
    for (const { step, copy, first, last, expected } of other) {
      const answer = await copy.send(api);
      expect(answer.httpStatus, step).toBe(200);
      expect(answer.status, step).toBe('confirm');
      expect(answer.code, step).toBeUndefined();
      expect(answer.fingerprint, step).toBe(fingerprintOf(first, last, expected));
      expect(answer.fingerprint, step).not.toBe(shown.fingerprint);
      expect(await deleteData.listed(answer.affected, first, last), step).toEqual(idsOf(expected));
      expect(await deleteData.states(all), step).toEqual(unchanged(all));
    }

    // Act: the original confirmation for the original range
    const done = await original.send(api);

    // Assert: it deletes both, each with one record
    expect(done.httpStatus).toBe(200);
    expect(done.status).toBe('saved');
    expect(await deleteData.listed(done.done, x, next)).toEqual(idsOf(all));
    expect(await deleteData.states(all)).toEqual(deleted(all));
  },
);

// TC-11-38
// US-11/AK13: Když potvrzení smazání přijde k jinému rozmezí dní, než pro které se zobrazil seznam, nebo se seznam rezervací mezi zobrazením a potvrzením změnil, pak se nesmaže nic a aplikace ukáže nový seznam. (zdroj: M-12/AK4)
test(
  'a list that changed between showing and confirming deletes nothing and the application shows the new list',
  { tag: ['@US-11', '@US-11/AK13', '@M-12/AK4', '@TC-11-38'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: nothing yet; the owner is in two tabs (A is the page of the test, B is another tab of the same login)
    const x = firstDayOf(38);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });
    const tabBPage = await page.context().newPage();
    const tabB = new Tk06BookingActions(tabBPage);

    // Three rounds, each with a day of its own: a new cancelled booking, a cancelled one deleted in the tab B, a pending one cancelled in the tab B
    for (const round of [1, 2, 3] as const) {
      const day = addDays(x, 4 * (round - 1));
      const z1 = await deleteData.add({ label: 'Z1', service, status: 'cancelled', ...span(day, '09:00', '10:00') });
      const z2 = await deleteData.add({ label: 'Z2', service, status: 'cancelled', ...span(day, '10:00', '11:00') });
      const own: Own[] = [z1, z2];
      let listedAfter: Own[] = [];
      let versions: Record<string, number> = {};
      // Round 3 has a pending P from the start: it is only in the warning about the bookings that are not cancelled
      const p = round === 3 ? await deleteData.add({ label: 'P', service, status: 'pending', ...span(day, '13:00', '14:00') }) : undefined;
      if (p) own.push(p);

      // Act 1: the tab A shows the list for the day
      await deletePage.fill(day);
      const shown = await deletePage.show();
      expect(shown.status, `round ${round}`).toBe('confirm');
      expect(await deleteData.listed(shown.affected, day, day), `round ${round}`).toEqual(idsOf([z1, z2]));
      await expect(deletePage.deleteButton).toBeVisible();
      if (p) {
        expect(requiredIds(shown.kept, 'kept'), 'round 3: P is in the warning').toEqual(idsOf([p]));
        await expect(deletePage.keptList(1)).toBeVisible();
      }

      // Act 2: the list changes
      if (round === 1) {
        const z3 = await deleteData.add({ label: 'Z3', service, status: 'cancelled', ...span(day, '11:00', '12:00') });
        own.push(z3);
        listedAfter = [z1, z2, z3];
      } else if (round === 2) {
        await tabB.open(z2.id);
        expect(await (await tabB.askToDelete()).state(), 'round 2: the first click of the tab B').toEqual({ status: 'confirm' });
        const gone = await tabB.deleteForGood();
        expect(gone.redirectTarget(), 'round 2: the tab B goes to the overview').toBe('/sprava');
        expect(gone.status, 'round 2: the answer of the tab B is not an error').toBeLessThan(400);
        await expect(tabBPage).toHaveURL(/\/sprava$/);
        listedAfter = [z1];
      } else {
        if (!p) throw new Error('round 3 has no pending booking P');
        await tabB.open(p.id);
        const cancelled = await tabB.cancelByOwner();
        expect(cancelled.status, 'round 3: the cancelling in the tab B').toBe(200);
        expect(await cancelled.state(), 'round 3: the cancelling in the tab B').toEqual({ status: 'saved' });
        listedAfter = [z1, z2, p];
        versions = { P: 2 };
      }
      const before = await deleteData.states(own);

      // Act 3: the tab A clicks "Smazat natrvalo" with the old confirmation
      const stale = await deletePage.confirmDelete();

      // Assert 3: nothing is deleted, the answer asks again with the new list (fingerprint of the new list), the page shows it
      expect(stale.httpStatus, `round ${round}`).toBe(200);
      expect(stale.status, `round ${round}`).toBe('confirm');
      expect(stale.code, `round ${round}`).toBeUndefined();
      expect(stale.fingerprint, `round ${round}`).not.toBe(shown.fingerprint);
      expect(stale.fingerprint, `round ${round}`).toBe(fingerprintOf(day, day, listedAfter, versions));
      expect(await deleteData.listed(stale.affected, day, day), `round ${round}`).toEqual(idsOf(listedAfter));
      await expect(deletePage.count(listedAfter.length)).toBeVisible();
      expect(labelsOf(await deletePage.itemTexts(deletePage.listToDelete), own), `round ${round}`).toEqual(listedAfter.map((item) => item.label));
      expect(await deleteData.states(own), `round ${round}: nothing changed in the database by the stale confirmation`).toEqual(before);
      if (round === 3) {
        // P is cancelled now, so it is in the list to delete and no longer in the warning
        expect(stale.kept, 'round 3: nothing is left in the warning').toEqual([]);
        await expect(deletePage.keptWarnings).toHaveCount(0);
      }

      // Act 4: the new "Smazat natrvalo"
      const confirmed = await deletePage.confirmDelete();

      // Assert 4: the bookings of the new list are deleted, each with exactly one record "booking.deleted"
      expect(confirmed.status, `round ${round}`).toBe('saved');
      expect(await deleteData.listed(confirmed.done, day, day), `round ${round}`).toEqual(idsOf(listedAfter));
      const states = await deleteData.states(own);
      for (const item of listedAfter) expect(states[item.label].exists, `round ${round}: ${item.label}`).toBe(false);
      expect(states.Z1.audit, `round ${round}`).toEqual(['booking.deleted']);
      if (round === 2) expect(states.Z2, 'round 2: Z2 was deleted in the tab B, once').toEqual({ exists: false, audit: ['booking.deleted'] });
      if (round === 3) expect(states.P.audit, 'round 3').toEqual(['booking.cancelled', 'booking.deleted']);

      // The round is tidied before the next one
      await deleteData.removeAll();
    }
  },
);

// TC-11-39
// US-11/AK14: Když potvrzení smazání přijde ke stejnému rozmezí a stejným rezervacím (stejná čísla), ale jedna z nich se mezi zobrazením a potvrzením změnila (např. byla upravena), pak se nesmaže nic a aplikace ukáže nový seznam. (zdroj: M-12/AK4)
test(
  'a confirmation for the same bookings of which one changed deletes nothing and the application shows the new list',
  { tag: ['@US-11', '@US-11/AK14', '@M-12/AK4', '@TC-11-39'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: nothing yet; two rounds with a day of their own: the phone and note of Z2 changed, only the version of Z2 changed
    const x = firstDayOf(39);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });

    for (const round of [1, 2] as const) {
      const day = addDays(x, 4 * (round - 1));
      const z1 = await deleteData.add({ label: 'Z1', service, status: 'cancelled', ...span(day, '09:00', '10:00') });
      const z2 = await deleteData.add({ label: 'Z2', service, status: 'cancelled', ...span(day, '11:00', '12:00') });
      const own = [z1, z2];
      const oldPhone = z2.phone;

      // Act 1: the list is shown
      await deletePage.fill(day);
      const shown = await deletePage.show();
      expect(shown.status, `round ${round}`).toBe('confirm');
      expect(shown.fingerprint, `round ${round}`).toBe(fingerprintOf(day, day, own));
      await expect(deletePage.deleteButton).toBeVisible();

      // Act 2: Z2 changes in the database (the application cannot edit a cancelled booking): the version, in round 1 also phone and note
      const changedPhone = uniquePhone();
      if (round === 1) await deleteData.editContact(z2, changedPhone, uniqueName('QA Poznamka'));
      else await deleteData.bumpVersion(z2);
      const shownZ2: Own = { ...z2, phone: round === 1 ? changedPhone : oldPhone };

      // Act 3: "Smazat natrvalo" with the old confirmation
      const stale = await deletePage.confirmDelete();

      // Assert 3: nothing is deleted; the answer asks again with the same bookings, Z2 in version 2; the page shows the current phone of Z2
      expect(stale.httpStatus, `round ${round}`).toBe(200);
      expect(stale.status, `round ${round}`).toBe('confirm');
      expect(stale.code, `round ${round}`).toBeUndefined();
      expect(stale.fingerprint, `round ${round}`).not.toBe(shown.fingerprint);
      expect(stale.fingerprint, `round ${round}`).toBe(fingerprintOf(day, day, own, { Z2: 2 }));
      expect(await deleteData.listed(stale.affected, day, day), `round ${round}`).toEqual(idsOf(own));
      await expect(deletePage.count(2)).toBeVisible();
      const items = await deletePage.itemTexts(deletePage.listToDelete);
      expect(labelsOf(items, [z1, shownZ2]), `round ${round}`).toEqual(['Z1', 'Z2']);
      if (round === 1) expect(items.join(' '), 'round 1: the old phone of Z2 is not on the page').not.toContain(oldPhone);
      expect(await deleteData.states(own), `round ${round}`).toEqual({ ...unchanged([z1]), Z2: { exists: true, status: 'cancelled', cancelledBy: 'owner', version: 2, audit: [] } });

      // Act 4: the new "Smazat natrvalo"
      const confirmed = await deletePage.confirmDelete();

      // Assert 4: both are deleted, each with one record
      expect(confirmed.status, `round ${round}`).toBe('saved');
      expect(await deleteData.listed(confirmed.done, day, day), `round ${round}`).toEqual(idsOf(own));
      expect(await deleteData.states(own), `round ${round}`).toEqual(deleted(own));

      // The round is tidied before the next one
      await deleteData.removeAll();
    }
  },
);

// TC-11-40
// US-11/AK15: Když se potvrzení vydané pro hromadné zrušení použije pro smazání, pak se nesmaže nic. (zdroj: M-12/AK4)
test(
  'a confirmation issued for the mass cancelling does not start the deletion',
  { tag: ['@US-11', '@US-11/AK15', '@M-12/AK4', '@TC-11-40'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: Z and P on X
    const x = firstDayOf(40);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });
    const z = await deleteData.add({ label: 'Z', service, status: 'cancelled', ...span(x, '09:00', '10:00') });
    const p = await deleteData.add({ label: 'P', service, status: 'pending', ...span(x, '11:00', '12:00') });
    const all = [z, p];

    // Act 1: the form of the cancelling shows the bookings of the day X (P only); its confirmation is written down and not used
    const cancelShown = await deletePage.showToCancel(x);
    expect(cancelShown.status).toBe('confirm');
    expect(requiredIds(cancelShown.affected, 'affected')).toEqual(idsOf([p]));
    const cancelConfirmation = cancelShown.fingerprint;
    expect(cancelConfirmation).toContain('"operation":"cancelRange"');

    // Act 2: the form of the deletion shows the cancelled bookings of the day X; the request of "Smazat natrvalo" is captured and not sent
    await deletePage.fill(x);
    const shown = await deletePage.show();
    expect(shown.status).toBe('confirm');
    expect(shown.fingerprint).toBe(fingerprintOf(x, x, [z]));
    await expect(deletePage.deleteButton).toBeVisible();
    const original = await copyOf({ extraHTTPHeaders }, await deletePage.captureConfirm());
    const api = page.context().request;
    const deleteConfirmation = original.fieldValue('confirm');
    expect(deleteConfirmation).toBe(shown.fingerprint);

    // Act and assert: the confirmation of the cancelling, and the confirmation of the deletion with the word of the operation exchanged
    const foreign = [
      { step: 'the confirmation from the form of the cancelling', copy: original.withFields({ confirm: cancelConfirmation ?? '' }) },
      { step: 'the confirmation of the deletion with "cancelRange"', copy: original.withFields({ confirm: (deleteConfirmation ?? '').replace('deleteRange', 'cancelRange') }) },
    ];
    for (const { step, copy } of foreign) {
      const answer = await copy.send(api);
      expect(answer.httpStatus, step).toBe(200);
      expect(answer.status, step).toBe('confirm');
      expect(answer.code, step).toBeUndefined();
      expect(answer.fingerprint, step).toBe(shown.fingerprint);
      expect(await deleteData.states(all), step).toEqual(unchanged(all));
    }

    // Act: the right confirmation
    const done = await original.send(api);

    // Assert: Z is deleted with one record; P stays pending in version 1 without a record
    expect(done.httpStatus).toBe(200);
    expect(done.status).toBe('saved');
    expect(await deleteData.listed(done.done, x, x)).toEqual(idsOf([z]));
    expect(await deleteData.states(all)).toEqual({ ...deleted([z]), ...unchanged([p]) });
  },
);

// TC-11-47
// US-11/AK13: Když potvrzení smazání přijde k jinému rozmezí dní, než pro které se zobrazil seznam, nebo se seznam rezervací mezi zobrazením a potvrzením změnil, pak se nesmaže nic a aplikace ukáže nový seznam. (zdroj: M-12/AK4)
test(
  'when the last cancelled booking of the list is gone before the confirmation nothing is deleted and the application says so',
  { tag: ['@US-11', '@US-11/AK13', '@M-12/AK4', '@TC-11-47'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: the only cancelled booking Z and the pending P on X; the owner is in two tabs
    const x = firstDayOf(47);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });
    const z = await deleteData.add({ label: 'Z', service, status: 'cancelled', ...span(x, '09:00', '10:00') });
    const p = await deleteData.add({ label: 'P', service, status: 'pending', ...span(x, '11:00', '12:00') });
    const all = [z, p];
    const tabBPage = await page.context().newPage();
    const tabB = new Tk06BookingActions(tabBPage);

    // Act 1: the tab A shows the list (Z, and P in the warning)
    await deletePage.fill(x);
    const shown = await deletePage.show();
    expect(shown.status).toBe('confirm');
    expect(await deleteData.listed(shown.affected, x, x)).toEqual(idsOf([z]));
    await expect(deletePage.deleteButton).toBeVisible();

    // Act 2: the tab B deletes Z on its detail (the first click asks, "Smazat natrvalo" deletes and goes to the overview)
    await tabB.open(z.id);
    expect(await (await tabB.askToDelete()).state()).toEqual({ status: 'confirm' });
    const gone = await tabB.deleteForGood();
    expect(gone.redirectTarget()).toBe('/sprava');
    expect(gone.status).toBeLessThan(400);
    await expect(tabBPage).toHaveURL(/\/sprava$/);
    expect(await deleteData.states(all)).toEqual({ ...deleted([z]), ...unchanged([p]) });

    // Act 3: the tab A clicks "Smazat natrvalo" with the old confirmation
    const stale = await deletePage.confirmDelete();

    // Assert: nothing more is deleted, the answer and the page say that no cancelled booking is left, the warning holds P
    expect(stale.httpStatus).toBe(200);
    expect(stale.status).toBe('saved');
    expect(stale.done).toEqual([]);
    expect(requiredIds(stale.kept, 'kept')).toEqual(idsOf([p]));
    await expect(deletePage.nothingMessage).toBeVisible();
    await expect(deletePage.keptList(1)).toBeVisible();
    expect(labelsOf(await deletePage.itemTexts(deletePage.keptList(1)), all)).toEqual(['P']);
    const states = await deleteData.states(all);
    expect(states.Z.exists).toBe(false);
    expect(await deleteData.deletedRecords(z)).toBe(1);
    expect(states).toEqual({ ...deleted([z]), ...unchanged([p]) });
  },
);

// TC-11-48
// US-11/AK13: Když potvrzení smazání přijde k jinému rozmezí dní, než pro které se zobrazil seznam, nebo se seznam rezervací mezi zobrazením a potvrzením změnil, pak se nesmaže nic a aplikace ukáže nový seznam. (zdroj: M-12/AK4)
test(
  'the days changed in the form after the list was shown: the confirmation deletes nothing and the form shows the new list',
  { tag: ['@US-11', '@US-11/AK13', '@M-12/AK4', '@TC-11-48'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: Z1 on X, Z2 on X+1, Z3 on X+2
    const x = firstDayOf(48);
    const wider = addDays(x, 2);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });
    const z1 = await deleteData.add({ label: 'Z1', service, status: 'cancelled', ...span(x, '09:00', '10:00') });
    const z2 = await deleteData.add({ label: 'Z2', service, status: 'cancelled', ...span(addDays(x, 1), '10:00', '11:00') });
    const z3 = await deleteData.add({ label: 'Z3', service, status: 'cancelled', ...span(wider, '10:00', '11:00') });
    const all = [z1, z2, z3];

    // Act 1: the range X to X+1 shows Z1 and Z2
    await deletePage.fill(x, addDays(x, 1));
    const shown = await deletePage.show();
    expect(shown.status).toBe('confirm');
    expect(await deleteData.listed(shown.affected, x, addDays(x, 1))).toEqual(idsOf([z1, z2]));
    await expect(deletePage.deleteButton).toBeVisible();

    // Act 2 and 3: the last day is changed to X+2 and "Smazat natrvalo" is clicked (the form sends the new day with the old confirmation)
    await deletePage.changeLastDay(wider);
    const stale = await deletePage.confirmDelete();

    // Assert 3: nothing is deleted, the form shows the list for the new range with three bookings and keeps the new last day
    expect(stale.httpStatus).toBe(200);
    expect(stale.status).toBe('confirm');
    expect(stale.code).toBeUndefined();
    expect(stale.fingerprint).toBe(fingerprintOf(x, wider, all));
    expect(await deleteData.listed(stale.affected, x, wider)).toEqual(idsOf(all));
    await expect(deletePage.count(3)).toBeVisible();
    expect(labelsOf(await deletePage.itemTexts(deletePage.listToDelete), all)).toEqual(['Z1', 'Z2', 'Z3']);
    await expect(deletePage.lastDay).toHaveValue(wider);
    expect(await deleteData.states(all)).toEqual(unchanged(all));

    // Act 4: the new "Smazat natrvalo"
    const confirmed = await deletePage.confirmDelete();

    // Assert 4: all three are deleted, each with one record
    expect(confirmed.status).toBe('saved');
    expect(await deleteData.listed(confirmed.done, x, wider)).toEqual(idsOf(all));
    expect(await deleteData.states(all)).toEqual(deleted(all));
  },
);

// TC-11-49
// US-11/AK13: Když potvrzení smazání přijde k jinému rozmezí dní, než pro které se zobrazil seznam, nebo se seznam rezervací mezi zobrazením a potvrzením změnil, pak se nesmaže nic a aplikace ukáže nový seznam. (zdroj: M-12/AK4)
test(
  'a cancelled booking exchanged for another one at the same term and version: the confirmation deletes nothing',
  { tag: ['@US-11', '@US-11/AK13', '@M-12/AK4', '@TC-11-49'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: Z1 and Z2 on X, both in version 1; the list is shown
    const x = firstDayOf(49);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });
    const z1 = await deleteData.add({ label: 'Z1', service, status: 'cancelled', ...span(x, '09:00', '10:00') });
    const z2 = await deleteData.add({ label: 'Z2', service, status: 'cancelled', ...span(x, '11:00', '12:00') });
    await deletePage.fill(x);
    const shown = await deletePage.show();
    expect(shown.status).toBe('confirm');
    expect(shown.fingerprint).toBe(fingerprintOf(x, x, [z1, z2]));
    await expect(deletePage.deleteButton).toBeVisible();

    // Act 2: Z2 is deleted and Z3 (another name and phone, the same term, version 1) is written in its place
    await deleteData.removeRow(z2);
    const z3 = await deleteData.add({ label: 'Z3', service, status: 'cancelled', startsAt: z2.startsAt, endsAt: z2.endsAt });
    const all = [z1, z2, z3];

    // Act 3: "Smazat natrvalo" with the old confirmation
    const stale = await deletePage.confirmDelete();

    // Assert 3: nothing is deleted; the new list holds Z1 and Z3 (the count and the versions are the same, only the id of one differs)
    expect(stale.httpStatus).toBe(200);
    expect(stale.status).toBe('confirm');
    expect(stale.code).toBeUndefined();
    expect(stale.fingerprint).not.toBe(shown.fingerprint);
    expect(stale.fingerprint).toBe(fingerprintOf(x, x, [z1, z3]));
    expect(await deleteData.listed(stale.affected, x, x)).toEqual(idsOf([z1, z3]));
    await expect(deletePage.count(2)).toBeVisible();
    const items = await deletePage.itemTexts(deletePage.listToDelete);
    expect(labelsOf(items, all)).toEqual(['Z1', 'Z3']);
    expect(items.join(' ')).not.toContain(z2.name);
    expect(items.join(' ')).not.toContain(z2.phone);
    expect(await deleteData.states(all)).toEqual({ ...unchanged([z1, z3]), Z2: { exists: false, audit: [] } });

    // Act 4: the new "Smazat natrvalo"
    const confirmed = await deletePage.confirmDelete();

    // Assert 4: Z1 and Z3 are deleted, each with one record
    expect(confirmed.status).toBe('saved');
    expect(await deleteData.listed(confirmed.done, x, x)).toEqual(idsOf([z1, z3]));
    expect(await deleteData.states([z1, z3])).toEqual(deleted([z1, z3]));
  },
);
