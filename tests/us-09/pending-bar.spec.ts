// US-09 AK1: the bar above the overview shows every pending booking whatever week is shown, the oldest term first, each with the
// button "Potvrdit"; confirmed and cancelled bookings are not in it.
// Test cases: docs/test-cases/US-09-prehled-rezervaci.md (TC-09-01, TC-09-02, TC-09-03).
import { overviewTexts } from '../../data/overview';
import { expect, test } from '../../support/fixtures';
import { addBooking, barRowPattern, newService, statusOf } from '../../support/overview-data';
import { addDays, mondayOf, weekOf } from '../../support/overview-days';
import { startOverview } from '../../support/overview-session';

// TC-09-01
// US-09/AK1: Když jsou v systému čekající rezervace v různých týdnech a majitelka se dívá na jiný týden, pak lišta nad přehledem ukáže všechny čekající rezervace bez ohledu na zobrazený týden, nejstarší termín první, každou s tlačítkem Potvrdit. (zdroj: M-1/AK1)
test(
  'the bar shows pending bookings of different weeks, the oldest term first, above the overview, while another week is shown',
  { tag: ['@US-09', '@US-09/AK1', '@M-1/AK1', '@TC-09-01'] },
  async ({ page, context, db, ownerPassword, testOwner, serverClock, testServices, testBookings }) => {
    // Arrange: own bookings, written backwards so the order of writing is not the order of terms (not even within one day)
    // Each pending booking has a service of its own, so a row proves it names its own service and no other
    const { overview, service, d0 } = await startOverview({ page, db, ownerPassword, testOwner, serverClock, testServices });
    const serviceA = await newService(testServices);
    const serviceB = await newService(testServices);
    const serviceC = await newService(testServices);
    const day = (count: number): string => addDays(d0, count);
    const d = await addBooking(testBookings, service, { isoDay: day(21), from: '09:00', to: '10:00', status: 'pending' });
    const c = await addBooking(testBookings, serviceC, { isoDay: day(7), from: '15:00', to: '16:00', status: 'pending' });
    const b = await addBooking(testBookings, serviceB, { isoDay: day(7), from: '10:00', to: '11:00', status: 'pending' });
    const a = await addBooking(testBookings, serviceA, { isoDay: day(-14), from: '10:00', to: '11:00', status: 'pending' });
    const e = await addBooking(testBookings, service, { isoDay: day(2), from: '10:00', to: '11:00', status: 'confirmed' });
    const f = await addBooking(testBookings, service, { isoDay: day(3), from: '10:00', to: '11:00', status: 'cancelled' });
    const all = [a, b, c, d, e, f];
    const names = all.map((booking) => booking.name);
    const shownWeek = weekOf(day(56));

    // Act: the week that holds D0+56, where none of the own bookings is
    expect(await overview.open(`/sprava?pohled=tyden&den=${day(56)}`)).toBe(200);
    await overview.expectDays(shownWeek);

    // Assert: the own pending bookings are in the bar in the order of their terms, each with its button and its content
    expect(await overview.ownNamesInBar(names)).toEqual([a.name, b.name, c.name, d.name]);
    await expect(overview.pendingRow(a.name)).toHaveText(barRowPattern(day(-14), '10:00', serviceA.name, a));
    await expect(overview.pendingRow(b.name)).toHaveText(barRowPattern(day(7), '10:00', serviceB.name, b));
    await expect(overview.pendingRow(c.name)).toHaveText(barRowPattern(day(7), '15:00', serviceC.name, c));
    await expect(overview.pendingRow(d.name)).toHaveText(barRowPattern(day(21), '09:00', service.name, d));
    // Assert: and no row names the service of another one
    const services = [serviceA, serviceB, serviceC, service];
    for (const [index, booking] of [a, b, c, d].entries()) {
      for (const other of services.filter((_, otherIndex) => otherIndex !== index)) {
        await expect(overview.pendingRow(booking.name)).not.toContainText(other.name);
      }
    }
    for (const booking of [a, b, c, d]) await expect(overview.confirmInBar(booking.name)).toBeVisible();
    // Assert: confirmed and cancelled bookings are not in the bar; none of the own bookings is in the shown week
    await expect(overview.pendingRow(e.name)).toHaveCount(0);
    await expect(overview.pendingRow(f.name)).toHaveCount(0);
    for (const name of names) await expect(overview.bookingRow(name)).toHaveCount(0);
    // Assert: the bar is above the navigation and the first day, in the document and on the screen
    expect(await overview.barAboveOverview()).toEqual({ inDocument: true, onScreen: true });

    // Act and assert: the day view of the same week, then of a day far away: the same own rows in the same order
    await overview.follow(overviewTexts.links.toDay, { view: 'den', day: shownWeek[0], days: [shownWeek[0]] });
    expect(await overview.ownNamesInBar(names)).toEqual([a.name, b.name, c.name, d.name]);
    expect(await overview.open(`/sprava?pohled=den&den=${day(100)}`)).toBe(200);
    await overview.expectDays([day(100)]);
    expect(await overview.ownNamesInBar(names)).toEqual([a.name, b.name, c.name, d.name]);
    await overview.expectFullLoads(context);

    // Assert: the database agrees with what the bar shows
    expect(await Promise.all([a, b, c, d].map((booking) => statusOf(db, booking.id)))).toEqual(['pending', 'pending', 'pending', 'pending']);
    expect(await statusOf(db, e.id)).toBe('confirmed');
    expect(await statusOf(db, f.id)).toBe('cancelled');
  },
);

// TC-09-02
// US-09/AK1: Když jsou v systému čekající rezervace v různých týdnech a majitelka se dívá na jiný týden, pak lišta nad přehledem ukáže všechny čekající rezervace bez ohledu na zobrazený týden. (zdroj: M-1/AK1)
// Hraniční případ: čekající rezervace ze zobrazeného týdne je v liště a zároveň ve svém dni.
test(
  'a pending booking of the shown week is in the bar and in its day, one of another week only in the bar',
  { tag: ['@US-09', '@US-09/AK1', '@M-1/AK1', '@TC-09-02', '@core'] },
  async ({ page, context, db, ownerPassword, testOwner, serverClock, testServices, testBookings }) => {
    // Arrange: G in the shown week (the Monday of D0, today or past), H two weeks later
    const { overview, service, d0 } = await startOverview({ page, db, ownerPassword, testOwner, serverClock, testServices });
    const monday = mondayOf(d0);
    const g = await addBooking(testBookings, service, { isoDay: monday, from: '10:00', to: '11:00', status: 'pending' });
    const h = await addBooking(testBookings, service, { isoDay: addDays(d0, 14), from: '10:00', to: '11:00', status: 'pending' });
    const names = [g.name, h.name];

    // Act: the default week
    expect(await overview.open('/sprava')).toBe(200);
    await overview.expectDays(weekOf(d0));

    // Assert: G is once in the bar and in its day with the status text; H is in the bar, not in any day of the week
    await expect(overview.pendingRow(g.name)).toHaveCount(1);
    await expect(overview.bookingRowIn(monday, g.name)).toHaveCount(1);
    await expect(overview.bookingStatus(g.name)).toHaveText(overviewTexts.status.pending);
    await expect(overview.pendingRow(h.name)).toHaveCount(1);
    await expect(overview.bookingRow(h.name)).toHaveCount(0);

    // Act: two weeks forward
    await overview.follow(overviewTexts.links.nextWeek, { view: 'tyden', day: addDays(monday, 7), days: weekOf(addDays(monday, 7)) });
    await overview.follow(overviewTexts.links.nextWeek, { view: 'tyden', day: addDays(monday, 14), days: weekOf(addDays(monday, 14)) });

    // Assert: H is in the bar and in its day, G only in the bar
    expect(await overview.ownNamesInBar(names)).toEqual([g.name, h.name]);
    await expect(overview.bookingRowIn(addDays(d0, 14), h.name)).toHaveCount(1);
    await expect(overview.bookingRow(g.name)).toHaveCount(0);
    await overview.expectFullLoads(context);

    // Assert: the database
    expect(await statusOf(db, g.id)).toBe('pending');
    expect(await statusOf(db, h.id)).toBe('pending');
  },
);

// TC-09-03
// US-09/AK1: ... pak lišta nad přehledem ukáže všechny čekající rezervace (jen čekající). (zdroj: M-1/AK1)
// Negativní případ: potvrzená ani zrušená rezervace v liště není, ani když je ve stejném týdnu.
test(
  'a confirmed and a cancelled booking are not in the bar, even in the shown day',
  { tag: ['@US-09', '@US-09/AK1', '@M-1/AK1', '@TC-09-03'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testBookings }) => {
    // Arrange: I pending, J confirmed, K cancelled, one after another on D0+1
    const { overview, service, d0 } = await startOverview({ page, db, ownerPassword, testOwner, serverClock, testServices });
    const tomorrow = addDays(d0, 1);
    const i = await addBooking(testBookings, service, { isoDay: tomorrow, from: '10:00', to: '11:00', status: 'pending' });
    const j = await addBooking(testBookings, service, { isoDay: tomorrow, from: '11:00', to: '12:00', status: 'confirmed' });
    const k = await addBooking(testBookings, service, { isoDay: tomorrow, from: '12:00', to: '13:00', status: 'cancelled' });

    // Act: the day view of D0+1
    expect(await overview.open(`/sprava?pohled=den&den=${tomorrow}`)).toBe(200);
    await overview.expectDays([tomorrow]);

    // Assert: only I is in the bar; all three are in the day, each with its own status
    expect(await overview.ownNamesInBar([i.name, j.name, k.name])).toEqual([i.name]);
    await expect(overview.bookingStatus(i.name)).toHaveText(overviewTexts.status.pending);
    await expect(overview.bookingStatus(j.name)).toHaveText(overviewTexts.status.confirmed);
    await expect(overview.bookingStatus(k.name)).toHaveText(overviewTexts.status.cancelled);
    for (const booking of [i, j, k]) await expect(overview.bookingRowIn(tomorrow, booking.name)).toHaveCount(1);

    // Assert: the database
    expect(await Promise.all([i, j, k].map((booking) => statusOf(db, booking.id)))).toEqual(['pending', 'confirmed', 'cancelled']);
  },
);
