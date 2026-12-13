// US-11 AK10 and AK11: the days are whole Prague days from midnight to midnight (also on the days of the clock change); a cancelled booking that
// starts at midnight of the day after the range is not deleted, one that starts late on the last day (23:30) is. Test cases:
// docs/test-cases/US-11-hromadne-smazani.md (TC-11-32 to TC-11-35). The fixtures around midnight are written as UTC instants.
import { deleted, fingerprintOf, idsOf, labelsOf, type Own, span, unchanged, utc, atOffset } from '../../support/us11-delete-data';
import { expect, test } from '../../support/us11-delete-fixtures';
import { addDays, clockChangeDay, firstDayOf, plainDay, startDelete } from '../../support/us11-delete-start';

// TC-11-32
// US-11/AK10: Když začíná zrušená rezervace přesně o půlnoci dne následujícího po zvoleném rozmezí (00:00), pak se nesmaže; hranice dne se počítají v pražském čase od půlnoci do půlnoci i v den přechodu času. (zdroj: M-12/AK3)
test(
  'a winter and a summer day: the booking that starts at midnight of the day after the range is not deleted',
  { tag: ['@US-11', '@US-11/AK10', '@M-12/AK3', '@TC-11-32'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: the winter day (10 January) and the summer day (10 July) are both checked before anything is written
    const winter = plainDay(1);
    const summer = plainDay(7);
    const { deletePage, service } = await startDelete(
      { page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders },
      { x: winter, checks: [{ first: winter, last: addDays(winter, 1) }, { first: summer, last: addDays(summer, 1) }] },
    );

    // Two rounds; Prague time is UTC+1 in winter and UTC+2 in summer, so the midnight of the Prague day is 23:00 UTC (22:00 UTC) of the day before
    for (const round of [{ name: 'winter', day: winter, offset: 1 }, { name: 'summer', day: summer, offset: 2 }]) {
      const { day, offset } = round;
      const at = (isoDay: string, time: string): string => atOffset(isoDay, time, offset);
      const b0 = await deleteData.add({ label: 'B0', service, status: 'cancelled', startsAt: at(addDays(day, -1), '23:30'), endsAt: at(day, '00:30') });
      const b1 = await deleteData.add({ label: 'B1', service, status: 'cancelled', startsAt: at(day, '00:00'), endsAt: at(day, '01:00') });
      const b2 = await deleteData.add({ label: 'B2', service, status: 'cancelled', startsAt: at(day, '23:30'), endsAt: at(addDays(day, 1), '00:30') });
      const b3 = await deleteData.add({ label: 'B3', service, status: 'cancelled', startsAt: at(addDays(day, 1), '00:00'), endsAt: at(addDays(day, 1), '01:00') });
      const all = [b0, b1, b2, b3];

      // Act: only the day, "Ukázat zrušené rezervace" and "Smazat natrvalo"
      await deletePage.fill(day);
      const asked = await deletePage.show();

      // Assert: the list holds B1 and B2 (not B0, not B3)
      expect(asked.status, round.name).toBe('confirm');
      expect(asked.fingerprint, round.name).toBe(fingerprintOf(day, day, [b1, b2]));
      expect(await deleteData.listed(asked.affected, day, day), round.name).toEqual(idsOf([b1, b2]));
      await expect(deletePage.count(2)).toBeVisible();
      expect(labelsOf(await deletePage.itemTexts(deletePage.listToDelete), all), round.name).toEqual(['B1', 'B2']);
      const confirmed = await deletePage.confirmDelete();
      expect(confirmed.status, round.name).toBe('saved');
      expect(await deleteData.listed(confirmed.done, day, day), round.name).toEqual(idsOf([b1, b2]));

      // Assert: B1 and B2 are deleted with one record each, B0 and B3 are untouched
      expect(await deleteData.states(all), round.name).toEqual({ ...deleted([b1, b2]), ...unchanged([b0, b3]) });

      // The round is tidied before the next one
      await deleteData.removeAll();
    }
  },
);

// TC-11-33
// US-11/AK10: Když začíná zrušená rezervace přesně o půlnoci dne následujícího po zvoleném rozmezí (00:00), pak se nesmaže; hranice dne se počítají v pražském čase od půlnoci do půlnoci i v den přechodu času. (zdroj: M-12/AK3)
test(
  'the day of the change to summer time (23 hours) is counted from midnight to midnight of Prague',
  { tag: ['@US-11', '@US-11/AK10', '@M-12/AK3', '@TC-11-33'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: the day S lasts from 23:00 UTC of the day before to 22:00 UTC (23 hours); S0 starts just before it, S4 at its end
    const day = clockChangeDay(3);
    const { deletePage, service } = await startDelete(
      { page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders },
      { x: day, checks: [{ first: day, last: addDays(day, 1) }] },
    );
    const hour = (start: string, startDay: number, end: string, endDay: number) => ({ startsAt: utc(day, start, startDay), endsAt: utc(day, end, endDay) });
    const s0 = await deleteData.add({ label: 'S0', service, status: 'cancelled', ...hour('22:30', -1, '23:30', -1) });
    const s1 = await deleteData.add({ label: 'S1', service, status: 'cancelled', ...hour('23:00', -1, '00:00', 0) });
    const s2 = await deleteData.add({ label: 'S2', service, status: 'cancelled', ...hour('01:00', 0, '02:00', 0) });
    const s3 = await deleteData.add({ label: 'S3', service, status: 'cancelled', ...hour('21:30', 0, '22:30', 0) });
    const s4 = await deleteData.add({ label: 'S4', service, status: 'cancelled', ...hour('22:00', 0, '23:00', 0) });
    const all = [s0, s1, s2, s3, s4];

    // Act 1: only the day S, "Ukázat zrušené rezervace"
    await deletePage.fill(day);
    const asked = await deletePage.show();

    // Assert 1: the list holds S1, S2, S3 (the bookings that start between the two midnights of Prague), not S0 and not S4
    expect(asked.httpStatus).toBe(200);
    expect(asked.status).toBe('confirm');
    expect(await deleteData.listed(asked.affected, day, day)).toEqual(idsOf([s1, s2, s3]));
    await expect(deletePage.count(3)).toBeVisible();
    expect(labelsOf(await deletePage.itemTexts(deletePage.listToDelete), all)).toEqual(['S1', 'S2', 'S3']);

    // Act 2: "Smazat natrvalo"
    const confirmed = await deletePage.confirmDelete();

    // Assert 2: S1, S2, S3 are deleted with one record each, S0 and S4 are untouched
    expect(confirmed.status).toBe('saved');
    expect(await deleteData.listed(confirmed.done, day, day)).toEqual(idsOf([s1, s2, s3]));
    expect(await deleteData.states(all)).toEqual({ ...deleted([s1, s2, s3]), ...unchanged([s0, s4]) });
  },
);

// TC-11-34
// US-11/AK10: Když začíná zrušená rezervace přesně o půlnoci dne následujícího po zvoleném rozmezí (00:00), pak se nesmaže; hranice dne se počítají v pražském čase od půlnoci do půlnoci i v den přechodu času. (zdroj: M-12/AK3)
test(
  'the day of the change to winter time (25 hours) is counted from midnight to midnight of Prague and holds both repeated night hours',
  { tag: ['@US-11', '@US-11/AK10', '@M-12/AK3', '@TC-11-34'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: the day A lasts from 22:00 UTC of the day before to 23:00 UTC (25 hours); A2 and A3 are both at 02:30 Prague time, an hour apart
    const day = clockChangeDay(10);
    const { deletePage, service } = await startDelete(
      { page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders },
      { x: day, checks: [{ first: day, last: addDays(day, 1) }] },
    );
    const hour = (start: string, startDay: number, end: string, endDay: number) => ({ startsAt: utc(day, start, startDay), endsAt: utc(day, end, endDay) });
    const a0 = await deleteData.add({ label: 'A0', service, status: 'cancelled', ...hour('21:30', -1, '22:30', -1) });
    const a1 = await deleteData.add({ label: 'A1', service, status: 'cancelled', ...hour('22:00', -1, '23:00', -1) });
    const a2 = await deleteData.add({ label: 'A2', service, status: 'cancelled', ...hour('00:30', 0, '01:30', 0) });
    const a3 = await deleteData.add({ label: 'A3', service, status: 'cancelled', ...hour('01:30', 0, '02:30', 0) });
    const a4 = await deleteData.add({ label: 'A4', service, status: 'cancelled', ...hour('22:30', 0, '23:30', 0) });
    const a5 = await deleteData.add({ label: 'A5', service, status: 'cancelled', ...hour('23:00', 0, '00:00', 1) });
    const all = [a0, a1, a2, a3, a4, a5];

    // Arrange: A2 and A3 are stored as two different instants (an hour apart)
    expect((await deleteData.startsAtMs(a3)) - (await deleteData.startsAtMs(a2))).toBe(60 * 60 * 1000);

    // Act 1: only the day A, "Ukázat zrušené rezervace"
    await deletePage.fill(day);
    const asked = await deletePage.show();

    // Assert 1: the list holds A1 to A4 (both night hours and the booking at 23:30 of the day), not A0 and not A5
    expect(asked.httpStatus).toBe(200);
    expect(asked.status).toBe('confirm');
    expect(await deleteData.listed(asked.affected, day, day)).toEqual(idsOf([a1, a2, a3, a4]));
    await expect(deletePage.count(4)).toBeVisible();
    expect(labelsOf(await deletePage.itemTexts(deletePage.listToDelete), all)).toEqual(['A1', 'A2', 'A3', 'A4']);

    // Act 2: "Smazat natrvalo"
    const confirmed = await deletePage.confirmDelete();

    // Assert 2: A1 to A4 are deleted with one record each, A0 and A5 are untouched
    expect(confirmed.status).toBe('saved');
    expect(await deleteData.listed(confirmed.done, day, day)).toEqual(idsOf([a1, a2, a3, a4]));
    expect(await deleteData.states(all)).toEqual({ ...deleted([a1, a2, a3, a4]), ...unchanged([a0, a5]) });
  },
);

// TC-11-35
// US-11/AK11: Když začíná zrušená rezervace pozdě poslední den zvoleného rozmezí (např. ve 23:30), pak se smaže. (zdroj: M-12/AK3)
test(
  'a cancelled booking that starts late on the last day of the range is deleted',
  { tag: ['@US-11', '@US-11/AK11', '@M-12/AK3', '@TC-11-35'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: nothing yet; two rounds with their own days
    const x = firstDayOf(35);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });

    // Round 1: the range X to X+2, K0 on X, K1 (23:30) and K2 (23:59) on X+2, K3 right after the range
    const last = addDays(x, 2);
    const k0 = await deleteData.add({ label: 'K0', service, status: 'cancelled', ...span(x, '09:00', '10:00') });
    const k1 = await deleteData.add({ label: 'K1', service, status: 'cancelled', ...span(last, '23:30', '00:30', true) });
    const k2 = await deleteData.add({ label: 'K2', service, status: 'cancelled', ...span(last, '23:59', '00:59', true) });
    const k3 = await deleteData.add({ label: 'K3', service, status: 'cancelled', ...span(addDays(x, 3), '00:00', '01:00') });
    const firstRound: Own[] = [k0, k1, k2, k3];
    await deletePage.fill(x, last);
    const asked = await deletePage.show();
    expect(asked.status).toBe('confirm');
    expect(await deleteData.listed(asked.affected, x, last)).toEqual(idsOf([k0, k1, k2]));
    await expect(deletePage.count(3)).toBeVisible();
    const confirmed = await deletePage.confirmDelete();
    expect(confirmed.status).toBe('saved');
    expect(await deleteData.listed(confirmed.done, x, last)).toEqual(idsOf([k0, k1, k2]));
    expect(await deleteData.states(firstRound)).toEqual({ ...deleted([k0, k1, k2]), ...unchanged([k3]) });
    await deleteData.removeAll();

    // Round 2: only the day X+4 (the last day empty), K4 (23:30) on it and K5 right after it
    const day = addDays(x, 4);
    const k4 = await deleteData.add({ label: 'K4', service, status: 'cancelled', ...span(day, '23:30', '00:30', true) });
    const k5 = await deleteData.add({ label: 'K5', service, status: 'cancelled', ...span(addDays(day, 1), '00:00', '01:00') });
    const secondRound: Own[] = [k4, k5];
    await deletePage.fill(day);
    const askedAgain = await deletePage.show();

    // Assert: the count is 1, only K4; after the confirmation K4 is deleted with one record and K5 is untouched
    expect(askedAgain.status).toBe('confirm');
    expect(await deleteData.listed(askedAgain.affected, day, day)).toEqual(idsOf([k4]));
    await expect(deletePage.count(1)).toBeVisible();
    const confirmedAgain = await deletePage.confirmDelete();
    expect(confirmedAgain.status).toBe('saved');
    expect(await deleteData.listed(confirmedAgain.done, day, day)).toEqual(idsOf([k4]));
    expect(await deleteData.states(secondRound)).toEqual({ ...deleted([k4]), ...unchanged([k5]) });
  },
);
