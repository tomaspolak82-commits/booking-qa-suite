// US-04 AK11: on the nearest future day of the change to summer time (last Sunday of March) or to winter time (last Sunday of
// October) the same grid is offered in Prague time as on another day.
// Test cases: docs/test-cases/US-04-mrizka-zacatku.md (TC-04-29, TC-04-30).
import { TEST_SERVICE } from '../../data/booking-data';
import { ALL_STARTS_60 } from '../../data/offer-times';
import { GridClient } from '../../pages/booking-grid';
import type { TestBookings } from '../../support/bookings';
import { newClient } from '../../support/clients';
import { expect, test } from '../../support/fixtures';
import { setOwnerPhone } from '../../support/gaps';
import { prepareClockChangeWeek } from '../../support/grid';
import { uniqueName } from '../../support/services';

// The one row of a client that was accepted: pending, at the studio, the day, the start and the end in Prague time.
async function expectSavedRow(bookings: TestBookings, client: { name: string }, expected: { isoDay: string; from: string; to: string }) {
  const rows = await bookings.findByCustomerName(client.name);
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ status: 'pending', location: 'studio', startsOnDay: expected.isoDay, startsAtTime: expected.from, endsAtTime: expected.to });
  return rows[0];
}

// TC-04-29
// US-04/AK11: Když je nejbližší budoucí den přechodu na letní čas (poslední neděle v březnu) nebo na zimní čas (poslední neděle v říjnu), pak se
// v ten den nabízí stejná mřížka v pražském čase jako v jiné dny. (zdroj: R-16/AK4) Tady přechod na letní čas.
test(
  'on the day of the change to summer time the same grid is offered as on the Sunday before, and 16:00 is saved',
  { tag: ['@US-04', '@US-04/AK11', '@R-16/AK4', '@TC-04-29'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const week = await prepareClockChangeWeek(db, testSettings, 'spring', { opensAt: '09:00', closesAt: '17:00' });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const client = newClient(testBookings);
    await serverClock.set(week.clockAt);
    const grid = new GridClient(page, testBookings, ownerPhone);

    // Steps 2 and 3: the control Sunday K, the 15 starts from 09:00
    const timesK = await grid.showOffer(service.name, week.control.iso);
    expect(timesK).toEqual([...ALL_STARTS_60]);
    await grid.expectOfferFor(week.control.iso);

    // Steps 4 and 5: the day of the change Y, the same 15 starts
    const timesY = await grid.showOffer(service.name, week.change.iso);
    expect(timesY).toEqual([...ALL_STARTS_60]);
    await grid.expectOfferFor(week.change.iso);

    // Steps 6 and 7: 16:00 on day Y is saved for 60 real minutes
    await grid.fill('16:00', client, week.change.iso);
    const reply = await grid.send();
    expect(reply.status).toBe(200);
    await grid.expectConfirmed(reply, client);
    const row = await expectSavedRow(testBookings, client, { isoDay: week.change.iso, from: '16:00', to: '17:00' });
    const instants = await testBookings.instantsOf(row.id);
    expect(instants.endsAtMs - instants.startsAtMs).toBe(3_600_000);
  },
);

// TC-04-30
// US-04/AK11: Když je nejbližší budoucí den přechodu na letní čas (poslední neděle v březnu) nebo na zimní čas (poslední neděle v říjnu), pak se
// v ten den nabízí stejná mřížka v pražském čase jako v jiné dny. (zdroj: R-16/AK4) Tady přechod na zimní čas (den má 25 hodin).
test(
  'on the day of the change to winter time the same grid is offered as on the Sunday before, and 16:00 is saved',
  { tag: ['@US-04', '@US-04/AK11', '@R-16/AK4', '@TC-04-30'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const week = await prepareClockChangeWeek(db, testSettings, 'autumn', { opensAt: '09:00', closesAt: '17:00' });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const client = newClient(testBookings);
    await serverClock.set(week.clockAt);
    const grid = new GridClient(page, testBookings, ownerPhone);

    // Steps 2 and 3: the control Sunday K, the 15 starts from 09:00
    const timesK = await grid.showOffer(service.name, week.control.iso);
    expect(timesK).toEqual([...ALL_STARTS_60]);
    await grid.expectOfferFor(week.control.iso);

    // Steps 4 and 5: the day of the change Y, the same 15 starts
    const timesY = await grid.showOffer(service.name, week.change.iso);
    expect(timesY).toEqual([...ALL_STARTS_60]);
    await grid.expectOfferFor(week.change.iso);

    // Steps 6 and 7: 16:00 on day Y is saved for 60 real minutes
    await grid.fill('16:00', client, week.change.iso);
    const reply = await grid.send();
    expect(reply.status).toBe(200);
    await grid.expectConfirmed(reply, client);
    const row = await expectSavedRow(testBookings, client, { isoDay: week.change.iso, from: '16:00', to: '17:00' });
    const instants = await testBookings.instantsOf(row.id);
    expect(instants.endsAtMs - instants.startsAtMs).toBe(3_600_000);
  },
);
