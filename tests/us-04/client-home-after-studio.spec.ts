// US-04 AK4: after a massage at the studio the pause for the way applies also to a massage at the client's home: with the pause
// 30 minutes, a start at 10:00 after a massage 09:00-10:00 at the studio is refused and 10:30 is accepted.
// Test cases: docs/test-cases/US-04-mezery-mezi-masazemi.md (TC-04-07, TC-04-08, TC-04-18).
import { TEST_SERVICE } from '../../data/booking-data';
import { gridRange } from '../../data/gap-times';
import { CLIENT_HOME, GapClient } from '../../pages/booking-gaps';
import { newClient } from '../../support/clients';
import { gapDays, prepareGapDays, setOwnerPhone, writeNeighbour } from '../../support/gaps';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// TC-04-07
// US-04/AK4: Když je pauza na přesun 30 minut a existuje 60minutová masáž u nás 9:00–10:00, pak masáž u klienta začínající v 10:00
// neprojde (chybí pauza) a v 10:30 projde. (zdroj: R-02/AK3) Tady část o nabídce a o závislosti na nastavené pauze.
test(
  'at the client the offer after a massage at the studio follows the pause for the way that is set',
  { tag: ['@US-04', '@US-04/AK4', '@R-02/AK3', '@TC-04-07'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    const { dayD } = gapDays();
    await prepareGapDays(db, testSettings, [dayD], { travelPauseMinutes: 30, homePauseMinutes: 0 });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const neighbour = await writeNeighbour(testBookings, service, { isoDay: dayD.iso, from: '09:00', to: '10:00', location: 'studio', status: 'confirmed' });
    const gap = new GapClient(page, testBookings, ownerPhone);

    // Steps 1 to 3: the pause for the way 30: 10:00 is missing, 10:30 is the first
    const pause30 = await gap.showOffer(CLIENT_HOME, service.name, dayD.iso);
    expect(pause30).toEqual(gridRange('10:30', '16:00'));

    // Step 4: the pause 0, a new load of the page: 10:00 is offered
    await testSettings.useRules({ travelPauseMinutes: 0, homePauseMinutes: 0 });
    const pause0 = await gap.showOffer(CLIENT_HOME, service.name, dayD.iso);
    expect(pause0).toEqual(gridRange('10:00', '16:00'));

    // Step 5: the pause 60, a new load of the page: 10:30 is missing too, 11:00 is the first
    await testSettings.useRules({ travelPauseMinutes: 60, homePauseMinutes: 0 });
    const pause60 = await gap.showOffer(CLIENT_HOME, service.name, dayD.iso);
    expect(pause60).toEqual(gridRange('11:00', '16:00'));

    // The neighbour is a confirmed booking at the studio and did not change
    expect(await testBookings.stateOf(neighbour.id)).toEqual({ status: 'confirmed', startsAtTime: '09:00', endsAtTime: '10:00' });
  },
);

// TC-04-08
// US-04/AK4: Když je pauza na přesun 30 minut a existuje 60minutová masáž u nás 9:00–10:00, pak masáž u klienta začínající v 10:00
// neprojde (chybí pauza) a v 10:30 projde. (zdroj: R-02/AK3) Tady část o odeslání.
test(
  'at the client a send for 10:00 after a massage at the studio is refused and 10:30 is saved',
  { tag: ['@US-04', '@US-04/AK4', '@R-02/AK3', '@TC-04-08'] },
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
    const emptyDay = await gap.showOffer(CLIENT_HOME, service.name, dayD.iso);
    expect(emptyDay).toContain('10:00');
    await gap.chooseTime('10:00');

    // Step 2: meanwhile a confirmed massage at the studio 09:00-10:00 is written
    const neighbour = await writeNeighbour(testBookings, service, { isoDay: dayD.iso, from: '09:00', to: '10:00', location: 'studio', status: 'confirmed' });

    // Steps 3 and 4: the stale offer is sent and refused, nothing is stored
    await gap.fillClient(staleClient);
    const staleAnswer = await gap.send();
    expect(await testBookings.findByCustomerName(staleClient.name)).toHaveLength(0);
    await gap.expectRefused(staleAnswer);

    // Steps 5 to 7: the new offer lacks 10:00 and holds 10:30; a forged 10:00 is refused as well
    const times = await gap.showOffer(CLIENT_HOME, service.name, dayD.iso);
    expect(times).not.toContain('10:00');
    expect(times).toContain('10:30');
    await gap.fill('10:00', forgedClient, { forged: true });
    const forgedAnswer = await gap.send();
    expect(await testBookings.findByCustomerName(forgedClient.name)).toHaveLength(0);
    await gap.expectRefused(forgedAnswer);

    // Steps 8 and 9: 10:30 is saved, the neighbour is the only foreign booking of the day
    expect(await gap.showOffer(CLIENT_HOME, service.name, dayD.iso)).toContain('10:30');
    await gap.fill('10:30', goodClient);
    await gap.send();
    await gap.expectSaved(goodClient, { isoDay: dayD.iso, from: '10:30', to: '11:30' });
    expect(await testBookings.stateOf(neighbour.id)).toEqual({ status: 'confirmed', startsAtTime: '09:00', endsAtTime: '10:00' });
    expect(await testBookings.countOpenStartingAt(dayD.iso, '09:00')).toBe(1);
  },
);

// TC-04-18
// US-04/AK4: Když je pauza na přesun 30 minut a existuje 60minutová masáž u nás 9:00–10:00, pak masáž u klienta začínající v 10:00
// neprojde (chybí pauza) a v 10:30 projde. (zdroj: R-02/AK3) Tady pauza u nás 15: u smíšené dvojice platí pauza na přesun, ne součet ani menší.
test(
  'a pair with one massage at the client needs the pause for the way, neither the sum with the pause at the studio nor the smaller one',
  { tag: ['@US-04', '@US-04/AK4', '@R-02/AK3', '@TC-04-18', '@core'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    const { dayD, dayD2 } = gapDays();
    await prepareGapDays(db, testSettings, [dayD, dayD2], { travelPauseMinutes: 30, homePauseMinutes: 15 });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    await writeNeighbour(testBookings, service, { isoDay: dayD.iso, from: '09:00', to: '10:00', location: 'studio' });
    await writeNeighbour(testBookings, service, { isoDay: dayD2.iso, from: '09:00', to: '10:01', location: 'studio' });
    const clientD = newClient(testBookings);
    const clientD2 = newClient(testBookings);
    const gap = new GapClient(page, testBookings, ownerPhone);

    // Steps 2 to 5: day D, a gap of 30 minutes: 10:30 is offered and saved (the sum 45 would refuse it)
    const timesD = await gap.showOffer(CLIENT_HOME, service.name, dayD.iso);
    expect(timesD).toEqual(gridRange('10:30', '16:00'));
    await gap.fill('10:30', clientD);
    await gap.send();
    await gap.expectSaved(clientD, { isoDay: dayD.iso, from: '10:30', to: '11:30' });

    // Steps 6 to 8: day D2, a gap of 29 minutes: 10:30 is not offered and a forged 10:30 is refused (the smaller pause 15 would pass it)
    const timesD2 = await gap.showOffer(CLIENT_HOME, service.name, dayD2.iso);
    expect(timesD2).toEqual(gridRange('11:00', '16:00'));
    await gap.fill('10:30', clientD2, { forged: true });
    const answer = await gap.send();
    expect(await testBookings.findByCustomerName(clientD2.name)).toHaveLength(0);
    await gap.expectRefused(answer);
  },
);
