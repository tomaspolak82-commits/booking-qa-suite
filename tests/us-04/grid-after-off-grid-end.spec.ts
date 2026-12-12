// US-04 AK10: a booking that ends off the grid (10:00-10:45, 45 minute service, pause 0) does not move the grid: the next offered
// start is 11:00, not 10:45.
// Test cases: docs/test-cases/US-04-mrizka-zacatku.md (TC-04-26, TC-04-27, TC-04-28).
import { TEST_SERVICE } from '../../data/booking-data';
import { gridRange } from '../../data/gap-times';
import { STARTS_45_FROM_0900 } from '../../data/offer-times';
import { GridClient } from '../../pages/booking-grid';
import type { TestBookings } from '../../support/bookings';
import { foreignClient, newClient } from '../../support/clients';
import { expect, test } from '../../support/fixtures';
import { prepareGapDays, setOwnerPhone } from '../../support/gaps';
import { gridDays } from '../../support/grid';
import { uniqueName } from '../../support/services';

const SERVICE_45 = { description: 'Zkušební masáž 45 minut.', durationMinutes: 45, priceCzk: 600, active: true } as const;

// The one row of a client that was accepted: pending, at the studio, the day, the start and the end in Prague time.
async function expectSavedRow(bookings: TestBookings, client: { name: string }, expected: { isoDay: string; from: string; to: string }) {
  const rows = await bookings.findByCustomerName(client.name);
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ status: 'pending', location: 'studio', startsOnDay: expected.isoDay, startsAtTime: expected.from, endsAtTime: expected.to });
  return rows[0];
}

// TC-04-26
// US-04/AK10: Když existuje rezervace 10:00–10:45 (45minutová služba, pauza 0), pak mřížka zůstane stejná: další nabízený začátek je 11:00,
// ne 10:45. (zdroj: R-03/AK4) Tady první rezervace vznikne přes formulář, aby konec 10:45 vznikl z délky služby.
test(
  'after a booking 10:00-10:45 the grid stays: 11:00 is offered and saved, 10:45 is not offered',
  { tag: ['@US-04', '@US-04/AK10', '@R-03/AK4', '@TC-04-26'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const { noon, dayD } = gridDays();
    await prepareGapDays(db, testSettings, [dayD], { homePauseMinutes: 0 });
    const service = await testServices.create({ name: uniqueName('QA masáž 45'), ...SERVICE_45 });
    const ownerPhone = await setOwnerPhone(testContact);
    const clientA = newClient(testBookings);
    const clientB = newClient(testBookings);
    await serverClock.set(noon);
    const grid = new GridClient(page, testBookings, ownerPhone);

    // Step 1: a day without bookings offers the 15 starts of the grid from 09:00 (45 minutes end by 16:45)
    const emptyDay = await grid.showOffer(service.name, dayD.iso);
    expect(emptyDay).toEqual([...STARTS_45_FROM_0900]);

    // Steps 2 and 3: client A books 10:00, the row ends at 10:45, off the grid
    await grid.fill('10:00', clientA, dayD.iso);
    const replyA = await grid.send();
    expect(replyA.status).toBe(200);
    await grid.expectConfirmed(replyA, clientA);
    const savedA = await expectSavedRow(testBookings, clientA, { isoDay: dayD.iso, from: '10:00', to: '10:45' });

    // Steps 4 and 5: client B is offered 09:00 (ends 09:45) and then 11:00 and on, not 10:45 and not 11:15
    const timesB = await grid.showOffer(service.name, dayD.iso);
    expect(timesB).toEqual(['09:00', ...gridRange('11:00', '16:00')]);
    expect(timesB).not.toContain('10:45');
    expect(timesB).not.toContain('11:15');

    // Steps 6 and 7: 11:00 is saved, the row of A is as it was
    await grid.fill('11:00', clientB, dayD.iso);
    const replyB = await grid.send();
    expect(replyB.status).toBe(200);
    await grid.expectConfirmed(replyB, clientB);
    await expectSavedRow(testBookings, clientB, { isoDay: dayD.iso, from: '11:00', to: '11:45' });
    expect(await testBookings.findByCustomerName(clientA.name)).toEqual([savedA]);
  },
);

// TC-04-27
// US-04/AK10: Když existuje rezervace 10:00–10:45 (45minutová služba, pauza 0), pak mřížka zůstane stejná: další nabízený začátek je 11:00,
// ne 10:45. (zdroj: R-03/AK4) Tady odeslání na 10:45 po cizí rezervaci 10:00–10:45 a kontrolní větev na 11:00.
test(
  'a send for 10:45 right after a booking 10:00-10:45 is refused and saves nothing, 11:00 is saved',
  { tag: ['@US-04', '@US-04/AK10', '@R-03/AK4', '@TC-04-27'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const { noon, dayD } = gridDays();
    await prepareGapDays(db, testSettings, [dayD], { homePauseMinutes: 0 });
    const service = await testServices.create({ name: uniqueName('QA masáž 45'), ...SERVICE_45 });
    const ownerPhone = await setOwnerPhone(testContact);
    const neighbour = foreignClient();
    const neighbourId = await testBookings.insertOccupying({
      service,
      isoDay: dayD.iso,
      from: '10:00',
      to: '10:45',
      status: 'pending',
      location: 'studio',
      address: null,
      customerName: neighbour.name,
      customerPhone: neighbour.phone,
    });
    const clientA = newClient(testBookings);
    const clientB = newClient(testBookings);
    await serverClock.set(noon);
    const grid = new GridClient(page, testBookings, ownerPhone);

    // Steps 1 to 4: 10:45 touches the end of the neighbour, no overlap; only the grid refuses it, nothing is stored
    await grid.showOffer(service.name, dayD.iso);
    await grid.fill('10:45', clientA, dayD.iso, { forged: true });
    const refused = await grid.send();
    expect(refused.status).toBe(200);
    expect(await testBookings.findByCustomerName(clientA.name)).toEqual([]);
    await grid.expectRefused(refused, 'NOT_ON_GRID');

    // Step 5: 11:00 is saved, the neighbour is as it was
    await grid.showOffer(service.name, dayD.iso);
    await grid.fill('11:00', clientB, dayD.iso);
    const accepted = await grid.send();
    expect(accepted.status).toBe(200);
    await grid.expectConfirmed(accepted, clientB);
    await expectSavedRow(testBookings, clientB, { isoDay: dayD.iso, from: '11:00', to: '11:45' });
    expect(await testBookings.stateOf(neighbourId)).toEqual({ status: 'pending', startsAtTime: '10:00', endsAtTime: '10:45' });
  },
);

// TC-04-28
// US-04/AK10: Když existuje rezervace 10:00–10:45 (45minutová služba, pauza 0), pak mřížka zůstane stejná: další nabízený začátek je 11:00,
// ne 10:45. (zdroj: R-03/AK4) Tady hranice: rezervace končící mimo mřížku (10:45) a na mřížce (10:30), rozdíl dnů je 15 minut konce.
test(
  'after a booking ending at 10:45 the next start is 11:00, after one ending at 10:30 it is 10:30',
  { tag: ['@US-04', '@US-04/AK10', '@R-03/AK4', '@TC-04-28'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const { noon, dayD, dayD2 } = gridDays();
    await prepareGapDays(db, testSettings, [dayD, dayD2], { homePauseMinutes: 0 });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    for (const [day, to] of [
      [dayD, '10:45'],
      [dayD2, '10:30'],
    ] as const) {
      const neighbour = foreignClient();
      await testBookings.insertOccupying({
        service,
        isoDay: day.iso,
        from: '10:00',
        to,
        status: 'pending',
        location: 'studio',
        address: null,
        customerName: neighbour.name,
        customerPhone: neighbour.phone,
      });
    }
    await serverClock.set(noon);
    const grid = new GridClient(page, testBookings, ownerPhone);

    // Steps 1 and 2: day D, the neighbour ends at 10:45: 10:30 overlaps, 10:45 is off the grid, 11:00 is the next
    const timesD = await grid.showOffer(service.name, dayD.iso);
    expect(timesD).toEqual(['09:00', ...gridRange('11:00', '16:00')]);
    expect(timesD).not.toContain('10:30');
    expect(timesD).not.toContain('10:45');

    // Steps 3 and 4: day D2, the neighbour ends at 10:30, which is on the grid: 10:30 is offered
    const timesD2 = await grid.showOffer(service.name, dayD2.iso);
    expect(timesD2).toEqual(['09:00', ...gridRange('10:30', '16:00')]);
    expect(timesD2).toContain('10:30');
  },
);
