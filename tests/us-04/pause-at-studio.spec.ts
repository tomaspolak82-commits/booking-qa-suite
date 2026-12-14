// US-04 AK6: with the pause at the studio 15 minutes and the interval 30, after a massage 09:00-10:00 at the studio the next one at
// the studio is not offered from 10:00 and is not accepted for 10:00; from 10:30 it is. The pause is the stored value (15), not the
// interval and not the pause for the way, and it applies before a following massage as well.
// Test cases: docs/test-cases/US-04-mezery-mezi-masazemi.md (TC-04-10, TC-04-11, TC-04-12, TC-04-17).
import { TEST_SERVICE } from '../../data/booking-data';
import { gridRange } from '../../data/gap-times';
import { GapClient, STUDIO } from '../../pages/booking-gaps';
import { newClient } from '../../support/clients';
import { gapDays, pausesInDatabase, prepareGapDays, setOwnerPhone, writeNeighbour } from '../../support/gaps';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// TC-04-10
// US-04/AK6: Když je pauza u nás 15 minut a interval 30, pak se po masáži u nás 9:00–10:00 další masáž u nás od 10:00 nenabídne a
// odeslání neprojde; od 10:30 projde. (zdroj: R-02/AK6) Tady část o nabídce.
test(
  'with the pause at the studio 15 minutes, 10:00 is not offered after a massage 09:00-10:00 at the studio and 10:30 is',
  { tag: ['@US-04', '@US-04/AK6', '@R-02/AK6', '@TC-04-10'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    const { dayD } = gapDays();
    await prepareGapDays(db, testSettings, [dayD], { travelPauseMinutes: 30, homePauseMinutes: 15 });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    await writeNeighbour(testBookings, service, { isoDay: dayD.iso, from: '09:00', to: '10:00', location: 'studio' });
    const gap = new GapClient(page, testBookings, ownerPhone);

    // Steps 2 and 3: the grid is 30 minutes, so 10:15 does not exist and the first offered start is 10:30
    const times = await gap.showOffer(STUDIO, service.name, dayD.iso);
    expect(times).toEqual(gridRange('10:30', '16:00'));
    expect(times).not.toContain('10:00');

    // The cause is the stored pause
    expect((await pausesInDatabase(db)).homePauseMinutes).toBe(15);
  },
);

// TC-04-11
// US-04/AK6: Když je pauza u nás 15 minut a interval 30, pak se po masáži u nás 9:00–10:00 další masáž u nás od 10:00 nenabídne a
// odeslání neprojde; od 10:30 projde. (zdroj: R-02/AK6) Tady část o odeslání.
test(
  'with the pause at the studio 15 minutes a send for 10:00 after a massage at the studio is refused and 10:30 is saved',
  { tag: ['@US-04', '@US-04/AK6', '@R-02/AK6', '@TC-04-11'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    const { dayD } = gapDays();
    await prepareGapDays(db, testSettings, [dayD], { travelPauseMinutes: 30, homePauseMinutes: 15 });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const staleClient = newClient(testBookings);
    const forgedClient = newClient(testBookings);
    const goodClient = newClient(testBookings);
    const gap = new GapClient(page, testBookings, ownerPhone);

    // Step 2: on an empty day 10:00 is offered, the client chooses it
    const emptyDay = await gap.showOffer(STUDIO, service.name, dayD.iso);
    expect(emptyDay).toContain('10:00');
    await gap.chooseTime('10:00');

    // Step 3: meanwhile a massage at the studio 09:00-10:00 is written
    const neighbour = await writeNeighbour(testBookings, service, { isoDay: dayD.iso, from: '09:00', to: '10:00', location: 'studio' });

    // Steps 4 and 5: the stale offer is sent and refused, nothing is stored
    await gap.fillClient(staleClient);
    const staleAnswer = await gap.send();
    expect(await testBookings.findByCustomerName(staleClient.name)).toHaveLength(0);
    await gap.expectRefused(staleAnswer);

    // Steps 6 to 8: the new offer lacks 10:00 and holds 10:30; a forged 10:00 is refused as well
    const times = await gap.showOffer(STUDIO, service.name, dayD.iso);
    expect(times).not.toContain('10:00');
    expect(times).toContain('10:30');
    await gap.fill('10:00', forgedClient, { forged: true });
    const forgedAnswer = await gap.send();
    expect(await testBookings.findByCustomerName(forgedClient.name)).toHaveLength(0);
    await gap.expectRefused(forgedAnswer);

    // Steps 9 and 10: 10:30 is saved, the neighbour is the only foreign booking of the day
    expect(await gap.showOffer(STUDIO, service.name, dayD.iso)).toContain('10:30');
    await gap.fill('10:30', goodClient);
    await gap.send();
    await gap.expectSaved(goodClient, { isoDay: dayD.iso, from: '10:30', to: '11:30' });
    expect(await testBookings.stateOf(neighbour.id)).toEqual({ status: 'pending', startsAtTime: '09:00', endsAtTime: '10:00' });
    expect(await testBookings.countOpenStartingAt(dayD.iso, '09:00')).toBe(1);
  },
);

// TC-04-12
// US-04/AK6: Když je pauza u nás 15 minut a interval 30, pak se po masáži u nás 9:00–10:00 další masáž u nás od 10:00 nenabídne a
// odeslání neprojde; od 10:30 projde. (zdroj: R-02/AK6) Tady hranice: mezera 15 minut projde, 14 minut ne.
test(
  'with the pause at the studio 15 minutes a gap of 15 minutes is accepted and a gap of 14 minutes is refused',
  { tag: ['@US-04', '@US-04/AK6', '@R-02/AK6', '@TC-04-12', '@core'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    const { dayD, dayD2 } = gapDays();
    await prepareGapDays(db, testSettings, [dayD, dayD2], { travelPauseMinutes: 30, homePauseMinutes: 15 });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    await writeNeighbour(testBookings, service, { isoDay: dayD.iso, from: '09:00', to: '09:45', location: 'studio' });
    await writeNeighbour(testBookings, service, { isoDay: dayD2.iso, from: '09:00', to: '09:46', location: 'studio' });
    const clientD = newClient(testBookings);
    const forgedClient = newClient(testBookings);
    const clientD2 = newClient(testBookings);
    const gap = new GapClient(page, testBookings, ownerPhone);

    // Steps 2 to 5: day D, a gap of 15 minutes: 10:00 is offered and saved
    const timesD = await gap.showOffer(STUDIO, service.name, dayD.iso);
    expect(timesD).toEqual(gridRange('10:00', '16:00'));
    await gap.fill('10:00', clientD);
    await gap.send();
    await gap.expectSaved(clientD, { isoDay: dayD.iso, from: '10:00', to: '11:00' });

    // Steps 6 to 8: day D2, a gap of 14 minutes: 10:00 is not offered and a forged 10:00 is refused
    const timesD2 = await gap.showOffer(STUDIO, service.name, dayD2.iso);
    expect(timesD2).toEqual(gridRange('10:30', '16:00'));
    await gap.fill('10:00', forgedClient, { forged: true });
    const forgedAnswer = await gap.send();
    expect(await testBookings.findByCustomerName(forgedClient.name)).toHaveLength(0);
    await gap.expectRefused(forgedAnswer);

    // Steps 9 and 10: 10:30 of day D2 is saved
    expect(await gap.showOffer(STUDIO, service.name, dayD2.iso)).toContain('10:30');
    await gap.fill('10:30', clientD2);
    await gap.send();
    await gap.expectSaved(clientD2, { isoDay: dayD2.iso, from: '10:30', to: '11:30' });
  },
);

// TC-04-17
// US-04/AK6: Když je pauza u nás 15 minut a interval 30, pak se po masáži u nás 9:00–10:00 další masáž u nás od 10:00 nenabídne a
// odeslání neprojde; od 10:30 projde. (zdroj: R-02/AK6) Tady pauza před následující rezervací: mezera 14 minut neprojde, 15 minut projde.
test(
  'with the pause at the studio 15 minutes the pause applies before a following massage as well',
  { tag: ['@US-04', '@US-04/AK6', '@R-02/AK6', '@TC-04-17'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    const { dayD, dayD2 } = gapDays();
    await prepareGapDays(db, testSettings, [dayD, dayD2], { travelPauseMinutes: 30, homePauseMinutes: 15 });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    await writeNeighbour(testBookings, service, { isoDay: dayD.iso, from: '11:14', to: '12:14', location: 'studio' });
    await writeNeighbour(testBookings, service, { isoDay: dayD2.iso, from: '11:15', to: '12:15', location: 'studio' });
    const forgedClient = newClient(testBookings);
    const clientD2 = newClient(testBookings);
    const gap = new GapClient(page, testBookings, ownerPhone);

    // Steps 2 to 5: day D, a gap of 14 minutes before the neighbour: 10:00 is not offered and a forged 10:00 is refused
    const timesD = await gap.showOffer(STUDIO, service.name, dayD.iso);
    expect(timesD).toEqual(['09:00', '09:30', ...gridRange('12:30', '16:00')]);
    await gap.fill('10:00', forgedClient, { forged: true });
    const answer = await gap.send();
    expect(await testBookings.findByCustomerName(forgedClient.name)).toHaveLength(0);
    await gap.expectRefused(answer);

    // Steps 6 to 8: day D2, a gap of 15 minutes: 10:00 is offered and saved
    const timesD2 = await gap.showOffer(STUDIO, service.name, dayD2.iso);
    expect(timesD2).toEqual(['09:00', '09:30', '10:00', ...gridRange('12:30', '16:00')]);
    await gap.fill('10:00', clientD2);
    await gap.send();
    await gap.expectSaved(clientD2, { isoDay: dayD2.iso, from: '10:00', to: '11:00' });
  },
);
