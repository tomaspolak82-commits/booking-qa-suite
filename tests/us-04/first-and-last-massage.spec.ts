// US-04 AK5: before the first and after the last massage of a day no gap is needed: a massage at the client's home may start at the
// opening and end at the closing, and across midnight no pause is counted between two days.
// Test cases: docs/test-cases/US-04-mezery-mezi-masazemi.md (TC-04-09, TC-04-15, TC-04-16).
import { TEST_SERVICE } from '../../data/booking-data';
import { ALL_STARTS_60_ROUND_THE_CLOCK, gridRange } from '../../data/gap-times';
import { ALL_STARTS_60 } from '../../data/offer-times';
import { CLIENT_HOME, GapClient } from '../../pages/booking-gaps';
import { newClient } from '../../support/clients';
import { dayFromToday, pragueInstant } from '../../support/dates';
import { gapDays, prepareGapDays, prepareRoundTheClockDays, setOwnerPhone, writeNeighbour } from '../../support/gaps';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// TC-04-09
// US-04/AK5: Když je masáž u klienta hned na začátku a hned na konci pracovní doby, pak projde, protože před první a po poslední masáži
// dne se mezera nevyžaduje. (zdroj: R-02/AK4)
test(
  'a massage at the client right at the opening and one right at the closing are both saved',
  { tag: ['@US-04', '@US-04/AK5', '@R-02/AK4', '@TC-04-09'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    const { dayD } = gapDays();
    await prepareGapDays(db, testSettings, [dayD], { travelPauseMinutes: 30, homePauseMinutes: 0 });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const clientA = newClient(testBookings);
    const clientB = newClient(testBookings);
    const gap = new GapClient(page, testBookings, ownerPhone);

    // Step 1: an empty day offers all 15 starts, the first and the last too
    const emptyDay = await gap.showOffer(CLIENT_HOME, service.name, dayD.iso);
    expect(emptyDay).toEqual([...ALL_STARTS_60]);

    // Steps 2 and 3: the first massage of the day at the opening is saved
    await gap.fill('09:00', clientA);
    await gap.send();
    const savedA = await gap.expectSaved(clientA, { isoDay: dayD.iso, from: '09:00', to: '10:00' });

    // Step 4: after it the pause for the way 30 applies, 10:30 is the first start
    const afterA = await gap.showOffer(CLIENT_HOME, service.name, dayD.iso);
    expect(afterA).toEqual(gridRange('10:30', '16:00'));

    // Steps 5 and 6: the last massage of the day ends exactly at the closing and is saved; the row of A is unchanged
    await gap.fill('16:00', clientB);
    await gap.send();
    await gap.expectSaved(clientB, { isoDay: dayD.iso, from: '16:00', to: '17:00' });
    expect(await testBookings.findByCustomerName(clientA.name)).toEqual([savedA]);
  },
);

// TC-04-15
// US-04/AK5: Když je masáž u klienta hned na začátku a hned na konci pracovní doby, pak projde, protože před první a po poslední masáži
// dne se mezera nevyžaduje. (zdroj: R-02/AK4) Tady přes půlnoc: soused u klienta končí ve 24:00 dne D, nová masáž u klienta začíná v 0:00 dne D+1.
test(
  'a massage at the client starting at 00:00 is saved although the neighbour at the client ended at 24:00 the day before',
  { tag: ['@US-04', '@US-04/AK5', '@R-02/AK4', '@TC-04-15'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const today = dayFromToday(0);
    const dayD = dayFromToday(2);
    const dayNext = dayFromToday(3);
    await prepareRoundTheClockDays(db, testSettings, dayD, dayNext, { travelPauseMinutes: 30, homePauseMinutes: 0 });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const client = newClient(testBookings);

    // Step 1: the clock of the server at noon of today, the neighbour at the client 23:00-24:00 of day D
    await serverClock.set(pragueInstant(today.iso, '12:00'));
    const neighbour = await writeNeighbour(testBookings, service, { isoDay: dayD.iso, from: '23:00', to: '24:00', location: 'client_home' });
    const gap = new GapClient(page, testBookings, ownerPhone);

    // Steps 2 and 3: the next day offers all 47 starts, 00:00 and 00:30 too
    const times = await gap.showOffer(CLIENT_HOME, service.name, dayNext.iso);
    expect(times).toEqual([...ALL_STARTS_60_ROUND_THE_CLOCK]);
    expect(times).toContain('00:00');
    expect(times).toContain('00:30');

    // Steps 4 and 5: 00:00 is saved; the end of the neighbour is the very instant the new booking starts
    await gap.fill('00:00', client);
    await gap.send();
    const saved = await gap.expectSaved(client, { isoDay: dayNext.iso, from: '00:00', to: '01:00' });
    const neighbourInstants = await testBookings.instantsOf(neighbour.id);
    const savedInstants = await testBookings.instantsOf(saved.id);
    expect(neighbourInstants.endsAtMs).toBe(savedInstants.startsAtMs);
  },
);

// TC-04-16
// US-04/AK5: Když je masáž u klienta hned na začátku a hned na konci pracovní doby, pak projde, protože před první a po poslední masáži
// dne se mezera nevyžaduje. (zdroj: R-02/AK4) Tady přes půlnoc: nová masáž u klienta končí ve 24:00 dne D, soused u klienta začíná v 0:00 dne D+1.
test(
  'a massage at the client ending at 24:00 is saved although the neighbour at the client starts at 00:00 the next day',
  { tag: ['@US-04', '@US-04/AK5', '@R-02/AK4', '@TC-04-16'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const today = dayFromToday(0);
    const dayD = dayFromToday(2);
    const dayNext = dayFromToday(3);
    await prepareRoundTheClockDays(db, testSettings, dayD, dayNext, { travelPauseMinutes: 30, homePauseMinutes: 0 });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const client = newClient(testBookings);

    // Step 1: the clock of the server at noon of today, the neighbour at the client 00:00-01:00 of the day after D
    await serverClock.set(pragueInstant(today.iso, '12:00'));
    const neighbour = await writeNeighbour(testBookings, service, { isoDay: dayNext.iso, from: '00:00', to: '01:00', location: 'client_home' });
    const gap = new GapClient(page, testBookings, ownerPhone);

    // Steps 2 and 3: day D offers all 47 starts, 23:00 too
    const times = await gap.showOffer(CLIENT_HOME, service.name, dayD.iso);
    expect(times).toEqual([...ALL_STARTS_60_ROUND_THE_CLOCK]);
    expect(times).toContain('23:00');

    // Steps 4 and 5: 23:00 is saved; it ends at midnight (00:00 of the next day in Prague time), the very instant the neighbour starts
    await gap.fill('23:00', client);
    await gap.send();
    const saved = await gap.expectSaved(client, { isoDay: dayD.iso, from: '23:00', to: '00:00' });
    const neighbourInstants = await testBookings.instantsOf(neighbour.id);
    const savedInstants = await testBookings.instantsOf(saved.id);
    expect(savedInstants.endsAtMs).toBe(neighbourInstants.startsAtMs);
  },
);
