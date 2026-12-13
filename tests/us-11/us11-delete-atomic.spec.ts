// US-11 AK16: when the deletion or the audit record of one booking fails during the mass deletion, none of the bookings is deleted. The failures are
// made in the test database (a rule of the audit failure, a temporary trigger on the table bookings), each proved independently of the application
// first. Test cases: docs/test-cases/US-11-hromadne-smazani.md (TC-11-41 and TC-11-42).
import { deleteCodes } from '../../data/us11-delete';
import { deleted, idsOf, span, unchanged } from '../../support/us11-delete-data';
import { expect, test } from '../../support/us11-delete-fixtures';
import type { TriggerKind } from '../../support/us11-delete-interference';
import { addDays, firstDayOf, startDelete } from '../../support/us11-delete-start';

// TC-11-41
// US-11/AK16: Když při hromadném smazání selže smazání nebo zápis auditu u jedné rezervace, pak se nesmaže žádná z nich. (zdroj: M-12/AK4)
test(
  'when the audit record of one booking fails to be written, none of the bookings is deleted',
  { tag: ['@US-11', '@US-11/AK16', '@M-12/AK4', '@TC-11-41'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, auditFailure11, extraHTTPHeaders }) => {
    // Arrange: Z1, Z2 and Z3 (the last one in the order of the start) on X; the audit record of the deletion of Z3 is made to fail
    const x = firstDayOf(41);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });
    const z1 = await deleteData.add({ label: 'Z1', service, status: 'cancelled', ...span(x, '09:00', '10:00') });
    const z2 = await deleteData.add({ label: 'Z2', service, status: 'cancelled', ...span(x, '11:00', '12:00') });
    const z3 = await deleteData.add({ label: 'Z3', service, status: 'cancelled', ...span(x, '14:00', '15:00') });
    const all = [z1, z2, z3];
    await auditFailure11.arm(z3);
    await auditFailure11.proveFires(z3);

    // Act 1: the list is shown and "Smazat natrvalo" is clicked
    await deletePage.fill(x);
    const asked = await deletePage.show();
    expect(asked.status).toBe('confirm');
    expect(await deleteData.listed(asked.affected, x, x)).toEqual(idsOf(all));
    const failed = await deletePage.confirmDelete();

    // Assert 1: the general error, no "Smazat natrvalo"; all three exist, cancelled, in version 1, without a record of the deletion
    expect(failed.httpStatus).toBe(200);
    expect(failed.status).toBe('error');
    expect(failed.code).toBe(deleteCodes.unexpected);
    await expect(deletePage.unexpectedAlert).toBeVisible();
    await expect(deletePage.deleteButton).toHaveCount(0);
    expect(await deleteData.states(all)).toEqual(unchanged(all));

    // Act 2: the cause of the error is removed; the list is shown again and "Smazat natrvalo" is clicked
    await auditFailure11.disarm();
    await deletePage.fill(x);
    const askedAgain = await deletePage.show();
    expect(askedAgain.status).toBe('confirm');
    expect(await deleteData.listed(askedAgain.affected, x, x)).toEqual(idsOf(all));
    const confirmed = await deletePage.confirmDelete();

    // Assert 2: all three are deleted, each with exactly one record
    expect(confirmed.httpStatus).toBe(200);
    expect(confirmed.status).toBe('saved');
    expect(await deleteData.listed(confirmed.done, x, x)).toEqual(idsOf(all));
    expect(await deleteData.states(all)).toEqual(deleted(all));
  },
);

// TC-11-42
// US-11/AK16: Když při hromadném smazání selže smazání nebo zápis auditu u jedné rezervace, pak se nesmaže žádná z nich. (zdroj: M-12/AK4)
test(
  'when the deletion of one booking fails or changes nothing, none of the bookings is deleted',
  { tag: ['@US-11', '@US-11/AK16', '@M-12/AK4', '@TC-11-42'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, rowTrigger, extraHTTPHeaders }) => {
    // Arrange: nothing yet; two rounds with a day of their own: the delete of Z3 ends with an error, the delete of Z3 silently deletes nothing
    const x = firstDayOf(42);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });

    const kinds: TriggerKind[] = ['error', 'ignore'];
    let round = 0;
    for (const kind of kinds) {
      const day = addDays(x, 4 * round);
      round += 1;
      const z1 = await deleteData.add({ label: 'Z1', service, status: 'cancelled', ...span(day, '09:00', '10:00') });
      const z2 = await deleteData.add({ label: 'Z2', service, status: 'cancelled', ...span(day, '11:00', '12:00') });
      const z3 = await deleteData.add({ label: 'Z3', service, status: 'cancelled', ...span(day, '14:00', '15:00') });
      const all = [z1, z2, z3];
      await rowTrigger.arm(kind, z3);
      await rowTrigger.proveFires(kind, z3);

      // Act 1: the list is shown and "Smazat natrvalo" is clicked
      await deletePage.fill(day);
      const asked = await deletePage.show();
      expect(asked.status, kind).toBe('confirm');
      expect(await deleteData.listed(asked.affected, day, day), kind).toEqual(idsOf(all));
      const failed = await deletePage.confirmDelete();

      // Assert 1: the general error; all three exist, cancelled, in version 1, without a record of the deletion
      expect(failed.httpStatus, kind).toBe(200);
      expect(failed.status, kind).toBe('error');
      expect(failed.code, kind).toBe(deleteCodes.unexpected);
      await expect(deletePage.unexpectedAlert).toBeVisible();
      expect(await deleteData.states(all), kind).toEqual(unchanged(all));

      // Act 2: the obstacle is removed; the list is shown again and "Smazat natrvalo" is clicked
      await rowTrigger.disarm();
      await deletePage.fill(day);
      const askedAgain = await deletePage.show();
      expect(askedAgain.status, kind).toBe('confirm');
      const confirmed = await deletePage.confirmDelete();

      // Assert 2: all three are deleted, each with exactly one record
      expect(confirmed.status, kind).toBe('saved');
      expect(await deleteData.listed(confirmed.done, day, day), kind).toEqual(idsOf(all));
      expect(await deleteData.states(all), kind).toEqual(deleted(all));

      // The round is tidied before the next one
      await deleteData.removeAll();
    }
  },
);
