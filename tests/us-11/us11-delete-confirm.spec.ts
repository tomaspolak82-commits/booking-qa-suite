// US-11 AK9 and AK12: the confirmation deletes all the cancelled bookings of the list for good, each with a record of its own without personal
// data; days without a cancelled booking delete nothing and the application says so. Test cases: docs/test-cases/US-11-hromadne-smazani.md
// (TC-11-31 and TC-11-36).
import { requiredIds } from '../../support/us11-delete-answer';
import { deleted, fingerprintOf, idsOf, labelsOf, type Own, span, unchanged } from '../../support/us11-delete-data';
import { expect, test } from '../../support/us11-delete-fixtures';
import { addDays, firstDayOf, startDelete } from '../../support/us11-delete-start';

// TC-11-31
// US-11/AK9: Když majitelka smazání potvrdí, pak jsou všechny zrušené rezervace ze seznamu smazané natrvalo a každá má vlastní záznam `booking.deleted` bez osobních údajů. (zdroj: M-12/AK3)
test(
  'the confirmation deletes all cancelled bookings of the list, each gets a record without personal data',
  { tag: ['@US-11', '@US-11/AK9', '@M-12/AK3', '@TC-11-31', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: the range X to X+1 with Z1, Z2 (at the client's home, cancelled by the owner), Zk (cancelled by the client) and the pending P; Zout after the range
    const x = firstDayOf(31);
    const last = addDays(x, 1);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });
    const z1 = await deleteData.add({ label: 'Z1', service, status: 'cancelled', note: 'QA poznamka z1 7f3a', ...span(x, '09:00', '10:00') });
    const z2 = await deleteData.add({ label: 'Z2', service, status: 'cancelled', cancelledBy: 'owner', location: 'client_home', note: 'QA poznamka z2 91bc', ...span(last, '11:00', '12:00') });
    const zk = await deleteData.add({ label: 'Zk', service, status: 'cancelled', cancelledBy: 'client', ...span(last, '15:00', '16:00') });
    const p = await deleteData.add({ label: 'P', service, status: 'pending', ...span(x, '13:00', '14:00') });
    const zout = await deleteData.add({ label: 'Zout', service, status: 'cancelled', ...span(addDays(x, 2), '10:00', '11:00') });
    const all = [z1, z2, zk, p, zout];
    const deletedOnes = [z1, z2, zk];

    // Act 1: the range X to X+1, "Ukázat zrušené rezervace"
    await deletePage.fill(x, last);
    const asked = await deletePage.show();
    expect(asked.status).toBe('confirm');
    expect(asked.fingerprint).toBe(fingerprintOf(x, last, deletedOnes));
    expect(await deleteData.listed(asked.affected, x, last)).toEqual(idsOf(deletedOnes));
    await expect(deletePage.deleteButton).toBeVisible();

    // Act 2: "Smazat natrvalo"
    const confirmed = await deletePage.confirmDelete();

    // Assert 2: the answer and the page list the three deleted bookings (also the one cancelled by the client)
    expect(confirmed.httpStatus).toBe(200);
    expect(confirmed.status).toBe('saved');
    expect(await deleteData.listed(confirmed.done, x, last)).toEqual(idsOf(deletedOnes));
    await expect(deletePage.listDone).toBeVisible();
    expect(labelsOf(await deletePage.itemTexts(deletePage.listDone), all)).toEqual(['Z1', 'Z2', 'Zk']);

    // Assert 2: in the database the three are gone, each with exactly one record; P and Zout are untouched
    expect(await deleteData.states(all)).toEqual({ ...deleted(deletedOnes), ...unchanged([p, zout]) });

    // Assert 2: the record is of the owner, holds only the state, the start, the place and the service and no personal data
    const personal = (own: Own): string[] => [own.name, own.phone, own.phone.replaceAll(' ', ''), ...(own.address ? [own.address] : []), ...(own.note ? [own.note] : [])];
    for (const own of deletedOnes) {
      const records = await deleteData.auditRows(own);
      expect(records, own.label).toHaveLength(1);
      expect(records[0].action, own.label).toBe('booking.deleted');
      expect(records[0].actor, own.label).toBe('owner');
      expect(records[0].after, own.label).toBeNull();
      expect(records[0].before, own.label).toEqual({ status: 'cancelled', startsAt: own.startsAt, location: own.location, serviceName: own.serviceName });
      const wholeRecord = JSON.stringify(records[0]).toLowerCase();
      for (const value of personal(own)) expect(wholeRecord, `${own.label}: ${value}`).not.toContain(value.toLowerCase());
    }

    // Act 3: the range again
    await deletePage.fill(x, last);
    const again = await deletePage.show();

    // Assert 3: no cancelled booking is left, the application says so, the warning holds P
    expect(again.status).toBe('saved');
    expect(again.done).toEqual([]);
    expect(requiredIds(again.kept, 'kept')).toEqual(idsOf([p]));
    await expect(deletePage.nothingMessage).toBeVisible();
    await expect(deletePage.keptList(1)).toBeVisible();
    await expect(deletePage.deleteButton).toHaveCount(0);
    expect(await deleteData.states(all)).toEqual({ ...deleted(deletedOnes), ...unchanged([p, zout]) });
  },
);

// TC-11-36
// US-11/AK12: Když ve vybraných dnech není žádná zrušená rezervace, pak se nic nesmaže a aplikace to řekne. (zdroj: M-12/AK3)
test(
  'days without a cancelled booking delete nothing and the application says so',
  { tag: ['@US-11', '@US-11/AK12', '@M-12/AK3', '@TC-11-36'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: nothing yet; every round has its own day and its own data
    const x = firstDayOf(36);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });

    // Three rounds: a day without any booking; a day with only P and C; a day without a booking next to Zd (reaches into the day) and Zn (starts right after it)
    for (const round of [1, 2, 3] as const) {
      const day = addDays(x, 4 * (round - 1));
      const own: Own[] = [];
      if (round === 2) {
        own.push(await deleteData.add({ label: 'P', service, status: 'pending', ...span(day, '09:00', '10:00') }));
        own.push(await deleteData.add({ label: 'C', service, status: 'confirmed', ...span(day, '11:00', '12:00') }));
      }
      if (round === 3) {
        own.push(await deleteData.add({ label: 'Zd', service, status: 'cancelled', ...span(addDays(day, -1), '23:30', '00:30', true) }));
        own.push(await deleteData.add({ label: 'Zn', service, status: 'cancelled', ...span(addDays(day, 1), '00:00', '01:00') }));
      }

      // Act: "Ukázat zrušené rezervace" for the day of the round
      await deletePage.fill(day);
      const answer = await deletePage.show();

      // Assert: the application says that there is no cancelled booking; no list to delete and no "Smazat natrvalo"
      expect(answer.httpStatus, `round ${round}`).toBe(200);
      expect(answer.status, `round ${round}`).toBe('saved');
      expect(answer.done, `round ${round}`).toEqual([]);
      await expect(deletePage.nothingMessage).toBeVisible();
      await expect(deletePage.listToDelete).toHaveCount(0);
      await expect(deletePage.deleteButton).toHaveCount(0);
      if (round === 2) {
        expect(requiredIds(answer.kept, 'kept'), 'round 2').toEqual(idsOf(own));
        await expect(deletePage.keptList(2)).toBeVisible();
        expect(labelsOf(await deletePage.itemTexts(deletePage.keptList(2)), own)).toEqual(['P', 'C']);
      } else {
        expect(answer.kept, `round ${round}`).toEqual([]);
      }
      expect(await deleteData.states(own), `round ${round}`).toEqual(unchanged(own));

      // The round is tidied before the next one
      await deleteData.removeAll();
    }
  },
);
