// US-04 AK2: with a massage at the client's home and the pause for the way 30 minutes, a gap of 29 minutes is refused and a gap
// of 30 minutes is accepted; the two cases differ only by that one minute (the new start stays on the grid).
// Test cases: docs/test-cases/US-04-mezery-mezi-masazemi.md (TC-04-03, TC-04-04).
import { TEST_SERVICE, VALID_ADDRESS } from '../../data/booking-data';
import { gridRange } from '../../data/gap-times';
import { CLIENT_HOME, GapClient } from '../../pages/booking-gaps';
import { foreignClient, newClient } from '../../support/clients';
import { gapDays, prepareGapDays, setOwnerPhone } from '../../support/gaps';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// TC-04-03
// US-04/AK2: Když je aspoň jedna masáž u klienta a pauza na přesun je 30 minut, pak nový začátek zůstává v mřížce začátků a liší se jen
// konec sousední rezervace: mezera 29 minut neprojde a mezera 30 minut projde. (zdroj: R-02/AK2)
// Tady soused u klienta před novou masáží u klienta: konec 10:01 (mezera 29 minut), pak 10:00 (mezera 30 minut), nový začátek 10:30.
test(
  'a gap of 29 minutes after a neighbour at the client is refused and a gap of 30 minutes is accepted',
  { tag: ['@US-04', '@US-04/AK2', '@R-02/AK2', '@TC-04-03', '@core'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    const { dayD } = gapDays();
    await prepareGapDays(db, testSettings, [dayD], { travelPauseMinutes: 30 });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const shortGap = foreignClient();
    const fullGap = foreignClient();
    const refusedClient = newClient(testBookings);
    const acceptedClient = newClient(testBookings);
    const neighbour = (customer: { name: string; phone: string }, to: string) =>
      testBookings.insertOccupying({
        service,
        isoDay: dayD.iso,
        from: '09:00',
        to,
        status: 'pending',
        location: 'client_home',
        address: VALID_ADDRESS,
        customerName: customer.name,
        customerPhone: customer.phone,
      });
    await neighbour(shortGap, '10:01');
    const gap = new GapClient(page, testBookings, ownerPhone);

    // Steps 1 and 2: with the neighbour until 10:01 the start 10:30 is not offered
    const before = await gap.showOffer(CLIENT_HOME, service.name, dayD.iso);
    expect(before).toEqual(gridRange('11:00', '16:00'));

    // Steps 3 and 4: 10:30 is sent anyway and refused, nothing is stored
    await gap.fill('10:30', refusedClient, { forged: true });
    const refusal = await gap.send();
    expect(await testBookings.findByCustomerName(refusedClient.name)).toHaveLength(0);
    await gap.expectRefused(refusal);

    // Step 5: the neighbour is written again with the end one minute earlier, nothing else changes
    await testBookings.removeByCustomerName(shortGap.name);
    const fullId = await neighbour(fullGap, '10:00');

    // Steps 6 to 8: now 10:30 is offered and saved
    const after = await gap.showOffer(CLIENT_HOME, service.name, dayD.iso);
    expect(after).toEqual(gridRange('10:30', '16:00'));
    await gap.fill('10:30', acceptedClient);
    await gap.send();
    await gap.expectSaved(acceptedClient, { isoDay: dayD.iso, from: '10:30', to: '11:30' });
    expect(await testBookings.findByCustomerName(shortGap.name)).toHaveLength(0);
    expect(await testBookings.stateOf(fullId)).toEqual({ status: 'pending', startsAtTime: '09:00', endsAtTime: '10:00' });
  },
);

// TC-04-04
// US-04/AK2: Když je aspoň jedna masáž u klienta a pauza na přesun je 30 minut, pak nový začátek zůstává v mřížce začátků a liší se jen
// konec sousední rezervace: mezera 29 minut neprojde a mezera 30 minut projde. (zdroj: R-02/AK2)
// Tady soused u nás po nové masáži u klienta: začátek 11:59 (mezera 29 minut), pak 12:00 (mezera 30 minut), nový začátek 10:30.
test(
  'a gap of 29 minutes before a following neighbour at the studio is refused and a gap of 30 minutes is accepted',
  { tag: ['@US-04', '@US-04/AK2', '@R-02/AK2', '@TC-04-04', '@core'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    const { dayD } = gapDays();
    await prepareGapDays(db, testSettings, [dayD], { travelPauseMinutes: 30 });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const shortGap = foreignClient();
    const fullGap = foreignClient();
    const refusedClient = newClient(testBookings);
    const acceptedClient = newClient(testBookings);
    const neighbour = (customer: { name: string; phone: string }, from: string, to: string) =>
      testBookings.insertOccupying({
        service,
        isoDay: dayD.iso,
        from,
        to,
        status: 'pending',
        location: 'studio',
        address: null,
        customerName: customer.name,
        customerPhone: customer.phone,
      });
    await neighbour(shortGap, '11:59', '12:59');
    const gap = new GapClient(page, testBookings, ownerPhone);

    // Steps 1 and 2: with the neighbour from 11:59 the start 10:30 is not offered
    const before = await gap.showOffer(CLIENT_HOME, service.name, dayD.iso);
    expect(before).toEqual([...gridRange('09:00', '10:00'), ...gridRange('13:30', '16:00')]);

    // Steps 3 and 4: 10:30 is sent anyway and refused, nothing is stored
    await gap.fill('10:30', refusedClient, { forged: true });
    const refusal = await gap.send();
    expect(await testBookings.findByCustomerName(refusedClient.name)).toHaveLength(0);
    await gap.expectRefused(refusal);

    // Step 5: the neighbour is written again one minute later, nothing else changes
    await testBookings.removeByCustomerName(shortGap.name);
    await neighbour(fullGap, '12:00', '13:00');

    // Steps 6 to 8: now 10:30 is offered and saved
    const after = await gap.showOffer(CLIENT_HOME, service.name, dayD.iso);
    expect(after).toEqual([...gridRange('09:00', '10:30'), ...gridRange('13:30', '16:00')]);
    await gap.fill('10:30', acceptedClient);
    await gap.send();
    await gap.expectSaved(acceptedClient, { isoDay: dayD.iso, from: '10:30', to: '11:30' });
  },
);
