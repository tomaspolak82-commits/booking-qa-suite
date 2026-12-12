// US-04 AK3: after a massage at the client's home the pause for the way applies also to a massage at the studio: with the pause
// 30 minutes, a start at 10:00 after a massage 09:00-10:00 at the client is refused and 10:30 is accepted.
// Test cases: docs/test-cases/US-04-mezery-mezi-masazemi.md (TC-04-05, TC-04-06, TC-04-19).
import { TEST_SERVICE } from '../../data/booking-data';
import { gridRange } from '../../data/gap-times';
import { GapClient, STUDIO } from '../../pages/booking-gaps';
import { newClient } from '../../support/clients';
import { gapDays, prepareGapDays, setOwnerPhone, writeNeighbour } from '../../support/gaps';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// TC-04-05
// US-04/AK3: Když je pauza na přesun 30 minut a existuje 60minutová masáž u klienta 9:00–10:00, pak masáž u nás začínající v 10:00
// neprojde (chybí pauza) a v 10:30 projde. (zdroj: R-02/AK3) Tady část o nabídce.
test(
  'at the studio the offer after a massage at the client starts with the pause for the way, after a massage at the studio without it',
  { tag: ['@US-04', '@US-04/AK3', '@R-02/AK3', '@TC-04-05'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    const { dayD, dayD2 } = gapDays();
    await prepareGapDays(db, testSettings, [dayD, dayD2], { travelPauseMinutes: 30, homePauseMinutes: 0 });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const atClient = await writeNeighbour(testBookings, service, { isoDay: dayD.iso, from: '09:00', to: '10:00', location: 'client_home' });
    const atStudio = await writeNeighbour(testBookings, service, { isoDay: dayD2.iso, from: '09:00', to: '10:00', location: 'studio' });
    const gap = new GapClient(page, testBookings, ownerPhone);

    // Steps 1 and 2: day D, the neighbour is at the client: 10:00 is missing, 10:30 is the first
    const afterClient = await gap.showOffer(STUDIO, service.name, dayD.iso);
    expect(afterClient).toEqual(gridRange('10:30', '16:00'));

    // Steps 3 and 4: day D2, the neighbour is at the studio: 10:00 is offered
    const afterStudio = await gap.showOffer(STUDIO, service.name, dayD2.iso);
    expect(afterStudio).toEqual(gridRange('10:00', '16:00'));

    // The days differ only in the place of the neighbour
    expect((await testBookings.findByCustomerName(atClient.customer.name))[0].location).toBe('client_home');
    expect((await testBookings.findByCustomerName(atStudio.customer.name))[0].location).toBe('studio');
  },
);

// TC-04-06
// US-04/AK3: Když je pauza na přesun 30 minut a existuje 60minutová masáž u klienta 9:00–10:00, pak masáž u nás začínající v 10:00
// neprojde (chybí pauza) a v 10:30 projde. (zdroj: R-02/AK3) Tady část o odeslání.
test(
  'at the studio a send for 10:00 after a massage at the client is refused and 10:30 is saved',
  { tag: ['@US-04', '@US-04/AK3', '@R-02/AK3', '@TC-04-06'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    const { dayD } = gapDays();
    await prepareGapDays(db, testSettings, [dayD], { travelPauseMinutes: 30, homePauseMinutes: 0 });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const staleClient = newClient(testBookings);
    const forgedClient = newClient(testBookings);
    const goodClient = newClient(testBookings);
    const gap = new GapClient(page, testBookings, ownerPhone);

    // Step 1: on an empty day 10:00 is offered, the client chooses it
    const emptyDay = await gap.showOffer(STUDIO, service.name, dayD.iso);
    expect(emptyDay).toContain('10:00');
    await gap.chooseTime('10:00');

    // Step 2: meanwhile a massage at the client 09:00-10:00 is written
    const neighbour = await writeNeighbour(testBookings, service, { isoDay: dayD.iso, from: '09:00', to: '10:00', location: 'client_home' });

    // Steps 3 and 4: the stale offer is sent and refused, nothing is stored
    await gap.fillClient(staleClient);
    const staleAnswer = await gap.send();
    expect(await testBookings.findByCustomerName(staleClient.name)).toHaveLength(0);
    await gap.expectRefused(staleAnswer);

    // Steps 5 to 7: the new offer lacks 10:00 and holds 10:30; a forged 10:00 is refused as well
    const times = await gap.showOffer(STUDIO, service.name, dayD.iso);
    expect(times).not.toContain('10:00');
    expect(times).toContain('10:30');
    await gap.fill('10:00', forgedClient, { forged: true });
    const forgedAnswer = await gap.send();
    expect(await testBookings.findByCustomerName(forgedClient.name)).toHaveLength(0);
    await gap.expectRefused(forgedAnswer);

    // Steps 8 and 9: 10:30 is saved, the neighbour is the only foreign booking of the day
    expect(await gap.showOffer(STUDIO, service.name, dayD.iso)).toContain('10:30');
    await gap.fill('10:30', goodClient);
    await gap.send();
    await gap.expectSaved(goodClient, { isoDay: dayD.iso, from: '10:30', to: '11:30' });
    expect(await testBookings.stateOf(neighbour.id)).toEqual({ status: 'pending', startsAtTime: '09:00', endsAtTime: '10:00' });
    expect(await testBookings.countOpenStartingAt(dayD.iso, '09:00')).toBe(1);
  },
);

// TC-04-19
// US-04/AK3: Když je pauza na přesun 30 minut a existuje 60minutová masáž u klienta 9:00–10:00, pak masáž u nás začínající v 10:00
// neprojde (chybí pauza) a v 10:30 projde. (zdroj: R-02/AK3) Tady pauza na přesun 0 a pauza u nás 15: platí ta, která odpovídá dvojici.
test(
  'with the pause for the way 0 and the pause at the studio 15 a pair with one massage at the client needs no gap, a pair at the studio needs 15 minutes',
  { tag: ['@US-04', '@US-04/AK3', '@R-02/AK3', '@TC-04-19'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    const { dayD, dayD2 } = gapDays();
    await prepareGapDays(db, testSettings, [dayD, dayD2], { travelPauseMinutes: 0, homePauseMinutes: 15 });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    await writeNeighbour(testBookings, service, { isoDay: dayD.iso, from: '09:00', to: '10:00', location: 'client_home' });
    await writeNeighbour(testBookings, service, { isoDay: dayD2.iso, from: '09:00', to: '10:00', location: 'studio' });
    const clientD = newClient(testBookings);
    const clientD2 = newClient(testBookings);
    const gap = new GapClient(page, testBookings, ownerPhone);

    // Steps 2 to 5: day D, the neighbour is at the client: the pause for the way 0 applies, 10:00 is offered and saved
    const timesD = await gap.showOffer(STUDIO, service.name, dayD.iso);
    expect(timesD).toEqual(gridRange('10:00', '16:00'));
    await gap.fill('10:00', clientD);
    await gap.send();
    await gap.expectSaved(clientD, { isoDay: dayD.iso, from: '10:00', to: '11:00' });

    // Steps 6 to 8: day D2, both at the studio: the pause at the studio 15 applies, 10:00 is not offered and a forged 10:00 is refused
    const timesD2 = await gap.showOffer(STUDIO, service.name, dayD2.iso);
    expect(timesD2).toEqual(gridRange('10:30', '16:00'));
    await gap.fill('10:00', clientD2, { forged: true });
    const answer = await gap.send();
    expect(await testBookings.findByCustomerName(clientD2.name)).toHaveLength(0);
    await gap.expectRefused(answer);
  },
);
