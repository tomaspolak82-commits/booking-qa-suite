// US-04 AK8: with the interval 30 minutes and a day that starts at 9:00, 9:00 and 9:30 are offered, 9:15 is not offered and a send for
// 9:15 does not go through.
// Test cases: docs/test-cases/US-04-mrizka-zacatku.md (TC-04-21, TC-04-22, TC-04-23).
import { TEST_SERVICE } from '../../data/booking-data';
import { ALL_STARTS_60 } from '../../data/offer-times';
import { GridClient } from '../../pages/booking-grid';
import type { TestBookings } from '../../support/bookings';
import { newClient } from '../../support/clients';
import { expect, test } from '../../support/fixtures';
import { prepareGapDays, setOwnerPhone } from '../../support/gaps';
import { gridDays } from '../../support/grid';
import { uniqueName } from '../../support/services';

// The one row of a client that was accepted: pending, at the studio, the day, the start and the end in Prague time.
async function expectSavedRow(bookings: TestBookings, client: { name: string }, expected: { isoDay: string; from: string; to: string }) {
  const rows = await bookings.findByCustomerName(client.name);
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ status: 'pending', location: 'studio', startsOnDay: expected.isoDay, startsAtTime: expected.from, endsAtTime: expected.to });
  return rows[0];
}

// TC-04-21
// US-04/AK8: Když je interval začátků 30 minut a den začíná v 9:00, pak se nabízí 9:00 a 9:30; čas 9:15 se nenabízí a odeslání na 9:15 neprojde.
// (zdroj: R-03, R-03/AK1) Tady nabídka a odeslání na 9:30.
test(
  'with the interval 30 from 09:00 the offer holds 09:00 and 09:30 and nothing between them, and 09:30 is saved',
  { tag: ['@US-04', '@US-04/AK8', '@R-03/AK1', '@TC-04-21'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const { noon, dayD } = gridDays();
    await prepareGapDays(db, testSettings, [dayD]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const client = newClient(testBookings);
    await serverClock.set(noon);
    const grid = new GridClient(page, testBookings, ownerPhone);

    // Steps 1 and 2: the 15 starts of the grid from 09:00, none of them a quarter of an hour
    const times = await grid.showOffer(service.name, dayD.iso);
    expect(times).toEqual([...ALL_STARTS_60]);
    expect(times).toContain('09:30');
    expect(times).not.toContain('09:15');
    expect(times).not.toContain('09:45');
    await grid.expectOfferFor(dayD.iso);

    // Steps 3 and 4: 09:30 is saved for 60 minutes
    await grid.fill('09:30', client, dayD.iso);
    const reply = await grid.send();
    expect(reply.status).toBe(200);
    await grid.expectConfirmed(reply, client);
    await expectSavedRow(testBookings, client, { isoDay: dayD.iso, from: '09:30', to: '10:30' });
  },
);

// TC-04-22
// US-04/AK8: Když je interval začátků 30 minut a den začíná v 9:00, pak se nabízí 9:00 a 9:30; čas 9:15 se nenabízí a odeslání na 9:15 neprojde.
// (zdroj: R-03, R-03/AK1) Tady odeslání na 9:15 a kontrolní větev na 9:30.
test(
  'a send for 09:15 with the grid from 09:00 is refused and saves nothing, 09:30 is saved',
  { tag: ['@US-04', '@US-04/AK8', '@R-03/AK1', '@TC-04-22'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const { noon, dayD } = gridDays();
    await prepareGapDays(db, testSettings, [dayD]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const clientA = newClient(testBookings);
    const clientB = newClient(testBookings);
    await serverClock.set(noon);
    const grid = new GridClient(page, testBookings, ownerPhone);

    // Steps 1 to 4: 09:15 is added to the group of times and sent; the server refuses it and nothing is stored
    await grid.showOffer(service.name, dayD.iso);
    await grid.fill('09:15', clientA, dayD.iso, { forged: true });
    const refused = await grid.send();
    expect(refused.status).toBe(200);
    expect(await testBookings.findByCustomerName(clientA.name)).toEqual([]);
    await grid.expectRefused(refused, 'NOT_ON_GRID');

    // Step 5: a new page does not offer 09:15
    const times = await grid.showOffer(service.name, dayD.iso);
    expect(times).not.toContain('09:15');

    // Steps 6 and 7: the same day on the grid, 09:30, is saved
    await grid.fill('09:30', clientB, dayD.iso);
    const accepted = await grid.send();
    expect(accepted.status).toBe(200);
    await grid.expectConfirmed(accepted, clientB);
    await expectSavedRow(testBookings, clientB, { isoDay: dayD.iso, from: '09:30', to: '10:30' });
  },
);

// TC-04-23
// US-04/AK8: Když je interval začátků 30 minut a den začíná v 9:00, pak se nabízí 9:00 a 9:30; čas 9:15 se nenabízí a odeslání na 9:15 neprojde.
// (zdroj: R-03, R-03/AK1) Tady hranice o minutu na obě strany od 9:30.
test(
  'times one minute beside the grid (09:29 and 09:31) are refused and save nothing, 09:30 is saved',
  { tag: ['@US-04', '@US-04/AK8', '@R-03/AK1', '@TC-04-23'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const { noon, dayD } = gridDays();
    await prepareGapDays(db, testSettings, [dayD]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    await serverClock.set(noon);
    const grid = new GridClient(page, testBookings, ownerPhone);

    // Steps 1 to 4: 09:29 and 09:31 are refused, each from a new page, and nothing is stored
    for (const time of ['09:29', '09:31']) {
      const client = newClient(testBookings);
      await grid.showOffer(service.name, dayD.iso);
      await grid.fill(time, client, dayD.iso, { forged: true });
      const refused = await grid.send();
      expect(refused.status).toBe(200);
      expect(await testBookings.findByCustomerName(client.name)).toEqual([]);
      await grid.expectRefused(refused, 'NOT_ON_GRID');
    }

    // Step 5: 09:30 is saved
    const clientC = newClient(testBookings);
    await grid.showOffer(service.name, dayD.iso);
    await grid.fill('09:30', clientC, dayD.iso);
    const accepted = await grid.send();
    expect(accepted.status).toBe(200);
    await grid.expectConfirmed(accepted, clientC);
    await expectSavedRow(testBookings, clientC, { isoDay: dayD.iso, from: '09:30', to: '10:30' });
  },
);
