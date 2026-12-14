// TK-04 AK1, AK2 and AK3: the table of bookings itself refuses a booking that overlaps an open booking (pending or confirmed), lets a
// booking that only touches another one in, and ignores cancelled bookings. The bookings are written straight into the table, with
// no application between. Test cases: docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md (TC-04-61 to TC-04-66).
import { TEST_SERVICE } from '../../data/booking-data';
import { OVERLAP_REFUSED, SERVICE_B } from '../../data/tk04';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { openBookingIdsIn, requireNoOpenBookingIn, directBooking } from '../../support/tk04-db';
import { rowsByNames } from '../../support/phone-limit';
import { uniqueName } from '../../support/services';

// TC-04-61
// TK-04/AK1: Když se do databáze zapíše (obejitím aplikace) rezervace, která se časově překrývá s existující čekající nebo potvrzenou
// rezervací, pak databáze zápis odmítne chybou a v tabulce zůstane jen původní rezervace. (zdroj: R-01/AK6) Tady pět podob překryvu s čekající.
test(
  'the table refuses five kinds of overlap with a pending booking and keeps only the original',
  { tag: ['@TK-04', '@TK-04/AK1', '@R-01/AK6', '@TC-04-61', '@core'] },
  async ({ db, testServices, testBookings }) => {
    // Arrange: own service, day D, nothing foreign between 8:00 and 12:00; the pending booking R0 at 9:00 to 10:00
    const service = await testServices.create({ name: uniqueName('QA masaz A'), ...TEST_SERVICE });
    const day = firstOpenDayFromDayAfterTomorrow();
    await requireNoOpenBookingIn(db, day.iso, '08:00', '12:00');
    const r0 = directBooking(service, day.iso, '09:00', '10:00', 'pending');
    const r0Id = await testBookings.insertOccupying(r0);

    // Act and assert: each write that overlaps R0 is refused by the overlap constraint
    const attempts = [
      directBooking(service, day.iso, '09:00', '10:00', 'pending'),
      directBooking(service, day.iso, '09:30', '10:30', 'pending'),
      directBooking(service, day.iso, '09:15', '09:45', 'pending'),
      directBooking(service, day.iso, '08:30', '10:30', 'pending'),
      directBooking(service, day.iso, '08:30', '09:30', 'pending'),
      directBooking(service, day.iso, '09:30', '10:30', 'confirmed'),
    ];
    for (const attempt of attempts) await expect(testBookings.insertOccupying(attempt)).rejects.toMatchObject(OVERLAP_REFUSED);

    // Assert: only R0 is left, with its id, state and time; none of the six names is in the table
    const rows = await rowsByNames(db, [r0.customerName, ...attempts.map((attempt) => attempt.customerName)]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: r0Id, status: 'pending', startsAtTime: '09:00', endsAtTime: '10:00' });
    expect(await openBookingIdsIn(db, day.iso, '08:00', '12:00')).toEqual([r0Id]);
  },
);

// TC-04-62
// TK-04/AK1: Když se do databáze zapíše (obejitím aplikace) rezervace, která se časově překrývá s existující čekající nebo potvrzenou
// rezervací, pak databáze zápis odmítne chybou a v tabulce zůstane jen původní rezervace. (zdroj: R-01/AK6) Tady potvrzená, jiné místo a služba.
test(
  'the table refuses an overlap with a confirmed booking whatever the place and the service are',
  { tag: ['@TK-04', '@TK-04/AK1', '@R-01/AK6', '@TC-04-62', '@core'] },
  async ({ db, testServices, testBookings }) => {
    // Arrange: services "A" and "B", day D, nothing foreign between 8:00 and 12:00; the confirmed booking R0 at the client's home
    const serviceA = await testServices.create({ name: uniqueName('QA masaz A'), ...TEST_SERVICE });
    const serviceB = await testServices.create({ name: uniqueName('QA masaz B'), ...SERVICE_B });
    const day = firstOpenDayFromDayAfterTomorrow();
    await requireNoOpenBookingIn(db, day.iso, '08:00', '12:00');
    const r0 = directBooking(serviceA, day.iso, '09:00', '10:00', 'confirmed', 'client_home');
    const r0Id = await testBookings.insertOccupying(r0);

    // Act and assert: another place, another place and service, the same place and time, confirmed over confirmed: all refused
    const attempts = [
      directBooking(serviceA, day.iso, '09:30', '10:30', 'pending', 'studio'),
      directBooking(serviceB, day.iso, '09:00', '10:30', 'pending', 'studio'),
      directBooking(serviceA, day.iso, '09:00', '10:00', 'pending', 'client_home'),
      directBooking(serviceA, day.iso, '09:30', '10:30', 'confirmed', 'studio'),
    ];
    for (const attempt of attempts) await expect(testBookings.insertOccupying(attempt)).rejects.toMatchObject(OVERLAP_REFUSED);

    // Assert: only R0 is left, confirmed, with its id; none of the four names is in the table
    const rows = await rowsByNames(db, [r0.customerName, ...attempts.map((attempt) => attempt.customerName)]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: r0Id, status: 'confirmed', startsAtTime: '09:00', endsAtTime: '10:00' });
    expect(await openBookingIdsIn(db, day.iso, '08:00', '12:00')).toEqual([r0Id]);
  },
);

// TC-04-63
// TK-04/AK2: Když se do databáze zapíše rezervace, která začíná přesně v čase konce existující rezervace, pak zápis projde; zápis, který
// začíná o 1 minutu před koncem existující rezervace (překryv o 1 minutu), se odmítne. (zdroj: R-01/AK6, R-01/AK5)
test(
  'a booking that starts exactly when another ends is written, one that starts a minute earlier is refused',
  { tag: ['@TK-04', '@TK-04/AK2', '@R-01/AK6', '@R-01/AK5', '@TC-04-63'] },
  async ({ db, testServices, testBookings }) => {
    // Arrange: own service, day D, nothing foreign between 8:00 and 16:00; R0 at 9:00 to 10:00 and R1 at 13:00 to 14:00
    const service = await testServices.create({ name: uniqueName('QA masaz A'), ...TEST_SERVICE });
    const day = firstOpenDayFromDayAfterTomorrow();
    await requireNoOpenBookingIn(db, day.iso, '08:00', '16:00');
    const r0Id = await testBookings.insertOccupying(directBooking(service, day.iso, '09:00', '10:00', 'pending'));
    const r1Id = await testBookings.insertOccupying(directBooking(service, day.iso, '13:00', '14:00', 'pending'));

    // Act: N0 starts at the end of R0 and goes through; N1 starts a minute before the end of R1 and is refused
    const n0 = directBooking(service, day.iso, '10:00', '11:00', 'pending');
    const n1 = directBooking(service, day.iso, '13:59', '14:59', 'pending');
    const n0Id = await testBookings.insertOccupying(n0);
    await expect(testBookings.insertOccupying(n1)).rejects.toMatchObject(OVERLAP_REFUSED);

    // Assert: exactly R0, R1 and N0 are in the table; N1 is not
    const open = await openBookingIdsIn(db, day.iso, '08:00', '16:00');
    expect([...open].sort()).toEqual([r0Id, r1Id, n0Id].sort());
    const rows = await rowsByNames(db, [n0.customerName, n1.customerName]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: n0Id, status: 'pending', startsAtTime: '10:00', endsAtTime: '11:00' });
  },
);

// TC-04-64
// TK-04/AK2: Když se do databáze zapíše rezervace, která začíná přesně v čase konce existující rezervace, pak zápis projde; zápis, který
// začíná o 1 minutu před koncem existující rezervace (překryv o 1 minutu), se odmítne. (zdroj: R-01/AK6, R-01/AK5)
// Tady opačná strana: konec nové rezervace přesně v čase začátku staré, o minutu později se odmítne.
test(
  'a booking that ends exactly when another starts is written, one that ends a minute later is refused',
  { tag: ['@TK-04', '@TK-04/AK2', '@R-01/AK6', '@R-01/AK5', '@TC-04-64'] },
  async ({ db, testServices, testBookings }) => {
    // Arrange: own service, day D, nothing foreign between 8:00 and 16:00; R0 at 10:00 to 11:00 and R1 at 14:00 to 15:00
    const service = await testServices.create({ name: uniqueName('QA masaz A'), ...TEST_SERVICE });
    const day = firstOpenDayFromDayAfterTomorrow();
    await requireNoOpenBookingIn(db, day.iso, '08:00', '16:00');
    const r0Id = await testBookings.insertOccupying(directBooking(service, day.iso, '10:00', '11:00', 'pending'));
    const r1Id = await testBookings.insertOccupying(directBooking(service, day.iso, '14:00', '15:00', 'pending'));

    // Act: N0 ends at the start of R0 and goes through; N1 ends a minute after the start of R1 and is refused
    const n0 = directBooking(service, day.iso, '09:00', '10:00', 'pending');
    const n1 = directBooking(service, day.iso, '13:01', '14:01', 'pending');
    const n0Id = await testBookings.insertOccupying(n0);
    await expect(testBookings.insertOccupying(n1)).rejects.toMatchObject(OVERLAP_REFUSED);

    // Assert: exactly R0, R1 and N0 are in the table; N1 is not
    const open = await openBookingIdsIn(db, day.iso, '08:00', '16:00');
    expect([...open].sort()).toEqual([r0Id, r1Id, n0Id].sort());
    const rows = await rowsByNames(db, [n0.customerName, n1.customerName]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: n0Id, status: 'pending', startsAtTime: '09:00', endsAtTime: '10:00' });
  },
);

// TC-04-65
// TK-04/AK3: Když se do databáze zapíše rezervace na čas, který obsazuje jen zrušená rezervace, pak zápis projde. (zdroj: R-01/AK6)
test(
  'a booking is written on a time held only by a cancelled booking, though the same time was refused while it was pending',
  { tag: ['@TK-04', '@TK-04/AK3', '@R-01/AK6', '@TC-04-65'] },
  async ({ db, testServices, testBookings }) => {
    // Arrange: own service, day D, nothing foreign between 8:00 and 12:00; the pending booking R0 at 9:00 to 10:00
    const service = await testServices.create({ name: uniqueName('QA masaz A'), ...TEST_SERVICE });
    const day = firstOpenDayFromDayAfterTomorrow();
    await requireNoOpenBookingIn(db, day.iso, '08:00', '12:00');
    const r0 = directBooking(service, day.iso, '09:00', '10:00', 'pending');
    const r0Id = await testBookings.insertOccupying(r0);

    // Act: the same time is refused while R0 is pending (the cause); R0 is cancelled (a preparation); the same time is written
    const n0 = directBooking(service, day.iso, '09:00', '10:00', 'pending');
    await expect(testBookings.insertOccupying(n0)).rejects.toMatchObject(OVERLAP_REFUSED);
    await testBookings.cancelByOwner(r0Id);
    const n1 = directBooking(service, day.iso, '09:00', '10:00', 'confirmed');
    const n1Id = await testBookings.insertOccupying(n1);

    // Assert: R0 (cancelled) and N1 (confirmed), both at 9:00 to 10:00; the name N0 is not in the table
    const rows = await rowsByNames(db, [r0.customerName, n0.customerName, n1.customerName]);
    expect(rows).toHaveLength(2);
    expect(rows.find((row) => row.id === r0Id)).toMatchObject({ status: 'cancelled', startsAtTime: '09:00', endsAtTime: '10:00' });
    expect(rows.find((row) => row.id === n1Id)).toMatchObject({ status: 'confirmed', startsAtTime: '09:00', endsAtTime: '10:00' });
    expect(rows.map((row) => row.customerName)).not.toContain(n0.customerName);
  },
);

// TC-04-66
// TK-04/AK3: Když se do databáze zapíše rezervace na čas, který obsazuje jen zrušená rezervace, pak zápis projde. (zdroj: R-01/AK6)
// Tady dvě zrušené na týž čas a nová rezervace přes ně, kterou pak čas obsazuje.
test(
  'a time held only by cancelled bookings is free, and the booking written over them then holds it',
  { tag: ['@TK-04', '@TK-04/AK3', '@R-01/AK6', '@TC-04-66'] },
  async ({ db, testServices, testBookings }) => {
    // Arrange: own service, day D, no open booking between 8:00 and 12:00
    const service = await testServices.create({ name: uniqueName('QA masaz A'), ...TEST_SERVICE });
    const day = firstOpenDayFromDayAfterTomorrow();
    await requireNoOpenBookingIn(db, day.iso, '08:00', '12:00');

    // Act: two cancelled bookings at the same time, a pending one over both of them (partly), a write inside the pending one
    const z0 = directBooking(service, day.iso, '09:00', '10:00', 'cancelled');
    const z1 = directBooking(service, day.iso, '09:00', '10:00', 'cancelled');
    const n0 = directBooking(service, day.iso, '09:30', '10:30', 'pending');
    const n1 = directBooking(service, day.iso, '10:00', '10:30', 'pending');
    const z0Id = await testBookings.insertOccupying(z0);
    const z1Id = await testBookings.insertOccupying(z1);
    const n0Id = await testBookings.insertOccupying(n0);
    await expect(testBookings.insertOccupying(n1)).rejects.toMatchObject(OVERLAP_REFUSED);

    // Assert: Z0 and Z1 (cancelled) and N0 (pending, 9:30 to 10:30); the name N1 is not in the table
    const rows = await rowsByNames(db, [z0.customerName, z1.customerName, n0.customerName, n1.customerName]);
    expect(rows).toHaveLength(3);
    expect(rows.find((row) => row.id === z0Id)).toMatchObject({ status: 'cancelled' });
    expect(rows.find((row) => row.id === z1Id)).toMatchObject({ status: 'cancelled' });
    expect(rows.find((row) => row.id === n0Id)).toMatchObject({ status: 'pending', startsAtTime: '09:30', endsAtTime: '10:30' });
    expect(rows.map((row) => row.customerName)).not.toContain(n1.customerName);
  },
);
