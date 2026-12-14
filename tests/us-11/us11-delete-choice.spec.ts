// US-11 AK6: the choice of the days for the deletion of cancelled bookings shows the count and the list of the cancelled bookings that start
// in them and asks; nothing is deleted before the confirmation. Test cases: docs/test-cases/US-11-hromadne-smazani.md
// (TC-11-21 to TC-11-25 and TC-11-46). The expected values come from the test case, the data of the test are written as a precondition.
import { deleteCodes } from '../../data/us11-delete';
import { deleted, fingerprintOf, idsOf, labelsOf, span, unchanged } from '../../support/us11-delete-data';
import { expect, test } from '../../support/us11-delete-fixtures';
import { addDays, copyOf, dayInPast, firstDayOf, startDelete } from '../../support/us11-delete-start';

// TC-11-21
// US-11/AK6: Když majitelka vybere den nebo souvislé rozmezí dní (i minulé) na stránce zrušení dnů, pak aplikace ukáže počet a seznam zrušených rezervací, které v těch dnech začínají, a zeptá se. (zdroj: M-12/AK3)
test(
  'one chosen day shows the count and the list of the cancelled bookings that start in it and asks; nothing is deleted',
  { tag: ['@US-11', '@US-11/AK6', '@M-12/AK3', '@TC-11-21'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: day X with Z1, Z2 (at the client's home), Zk (cancelled by the client), P and C; Zd the day before and Zn the day after
    const x = firstDayOf(21);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });
    const z1 = await deleteData.add({ label: 'Z1', service, status: 'cancelled', ...span(x, '09:00', '10:00') });
    const z2 = await deleteData.add({ label: 'Z2', service, status: 'cancelled', cancelledBy: 'owner', location: 'client_home', ...span(x, '11:00', '12:00') });
    const zk = await deleteData.add({ label: 'Zk', service, status: 'cancelled', cancelledBy: 'client', ...span(x, '17:00', '18:00') });
    const p = await deleteData.add({ label: 'P', service, status: 'pending', ...span(x, '13:00', '14:00') });
    const c = await deleteData.add({ label: 'C', service, status: 'confirmed', ...span(x, '15:00', '16:00') });
    const zd = await deleteData.add({ label: 'Zd', service, status: 'cancelled', ...span(addDays(x, -1), '10:00', '11:00') });
    const zn = await deleteData.add({ label: 'Zn', service, status: 'cancelled', ...span(addDays(x, 1), '10:00', '11:00') });
    const all = [z1, z2, zk, p, c, zd, zn];

    // Act: the first day only, "Ukázat zrušené rezervace"
    await deletePage.fill(x);
    const answer = await deletePage.show();

    // Assert: the answer asks with the three cancelled bookings of the day (whoever cancelled them) in the fingerprint
    expect(answer.httpStatus).toBe(200);
    expect(answer.status).toBe('confirm');
    expect(answer.fingerprint).toBe(fingerprintOf(x, x, [z1, z2, zk]));
    expect(await deleteData.listed(answer.affected, x, x)).toEqual(idsOf([z1, z2, zk]));

    // Assert: the owner sees the count, names and phones in the order of the start and the offer "Smazat natrvalo"; P and C are not in the list
    await expect(deletePage.count(3)).toBeVisible();
    await expect(deletePage.listToDelete).toBeVisible();
    await expect(deletePage.deleteButton).toBeVisible();
    expect(labelsOf(await deletePage.itemTexts(deletePage.listToDelete), all)).toEqual(['Z1', 'Z2', 'Zk']);

    // Assert: nothing was deleted, nothing was written to the audit
    expect(await deleteData.states(all)).toEqual(unchanged(all));

    // Act: another page of the administration and back
    await deletePage.leaveAndReturn();

    // Assert: the form is empty and without "Smazat natrvalo"
    await expect(deletePage.firstDay).toHaveValue('');
    await expect(deletePage.lastDay).toHaveValue('');
    await expect(deletePage.listToDelete).toHaveCount(0);
    await expect(deletePage.deleteButton).toHaveCount(0);
  },
);

// TC-11-22
// US-11/AK6: Když majitelka vybere den nebo souvislé rozmezí dní (i minulé) na stránce zrušení dnů, pak aplikace ukáže počet a seznam zrušených rezervací, které v těch dnech začínají, a zeptá se. (zdroj: M-12/AK3)
test(
  'a range of days shows the cancelled bookings of all the days in the range and nothing of other days',
  { tag: ['@US-11', '@US-11/AK6', '@M-12/AK3', '@TC-11-22'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: Z1, Z2, Z3 on X to X+2; Zd the day before and Ze the day after the range
    const x = firstDayOf(22);
    const last = addDays(x, 2);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });
    const z1 = await deleteData.add({ label: 'Z1', service, status: 'cancelled', ...span(x, '09:00', '10:00') });
    const z2 = await deleteData.add({ label: 'Z2', service, status: 'cancelled', ...span(addDays(x, 1), '11:00', '12:00') });
    const z3 = await deleteData.add({ label: 'Z3', service, status: 'cancelled', ...span(last, '14:00', '15:00') });
    const zd = await deleteData.add({ label: 'Zd', service, status: 'cancelled', ...span(addDays(x, -1), '10:00', '11:00') });
    const ze = await deleteData.add({ label: 'Ze', service, status: 'cancelled', ...span(addDays(x, 3), '10:00', '11:00') });
    const all = [z1, z2, z3, zd, ze];

    // Act: the first day X, the last day X+2, "Ukázat zrušené rezervace"
    await deletePage.fill(x, last);
    const answer = await deletePage.show();

    // Assert: the answer and the page show Z1, Z2, Z3 in the order of the start, without Zd and Ze
    expect(answer.httpStatus).toBe(200);
    expect(answer.status).toBe('confirm');
    expect(answer.fingerprint).toBe(fingerprintOf(x, last, [z1, z2, z3]));
    expect(await deleteData.listed(answer.affected, x, last)).toEqual(idsOf([z1, z2, z3]));
    await expect(deletePage.count(3)).toBeVisible();
    await expect(deletePage.listToDelete).toBeVisible();
    expect(labelsOf(await deletePage.itemTexts(deletePage.listToDelete), all)).toEqual(['Z1', 'Z2', 'Z3']);

    // Assert: all five bookings exist, in version 1, without a record in the audit
    expect(await deleteData.states(all)).toEqual(unchanged(all));
  },
);

// TC-11-23
// US-11/AK6: Když majitelka vybere den nebo souvislé rozmezí dní (i minulé) na stránce zrušení dnů, pak aplikace ukáže počet a seznam zrušených rezervací, které v těch dnech začínají, a zeptá se. (zdroj: M-12/AK3)
test(
  'past days can be chosen, show the cancelled bookings and can be deleted',
  { tag: ['@US-11', '@US-11/AK6', '@M-12/AK3', '@TC-11-23'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: the range Y to Y+2 about 15 days before today, Z1, Z2, Z3 in it and Zd the day before
    const y = dayInPast(15);
    const last = addDays(y, 2);
    const { deletePage, service } = await startDelete(
      { page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders },
      { x: y, checks: [{ first: y, last }] },
    );
    const z1 = await deleteData.add({ label: 'Z1', service, status: 'cancelled', ...span(y, '09:00', '10:00') });
    const z2 = await deleteData.add({ label: 'Z2', service, status: 'cancelled', ...span(addDays(y, 1), '10:00', '11:00') });
    const z3 = await deleteData.add({ label: 'Z3', service, status: 'cancelled', ...span(last, '10:00', '11:00') });
    const zd = await deleteData.add({ label: 'Zd', service, status: 'cancelled', ...span(addDays(y, -1), '10:00', '11:00') });
    const all = [z1, z2, z3, zd];

    // Act 1: only the day Y
    await deletePage.fill(y);
    const one = await deletePage.show();

    // Assert 1: the past day is not refused: count 1, Z1, the question
    expect(one.httpStatus).toBe(200);
    expect(one.status).toBe('confirm');
    expect(await deleteData.listed(one.affected, y, y)).toEqual(idsOf([z1]));
    await expect(deletePage.count(1)).toBeVisible();
    expect(labelsOf(await deletePage.itemTexts(deletePage.listToDelete), all)).toEqual(['Z1']);

    // Act 2: the range Y to Y+2
    await deletePage.fill(y, last);
    const range = await deletePage.show();

    // Assert 2: count 3, Z1 to Z3 without Zd, "Smazat natrvalo" is available, no error; nothing changed in the database
    expect(range.status).toBe('confirm');
    expect(range.code).toBeUndefined();
    expect(range.fingerprint).toBe(fingerprintOf(y, last, [z1, z2, z3]));
    expect(await deleteData.listed(range.affected, y, last)).toEqual(idsOf([z1, z2, z3]));
    await expect(deletePage.count(3)).toBeVisible();
    await expect(deletePage.deleteButton).toBeVisible();
    await expect(deletePage.unexpectedAlert).toHaveCount(0);
    expect(labelsOf(await deletePage.itemTexts(deletePage.listToDelete), all)).toEqual(['Z1', 'Z2', 'Z3']);
    expect(await deleteData.states(all)).toEqual(unchanged(all));

    // Act 3: "Smazat natrvalo"
    const confirmed = await deletePage.confirmDelete();

    // Assert 3: Z1, Z2, Z3 are deleted, each with one record "booking.deleted"; Zd stays
    expect(confirmed.httpStatus).toBe(200);
    expect(confirmed.status).toBe('saved');
    expect(await deleteData.listed(confirmed.done, y, last)).toEqual(idsOf([z1, z2, z3]));
    await expect(deletePage.listDone).toBeVisible();
    expect(await deleteData.states(all)).toEqual({ ...deleted([z1, z2, z3]), ...unchanged([zd]) });
  },
);

// TC-11-24
// US-11/AK6: Když majitelka vybere den nebo souvislé rozmezí dní (i minulé) na stránce zrušení dnů, pak aplikace ukáže počet a seznam zrušených rezervací, které v těch dnech začínají, a zeptá se. (zdroj: M-12/AK3)
test(
  'the list holds the bookings that start in the days, not the ones that only reach into them',
  { tag: ['@US-11', '@US-11/AK6', '@M-12/AK3', '@TC-11-24'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: E starts the day before X at 23:30 and ends on X, Zin is on X, H starts on X at 23:30 and ends the day after
    const x = firstDayOf(24);
    const before = addDays(x, -1);
    const after = addDays(x, 1);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });
    const e = await deleteData.add({ label: 'E', service, status: 'cancelled', ...span(before, '23:30', '00:30', true) });
    const zin = await deleteData.add({ label: 'Zin', service, status: 'cancelled', ...span(x, '10:00', '11:00') });
    const h = await deleteData.add({ label: 'H', service, status: 'cancelled', ...span(x, '23:30', '00:30', true) });
    const all = [e, zin, h];

    // Act 1: only the day X
    await deletePage.fill(x);
    const dayX = await deletePage.show();

    // Assert 1: Zin and H (they start on X)
    expect(dayX.status).toBe('confirm');
    expect(await deleteData.listed(dayX.affected, x, x)).toEqual(idsOf([zin, h]));
    await expect(deletePage.count(2)).toBeVisible();
    expect(labelsOf(await deletePage.itemTexts(deletePage.listToDelete), all)).toEqual(['Zin', 'H']);

    // Act 2: only the day before X
    await deletePage.fill(before);
    const dayBefore = await deletePage.show();

    // Assert 2: only E
    expect(dayBefore.status).toBe('confirm');
    expect(await deleteData.listed(dayBefore.affected, before, before)).toEqual(idsOf([e]));
    await expect(deletePage.count(1)).toBeVisible();
    expect(labelsOf(await deletePage.itemTexts(deletePage.listToDelete), all)).toEqual(['E']);

    // Act 3: only the day after X
    await deletePage.fill(after);
    const dayAfter = await deletePage.show();

    // Assert 3: nothing starts there (H only reaches into it), the application says so and offers no deletion
    expect(dayAfter.status).toBe('saved');
    expect(dayAfter.done).toEqual([]);
    await expect(deletePage.nothingMessage).toBeVisible();
    await expect(deletePage.deleteButton).toHaveCount(0);

    // Assert: nothing was deleted, nothing was written to the audit
    expect(await deleteData.states(all)).toEqual(unchanged(all));
  },
);

// TC-11-25
// US-11/AK6: Když majitelka vybere den nebo souvislé rozmezí dní (i minulé) na stránce zrušení dnů, pak aplikace ukáže počet a seznam zrušených rezervací, které v těch dnech začínají, a zeptá se. (zdroj: M-12/AK3)
test(
  'an invalid range of days deletes nothing and returns an error',
  { tag: ['@US-11', '@US-11/AK6', '@M-12/AK3', '@TC-11-25'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: Z on X and Zd the day before; the request of "Ukázat zrušené rezervace" for the day X is captured and not sent
    const x = firstDayOf(25);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });
    const z = await deleteData.add({ label: 'Z', service, status: 'cancelled', ...span(x, '10:00', '11:00') });
    const zd = await deleteData.add({ label: 'Zd', service, status: 'cancelled', ...span(addDays(x, -1), '10:00', '11:00') });
    const all = [z, zd];
    await deletePage.fill(x);
    const original = await copyOf({ extraHTTPHeaders }, await deletePage.captureShow());
    const api = page.context().request;

    // Act and assert: the copies with a wrong range are refused with the code the application gives, nothing is shown and nothing changes
    const refused = [
      { step: 'the last day before the first', copy: original.withFields({ from: x, to: addDays(x, -1) }), code: deleteCodes.rangeEndsBeforeStart },
      { step: 'an empty first day', copy: original.withFields({ from: '' }), code: deleteCodes.invalidInput },
      { step: 'the first day "neplatne"', copy: original.withFields({ from: 'neplatne' }), code: deleteCodes.invalidInput },
      { step: 'the last day "zitra"', copy: original.withFields({ from: x, to: 'zitra' }), code: deleteCodes.invalidInput },
      { step: 'the last day "0000-00-00" (the value is checked before the order of the days)', copy: original.withFields({ from: x, to: '0000-00-00' }), code: deleteCodes.invalidInput },
    ];
    for (const { step, copy, code } of refused) {
      const answer = await copy.send(api);
      expect(answer.httpStatus, step).toBe(200);
      expect(answer.status, step).toBe('error');
      expect(answer.code, step).toBe(code);
      expect(answer.affected, step).toBeUndefined();
      expect(answer.done, step).toBeUndefined();
      expect(await deleteData.states(all), step).toEqual(unchanged(all));
    }

    // Act: the original request unchanged
    const valid = await original.send(api);

    // Assert: the list holds only Z; nothing changed
    expect(valid.httpStatus).toBe(200);
    expect(valid.status).toBe('confirm');
    expect(await deleteData.listed(valid.affected, x, x)).toEqual(idsOf([z]));
    expect(await deleteData.states(all)).toEqual(unchanged(all));
  },
);

// TC-11-46
// US-11/AK6: Když majitelka vybere den nebo souvislé rozmezí dní (i minulé) na stránce zrušení dnů, pak aplikace ukáže počet a seznam zrušených rezervací, které v těch dnech začínají, a zeptá se. (zdroj: M-12/AK3; do potvrzení se nic nesmaže)
test(
  'a request to delete without a valid confirmation deletes nothing, the original request deletes both',
  { tag: ['@US-11', '@US-11/AK6', '@M-12/AK3', '@TC-11-46', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: Z1 and Z2 on X; the list is shown and the request of "Smazat natrvalo" is captured and not sent
    const x = firstDayOf(46);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });
    const z1 = await deleteData.add({ label: 'Z1', service, status: 'cancelled', ...span(x, '09:00', '10:00') });
    const z2 = await deleteData.add({ label: 'Z2', service, status: 'cancelled', ...span(x, '11:00', '12:00') });
    const all = [z1, z2];
    await deletePage.fill(x);
    const shown = await deletePage.show();
    expect(shown.status).toBe('confirm');
    expect(shown.fingerprint).toBe(fingerprintOf(x, x, all));
    await expect(deletePage.deleteButton).toBeVisible();
    const original = await copyOf({ extraHTTPHeaders }, await deletePage.captureConfirm());
    expect(original.fieldValue('confirm')).toBe(fingerprintOf(x, x, all));
    const api = page.context().request;

    // Act and assert: no confirmation, an empty one and "x": the server asks again with the same confirmation, nothing is deleted
    const refused = [
      { step: 'without the confirmation', copy: original.withoutField('confirm') },
      { step: 'an empty confirmation', copy: original.withFields({ confirm: '' }) },
      { step: 'the confirmation "x"', copy: original.withFields({ confirm: 'x' }) },
    ];
    for (const { step, copy } of refused) {
      const answer = await copy.send(api);
      expect(answer.httpStatus, step).toBe(200);
      expect(answer.status, step).toBe('confirm');
      expect(answer.code, step).toBeUndefined();
      expect(answer.fingerprint, step).toBe(fingerprintOf(x, x, all));
      expect(await deleteData.states(all), step).toEqual(unchanged(all));
    }

    // Act: the original request unchanged
    const done = await original.send(api);

    // Assert: it deletes Z1 and Z2, each with one record "booking.deleted"
    expect(done.httpStatus).toBe(200);
    expect(done.status).toBe('saved');
    expect(await deleteData.listed(done.done, x, x)).toEqual(idsOf(all));
    expect(await deleteData.states(all)).toEqual(deleted(all));
  },
);
