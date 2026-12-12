// US-04 AK1: two massages at the studio with the pause at the studio 0 need no gap between them.
// Test cases: docs/test-cases/US-04-mezery-mezi-masazemi.md (TC-04-01, TC-04-02).
import { TEST_SERVICE } from '../../data/booking-data';
import { gridRange } from '../../data/gap-times';
import { GapClient, STUDIO } from '../../pages/booking-gaps';
import { foreignClient, newClient } from '../../support/clients';
import { gapDays, prepareGapDays, setOwnerPhone } from '../../support/gaps';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// TC-04-01
// US-04/AK1: Když jsou obě masáže u nás a pauza u nás je 0 (výchozí), pak se po rezervaci 9:00–10:00 nabídne další masáž od 10:00 a
// odeslání na 10:00 projde. (zdroj: R-02, R-02/AK1)
test(
  'after a booking 09:00-10:00 at the studio the next one is offered from 10:00 and is saved',
  { tag: ['@US-04', '@US-04/AK1', '@R-02/AK1', '@TC-04-01'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    const { dayD } = gapDays();
    await prepareGapDays(db, testSettings, [dayD], { homePauseMinutes: 0 });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const clientA = newClient(testBookings);
    const clientB = newClient(testBookings);
    const gap = new GapClient(page, testBookings, ownerPhone);

    // Steps 1 and 2: client A books 09:00 through the form, one pending row 09:00-10:00 at the studio
    await gap.showOffer(STUDIO, service.name, dayD.iso);
    await gap.fill('09:00', clientA);
    await gap.send();
    const savedA = await gap.expectSaved(clientA, { isoDay: dayD.iso, from: '09:00', to: '10:00' });

    // Steps 3 and 4: client B is offered 10:00 and everything after it, and not 09:00 and 09:30
    const times = await gap.showOffer(STUDIO, service.name, dayD.iso);
    expect(times).toEqual(gridRange('10:00', '16:00'));

    // Steps 5 and 6: 10:00 is saved, the row of A is unchanged, both bookings of the day are open
    await gap.fill('10:00', clientB);
    await gap.send();
    const savedB = await gap.expectSaved(clientB, { isoDay: dayD.iso, from: '10:00', to: '11:00' });
    expect(await testBookings.findByCustomerName(clientA.name)).toEqual([savedA]);
    expect([savedA.status, savedB.status]).toEqual(['pending', 'pending']);
  },
);

// TC-04-02
// US-04/AK1: Když jsou obě masáže u nás a pauza u nás je 0 (výchozí), pak se po rezervaci 9:00–10:00 nabídne další masáž od 10:00 a
// odeslání na 10:00 projde. (zdroj: R-02, R-02/AK1) Tady čas přesně mezi dvěma rezervacemi.
test(
  'a time exactly between two bookings at the studio, with no spare minute, is offered and saved',
  { tag: ['@US-04', '@US-04/AK1', '@R-02/AK1', '@TC-04-02'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    const { dayD } = gapDays();
    await prepareGapDays(db, testSettings, [dayD], { homePauseMinutes: 0 });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const first = foreignClient();
    const last = foreignClient();
    const client = newClient(testBookings);
    for (const [neighbour, from, to] of [
      [first, '09:00', '10:00'],
      [last, '11:00', '12:00'],
    ] as const) {
      await testBookings.insertOccupying({
        service,
        isoDay: dayD.iso,
        from,
        to,
        status: 'pending',
        location: 'studio',
        address: null,
        customerName: neighbour.name,
        customerPhone: neighbour.phone,
      });
    }
    const gap = new GapClient(page, testBookings, ownerPhone);

    // Steps 1 and 2: 10:00 is offered (60 minutes between the neighbours), and nothing that overlaps one of them
    const times = await gap.showOffer(STUDIO, service.name, dayD.iso);
    expect(times).toEqual(['10:00', ...gridRange('12:00', '16:00')]);

    // Steps 3 and 4: 10:00 is saved, and the three bookings form a chain without a gap
    await gap.fill('10:00', client);
    await gap.send();
    await gap.expectSaved(client, { isoDay: dayD.iso, from: '10:00', to: '11:00' });
    for (const start of ['09:00', '10:00', '11:00']) expect(await testBookings.countOpenStartingAt(dayD.iso, start)).toBe(1);
  },
);
