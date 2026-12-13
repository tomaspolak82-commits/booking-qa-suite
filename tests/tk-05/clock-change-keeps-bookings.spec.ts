// TK-05 AK7: a clock change moves neither the stored instant of an existing booking nor the Prague time the overview shows.
// Test cases: docs/test-cases/TK-05-ukladani-a-zobrazeni-casu.md (TC-05-68, TC-05-69).
import { TEST_SERVICE } from '../../data/booking-data';
import { TermViews } from '../../pages/tk05-term-views';
import { clockChangeWeek } from '../../support/clock-days';
import { daysAfter, pragueInstant } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { expect, test } from '../../support/tk05-fixtures';
import { signInOwner } from '../../support/overview-session';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { utcStartOf } from '../../support/tk05-utc';

// TC-05-68
// TK-05/AK7: Když přejde čas z letního na zimní nebo naopak a rezervace byla vytvořena před přechodem, pak je její uložený okamžik
// v UTC beze změny a její pražský čas po přechodu zůstává ten, který klient zvolil. (zdroj: R-16)
test(
  'the change to summer time keeps the stored instant and the Prague time of a booking before and a booking after it',
  { tag: ['@TK-05', '@TK-05/AK7', '@R-16', '@TC-05-68'] },
  async ({ page, db, serverClock, testServices, testBookings, testOwner, ownerPassword }) => {
    // Arrange: two confirmed bookings 10:00-11:00 Prague time, on the Saturday before and on the Monday after the change
    const week = clockChangeWeek('spring');
    const saturday = daysAfter(week.change, -1);
    const monday = daysAfter(week.change, 1);
    await requireEmptyDays(db, [saturday.iso, monday.iso]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const names = { saturday: uniqueName('QA Klient'), monday: uniqueName('QA Klient') };
    const common = { service, from: '10:00', to: '11:00', status: 'confirmed', location: 'studio', address: null } as const;
    const ids = {
      saturday: await testBookings.insertOccupying({ ...common, isoDay: saturday.iso, customerName: names.saturday, customerPhone: uniquePhone() }),
      monday: await testBookings.insertOccupying({ ...common, isoDay: monday.iso, customerName: names.monday, customerPhone: uniquePhone() }),
    };

    // Step 1: world time in the database (Saturday winter 09:00, Monday summer 08:00)
    expect(await utcStartOf(db, ids.saturday)).toBe(`${saturday.iso} 09:00`);
    expect(await utcStartOf(db, ids.monday)).toBe(`${monday.iso} 08:00`);

    // The owner reads the overview of both days as the server answers it: each booking in its own day, 10:00-11:00
    const views = new TermViews(page);
    const expectOverview = async (): Promise<void> => {
      const saturdayRows = await views.overviewRowTexts(saturday.iso, names.saturday);
      expect(saturdayRows).toHaveLength(1);
      expect(saturdayRows[0]).toMatch(/^10:00–11:00 ·/);
      expect(await views.overviewRowTexts(monday.iso, names.saturday)).toEqual([]);
      const mondayRows = await views.overviewRowTexts(monday.iso, names.monday);
      expect(mondayRows).toHaveLength(1);
      expect(mondayRows[0]).toMatch(/^10:00–11:00 ·/);
      expect(await views.overviewRowTexts(saturday.iso, names.monday)).toEqual([]);
    };

    // Steps 2-3: the clock is on Friday before the change, the owner is signed in and reads both days
    await serverClock.set(pragueInstant(daysAfter(week.change, -2).iso, '12:00'));
    await signInOwner(page, ownerPassword, testOwner);
    await expectOverview();

    // Steps 4-5: the clock is on Monday after the change, both days are read again
    await serverClock.set(pragueInstant(monday.iso, '12:00'));
    await expectOverview();

    // Step 6: the stored instants are unchanged
    expect(await utcStartOf(db, ids.saturday)).toBe(`${saturday.iso} 09:00`);
    expect(await utcStartOf(db, ids.monday)).toBe(`${monday.iso} 08:00`);
  },
);

// TC-05-69
// TK-05/AK7: Když přejde čas z letního na zimní nebo naopak a rezervace byla vytvořena před přechodem, pak je její uložený okamžik
// v UTC beze změny a její pražský čas po přechodu zůstává ten, který klient zvolil. (zdroj: R-16)
test(
  'the change to winter time keeps the stored instant and the Prague time of a booking before and a booking after it',
  { tag: ['@TK-05', '@TK-05/AK7', '@R-16', '@TC-05-69'] },
  async ({ page, db, serverClock, testServices, testBookings, testOwner, ownerPassword }) => {
    // Arrange: two confirmed bookings 10:00-11:00 Prague time, on the Saturday before and on the Monday after the change
    const week = clockChangeWeek('autumn');
    const saturday = daysAfter(week.change, -1);
    const monday = daysAfter(week.change, 1);
    await requireEmptyDays(db, [saturday.iso, monday.iso]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const names = { saturday: uniqueName('QA Klient'), monday: uniqueName('QA Klient') };
    const common = { service, from: '10:00', to: '11:00', status: 'confirmed', location: 'studio', address: null } as const;
    const ids = {
      saturday: await testBookings.insertOccupying({ ...common, isoDay: saturday.iso, customerName: names.saturday, customerPhone: uniquePhone() }),
      monday: await testBookings.insertOccupying({ ...common, isoDay: monday.iso, customerName: names.monday, customerPhone: uniquePhone() }),
    };

    // Step 1: world time in the database (Saturday summer 08:00, Monday winter 09:00)
    expect(await utcStartOf(db, ids.saturday)).toBe(`${saturday.iso} 08:00`);
    expect(await utcStartOf(db, ids.monday)).toBe(`${monday.iso} 09:00`);

    // The owner reads the overview of both days as the server answers it: each booking in its own day, 10:00-11:00
    const views = new TermViews(page);
    const expectOverview = async (): Promise<void> => {
      const saturdayRows = await views.overviewRowTexts(saturday.iso, names.saturday);
      expect(saturdayRows).toHaveLength(1);
      expect(saturdayRows[0]).toMatch(/^10:00–11:00 ·/);
      expect(await views.overviewRowTexts(monday.iso, names.saturday)).toEqual([]);
      const mondayRows = await views.overviewRowTexts(monday.iso, names.monday);
      expect(mondayRows).toHaveLength(1);
      expect(mondayRows[0]).toMatch(/^10:00–11:00 ·/);
      expect(await views.overviewRowTexts(saturday.iso, names.monday)).toEqual([]);
    };

    // Steps 2-3: the clock is on Friday before the change, the owner is signed in and reads both days
    await serverClock.set(pragueInstant(daysAfter(week.change, -2).iso, '12:00'));
    await signInOwner(page, ownerPassword, testOwner);
    await expectOverview();

    // Steps 4-5: the clock is on Monday after the change, both days are read again
    await serverClock.set(pragueInstant(monday.iso, '12:00'));
    await expectOverview();

    // Step 6: the stored instants are unchanged
    expect(await utcStartOf(db, ids.saturday)).toBe(`${saturday.iso} 08:00`);
    expect(await utcStartOf(db, ids.monday)).toBe(`${monday.iso} 09:00`);
  },
);
