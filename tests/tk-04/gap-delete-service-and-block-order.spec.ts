// TK-04 AK8 and AK9, straight in the database with no application between. AK8: under the account of the application a service that
// has a booking (also only a cancelled one) cannot be deleted, a service without bookings can (so the refusal is made by the bookings,
// not by a missing right). AK9: a block that ends before it starts or at the moment it starts is refused, one that ends a minute later
// is written, also over midnight. Test cases: docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md (TC-04-73 to TC-04-77).
// The account of the application is the role massage_runtime, switched on a transaction of the owner (support/tk04-db.ts). A write the
// database refuses rejects with the error of `pg`; it is compared with expect(...).rejects, there is no catch.
import { TEST_SERVICE } from '../../data/booking-data';
import { BLOCK_ORDER_REFUSED, RUNTIME_ROLE, SERVICE_IN_USE_REFUSED } from '../../data/tk04';
import { daysAfter, firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { uniqueName } from '../../support/services';
import { expect, test } from '../../support/tk04-fixtures';
import { currentUserOf, deleteServiceOn, directBooking, requireNoBlocksWithTimes, requireNoOpenBookingIn, serviceRow, underRuntimeRole } from '../../support/tk04-db';

// TC-04-73
// TK-04/AK8: Když se pod účtem aplikace přímo v databázi pokusí smazat služba, která má aspoň jednu rezervaci (i jen zrušenou), pak databáze smazání odmítne chybou a služba i rezervace zůstanou. (zdroj: R-15/AK2)
test(
  'the application account cannot delete a service that has a pending and a confirmed booking',
  { tag: ['@TK-04', '@TK-04/AK8', '@R-15/AK2', '@TC-04-73'] },
  async ({ db, testDatabaseUrl, testServices, testBookings }) => {
    // Arrange: own service "A", day D, nothing foreign between 8:00 and 14:00; the pending R0 at 9:00 to 10:00 and the confirmed R1 at 13:00 to 14:00
    const service = await testServices.create({ name: uniqueName('QA masaz A'), ...TEST_SERVICE });
    const day = firstOpenDayFromDayAfterTomorrow();
    await requireNoOpenBookingIn(db, day.iso, '08:00', '14:00');
    const r0Id = await testBookings.insertOccupying(directBooking(service, day.iso, '09:00', '10:00', 'pending'));
    const r1Id = await testBookings.insertOccupying(directBooking(service, day.iso, '13:00', '14:00', 'confirmed'));

    // Act: under the account of the application the deletion of the service; everything is rolled back at the end
    const attempt = await underRuntimeRole(
      testDatabaseUrl,
      async (client) => ({ user: await currentUserOf(client), outcome: await deleteServiceOn(client, service.id) }),
      'rollback',
    );

    // Assert: the connection really was the account of the application; the refusal is the foreign key of the bookings, not a missing right (42501)
    expect(attempt.user).toBe(RUNTIME_ROLE);
    expect(attempt.outcome).toEqual({ refused: SERVICE_IN_USE_REFUSED });

    // Assert: the service and both bookings are still there, with the same ids and states
    expect(await serviceRow(db, service.id)).toEqual({ id: service.id, name: service.name });
    expect(await testBookings.stateOf(r0Id)).toMatchObject({ status: 'pending', startsAtTime: '09:00', endsAtTime: '10:00' });
    expect(await testBookings.stateOf(r1Id)).toMatchObject({ status: 'confirmed', startsAtTime: '13:00', endsAtTime: '14:00' });
  },
);

// TC-04-74
// TK-04/AK8: Když se pod účtem aplikace přímo v databázi pokusí smazat služba, která má aspoň jednu rezervaci (i jen zrušenou), pak databáze smazání odmítne chybou a služba i rezervace zůstanou. (zdroj: R-15/AK2)
// Tady má služba jedinou rezervaci a ta je zrušená.
test(
  'the application account cannot delete a service whose only booking is cancelled',
  { tag: ['@TK-04', '@TK-04/AK8', '@R-15/AK2', '@TC-04-74'] },
  async ({ db, testDatabaseUrl, testServices, testBookings }) => {
    // Arrange: own service "A"; its only booking R0 is written already cancelled (it does not meet the overlap guard, so no check of the time)
    const service = await testServices.create({ name: uniqueName('QA masaz A'), ...TEST_SERVICE });
    const day = firstOpenDayFromDayAfterTomorrow();
    const r0Id = await testBookings.insertOccupying(directBooking(service, day.iso, '09:00', '10:00', 'cancelled'));

    // Act: under the account of the application the deletion of the service; everything is rolled back at the end
    const attempt = await underRuntimeRole(
      testDatabaseUrl,
      async (client) => ({ user: await currentUserOf(client), outcome: await deleteServiceOn(client, service.id) }),
      'rollback',
    );

    // Assert: the connection was the account of the application and the foreign key of the bookings refused the deletion
    expect(attempt.user).toBe(RUNTIME_ROLE);
    expect(attempt.outcome).toEqual({ refused: SERVICE_IN_USE_REFUSED });

    // Assert: the service and the cancelled booking are still there
    expect(await serviceRow(db, service.id)).toEqual({ id: service.id, name: service.name });
    expect(await testBookings.stateOf(r0Id)).toMatchObject({ status: 'cancelled' });
  },
);

// TC-04-75
// TK-04/AK8: Kontrola k TC-04-73 a TC-04-74: služba bez rezervací jde pod účtem aplikace smazat (R-15/AK2), takže smazání brání rezervace, ne chybějící právo. (zdroj: R-15/AK2)
test(
  'the application account can delete a service without bookings',
  { tag: ['@TK-04', '@TK-04/AK8', '@R-15/AK2', '@TC-04-75'] },
  async ({ db, testDatabaseUrl, testServices }) => {
    // Arrange: own active service "C" with no booking
    const service = await testServices.create({ name: uniqueName('QA masaz C'), ...TEST_SERVICE });
    expect(await serviceRow(db, service.id), 'the preparation: the service is in the table').toEqual({ id: service.id, name: service.name });

    // Act: under the account of the application the deletion of the service, then the transaction is confirmed
    const attempt = await underRuntimeRole(
      testDatabaseUrl,
      async (client) => ({ user: await currentUserOf(client), outcome: await deleteServiceOn(client, service.id) }),
      'commit',
    );

    // Assert: the connection was the account of the application and exactly one row was deleted
    expect(attempt.user).toBe(RUNTIME_ROLE);
    expect(attempt.outcome).toEqual({ deleted: 1 });

    // Assert: the service is not in the table any more
    expect(await serviceRow(db, service.id)).toBeUndefined();
  },
);

// TC-04-76
// TK-04/AK9: Když se přímo v databázi zapíše blokace s koncem před začátkem nebo se stejným koncem jako začátkem, pak databáze zápis odmítne chybou a blokace v tabulce nevznikne. (zdroj: M-5/AK2)
test(
  'the table refuses a block that ends before it starts, also a day earlier',
  { tag: ['@TK-04', '@TK-04/AK9', '@M-5/AK2', '@TC-04-76'] },
  async ({ tk04Blocks }) => {
    // Arrange: day D and the day before it; the times have unusual minutes, so no foreign block has them
    const day = firstOpenDayFromDayAfterTomorrow();
    const dayBefore = daysAfter(day, -1);
    const refused = [
      { start: { isoDay: day.iso, time: '14:20' }, end: { isoDay: day.iso, time: '14:10' } },
      { start: { isoDay: day.iso, time: '14:20' }, end: { isoDay: day.iso, time: '08:00' } },
      { start: { isoDay: day.iso, time: '14:20' }, end: { isoDay: dayBefore.iso, time: '14:21' } },
    ];
    await requireNoBlocksWithTimes(tk04Blocks, refused);

    // Act and assert: each of the three writes is refused by the check of the order of the times (23514)
    for (const one of refused) await expect(tk04Blocks.write(one.start, one.end)).rejects.toMatchObject(BLOCK_ORDER_REFUSED);

    // Assert: no block with these times exists
    for (const one of refused) expect(await tk04Blocks.idsWithTimes(one.start, one.end)).toEqual([]);
  },
);

// TC-04-77
// TK-04/AK9: Když se přímo v databázi zapíše blokace s koncem před začátkem nebo se stejným koncem jako začátkem, pak databáze zápis odmítne chybou a blokace v tabulce nevznikne. (zdroj: M-5/AK2)
// Hraniční případ: stejný konec a konec o minutu dřív se odmítne, o minutu později projde, i přes půlnoc.
test(
  'the table refuses a block with the same end as start and one a minute earlier, and accepts one a minute later',
  { tag: ['@TK-04', '@TK-04/AK9', '@M-5/AK2', '@TC-04-77'] },
  async ({ tk04Blocks }) => {
    // Arrange: day D, the next day, and four pairs of times; no block of the table has any of them
    const day = firstOpenDayFromDayAfterTomorrow();
    const nextDay = daysAfter(day, 1);
    const equal = { start: { isoDay: day.iso, time: '14:20' }, end: { isoDay: day.iso, time: '14:20' } };
    const minuteEarlier = { start: { isoDay: day.iso, time: '14:20' }, end: { isoDay: day.iso, time: '14:19' } };
    const minuteLater = { start: { isoDay: day.iso, time: '14:20' }, end: { isoDay: day.iso, time: '14:21' } };
    const overMidnight = { start: { isoDay: day.iso, time: '23:59' }, end: { isoDay: nextDay.iso, time: '00:00' } };
    await requireNoBlocksWithTimes(tk04Blocks, [equal, minuteEarlier, minuteLater, overMidnight]);

    // Act and assert: the same end and the end a minute earlier are refused by the check of the order of the times (23514)
    await expect(tk04Blocks.write(equal.start, equal.end)).rejects.toMatchObject(BLOCK_ORDER_REFUSED);
    await expect(tk04Blocks.write(minuteEarlier.start, minuteEarlier.end)).rejects.toMatchObject(BLOCK_ORDER_REFUSED);

    // Act: the end a minute later, and the end a minute later over midnight; both are written
    const laterId = await tk04Blocks.write(minuteLater.start, minuteLater.end);
    const midnightId = await tk04Blocks.write(overMidnight.start, overMidnight.end);

    // Assert: exactly the two written blocks are in the table, with the ids of the writes; the refused ones are not
    expect(await tk04Blocks.idsWithTimes(minuteLater.start, minuteLater.end)).toEqual([laterId]);
    expect(await tk04Blocks.idsWithTimes(overMidnight.start, overMidnight.end)).toEqual([midnightId]);
    expect(await tk04Blocks.idsWithTimes(equal.start, equal.end)).toEqual([]);
    expect(await tk04Blocks.idsWithTimes(minuteEarlier.start, minuteEarlier.end)).toEqual([]);
  },
);
