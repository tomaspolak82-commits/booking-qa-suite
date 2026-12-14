// US-09 AK4: the overview lists the bookings of the shown days, each with its status written as text, the ones of the shown
// period only, within a day in the order of their start.
// Test cases: docs/test-cases/US-09-prehled-rezervaci.md (TC-09-07, TC-09-08, TC-09-30).
import { overviewTexts, type BookingState } from '../../data/overview';
import { expect, test } from '../../support/fixtures';
import { addBooking, idsInDatabaseOrder, newService, statusOf, type OwnBooking } from '../../support/overview-data';
import { addDays, mondayOf, weekOf } from '../../support/overview-days';
import { startOverview } from '../../support/overview-session';

// The content of a row of a day: time from to, service, place, client name and phone (label kód: admin-section.tsx:121-122).
function dayRowPattern(from: string, to: string, serviceName: string, place: string, booking: OwnBooking): RegExp {
  return new RegExp(`${from}\\s*–\\s*${to}[\\s\\S]*${serviceName}[\\s\\S]*${place}[\\s\\S]*${booking.name}[\\s\\S]*${booking.phone}`);
}

// TC-09-07
// US-09/AK4: Když majitelka otevře správu, pak vidí seznam rezervací a u každé její stav vyjádřený textem (čeká na potvrzení, potvrzená, zrušená). (zdroj: M-2/AK1)
test(
  'the list shows each booking of the day with its status as text',
  { tag: ['@US-09', '@US-09/AK4', '@M-2/AK1', '@TC-09-07', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testBookings }) => {
    // Arrange: Q pending at the client's home, R confirmed at the studio, S cancelled at the studio, all on D0
    // Each booking has a service of its own, so a row proves it names its own service and no other
    const { overview, service: serviceQ, d0 } = await startOverview({ page, db, ownerPassword, testOwner, serverClock, testServices });
    const serviceR = await newService(testServices);
    const serviceS = await newService(testServices);
    const q = await addBooking(testBookings, serviceQ, { isoDay: d0, from: '09:00', to: '10:00', status: 'pending', location: 'client_home' });
    const r = await addBooking(testBookings, serviceR, { isoDay: d0, from: '10:00', to: '11:00', status: 'confirmed', location: 'studio' });
    const s = await addBooking(testBookings, serviceS, { isoDay: d0, from: '11:00', to: '12:00', status: 'cancelled', location: 'studio' });

    // Act: the overview without parameters
    expect(await overview.open('/sprava')).toBe(200);
    await overview.expectDays(weekOf(d0));

    // Assert: each booking is a row of D0 with its content and the status written as text
    await expect(overview.bookingRowIn(d0, q.name)).toHaveText(dayRowPattern('09:00', '10:00', serviceQ.name, overviewTexts.places.client_home, q));
    await expect(overview.bookingRowIn(d0, r.name)).toHaveText(dayRowPattern('10:00', '11:00', serviceR.name, overviewTexts.places.studio, r));
    await expect(overview.bookingRowIn(d0, s.name)).toHaveText(dayRowPattern('11:00', '12:00', serviceS.name, overviewTexts.places.studio, s));
    // Assert: and no row names the service of another one
    await expect(overview.bookingRowIn(d0, q.name)).not.toContainText(serviceR.name);
    await expect(overview.bookingRowIn(d0, q.name)).not.toContainText(serviceS.name);
    await expect(overview.bookingRowIn(d0, r.name)).not.toContainText(serviceQ.name);
    await expect(overview.bookingRowIn(d0, r.name)).not.toContainText(serviceS.name);
    await expect(overview.bookingRowIn(d0, s.name)).not.toContainText(serviceQ.name);
    await expect(overview.bookingRowIn(d0, s.name)).not.toContainText(serviceR.name);
    await expect(overview.bookingStatus(q.name)).toHaveText(overviewTexts.status.pending);
    await expect(overview.bookingStatus(r.name)).toHaveText(overviewTexts.status.confirmed);
    await expect(overview.bookingStatus(s.name)).toHaveText(overviewTexts.status.cancelled);

    // Assert: the database has the same states
    const expected: [OwnBooking, BookingState][] = [[q, 'pending'], [r, 'confirmed'], [s, 'cancelled']];
    for (const [booking, state] of expected) expect(await statusOf(db, booking.id)).toBe(state);
  },
);

// TC-09-08
// US-09/AK4: Když majitelka otevře správu, pak vidí seznam rezervací (zobrazeného období) a u každé její stav textem. (zdroj: M-2/AK1)
// Negativní případ: rezervace mimo zobrazený týden v seznamu dnů není.
test(
  'a booking outside the shown week is not in the list of days',
  { tag: ['@US-09', '@US-09/AK4', '@M-2/AK1', '@TC-09-08'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testBookings }) => {
    // Arrange: T confirmed on D0, U confirmed on D0+8 (in the next week; confirmed, so the bar cannot be where U shows up)
    const { overview, service, d0 } = await startOverview({ page, db, ownerPassword, testOwner, serverClock, testServices });
    const t = await addBooking(testBookings, service, { isoDay: d0, from: '10:00', to: '11:00', status: 'confirmed' });
    const u = await addBooking(testBookings, service, { isoDay: addDays(d0, 8), from: '10:00', to: '11:00', status: 'confirmed' });

    // Act
    expect(await overview.open('/sprava')).toBe(200);
    await overview.expectDays(weekOf(d0));

    // Assert: T is in the overview, U is nowhere on the page
    await expect(overview.bookingRowIn(d0, t.name)).toHaveCount(1);
    await expect(overview.anywhereOnPage(u.name)).toHaveCount(0);
    expect(await statusOf(db, u.id)).toBe('confirmed');
  },
);

// TC-09-30
// US-09/AK4: ... pak vidí seznam rezervací (uvnitř dne podle začátku, štítek kód). (zdroj: M-2/AK1)
// Hraniční případ: rezervace v jednom dni jsou seřazené podle začátku, ne podle pořadí vložení.
test(
  'bookings of one day are ordered by their start, not by the order they were written, in the week and in the day view',
  { tag: ['@US-09', '@US-09/AK4', '@M-2/AK1', '@TC-09-30'] },
  async ({ page, context, db, ownerPassword, testOwner, serverClock, testServices, testBookings }) => {
    // Arrange: D0 is a Wednesday, so "Den" (the Monday) and "Dnes" (D0) lead to different days; written out of order
    const { overview, service, d0 } = await startOverview({ page, db, ownerPassword, testOwner, serverClock, testServices }, { d0Offset: 2 });
    const monday = mondayOf(d0);
    const ja = await addBooking(testBookings, service, { isoDay: d0, from: '14:00', to: '15:00', status: 'pending' });
    const jb = await addBooking(testBookings, service, { isoDay: d0, from: '08:00', to: '09:00', status: 'confirmed' });
    const jc = await addBooking(testBookings, service, { isoDay: d0, from: '11:00', to: '12:00', status: 'cancelled' });
    const jd = await addBooking(testBookings, service, { isoDay: d0, from: '09:30', to: '10:30', status: 'confirmed' });
    const je = await addBooking(testBookings, service, { isoDay: d0, from: '08:00', to: '09:00', status: 'cancelled' });
    const names = [ja, jb, jc, jd, je].map((booking) => booking.name);
    // The two bookings with the same start follow in the order of their ids (ordering of the database, not of texts in Node)
    const [firstId] = await idsInDatabaseOrder(db, [jb.id, je.id]);
    const sameStart = firstId === jb.id ? [jb, je] : [je, jb];
    const expectedOrder = [sameStart[0].name, sameStart[1].name, jd.name, jc.name, ja.name];

    // Act and assert: the week view
    expect(await overview.open('/sprava')).toBe(200);
    await overview.expectDays(weekOf(d0));
    expect(await overview.ownNamesInDay(d0, names)).toEqual(expectedOrder);

    // Act: "Den" leads to the Monday of the shown week, not to D0
    await overview.follow(overviewTexts.links.toDay, { view: 'den', day: monday, days: [monday] });
    for (const name of names) await expect(overview.bookingRow(name)).toHaveCount(0);

    // Act and assert: "Dnes" leads to D0 in the day view
    await overview.follow(overviewTexts.links.today, { view: 'den', days: [d0] });
    expect(await overview.ownNamesInDay(d0, names)).toEqual(expectedOrder);
    await overview.expectFullLoads(context);

    // Assert: the database holds the starts the order was derived from
    const starts = await Promise.all([ja, jb, jc, jd, je].map(async (booking) => (await testBookings.stateOf(booking.id)).startsAtTime));
    expect(starts).toEqual(['14:00', '08:00', '11:00', '09:30', '08:00']);
  },
);
