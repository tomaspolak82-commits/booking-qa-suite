// US-04 AK7: a block needs no pause around it: with a block from 12:00 a massage at the client's home that ends at 12:00 is
// accepted without a gap before the block (before a booking at the client the pause for the way is needed).
// Test cases: docs/test-cases/US-04-mezery-mezi-masazemi.md (TC-04-13, TC-04-14).
import { TEST_SERVICE } from '../../data/booking-data';
import { gridRange } from '../../data/gap-times';
import { CLIENT_HOME, GapClient } from '../../pages/booking-gaps';
import { newClient } from '../../support/clients';
import { gapDays, prepareGapDays, setOwnerPhone, writeNeighbour } from '../../support/gaps';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// TC-04-13
// US-04/AK7: Když existuje blokace od 12:00, pak masáž u klienta končící ve 12:00 projde bez pauzy před blokací. (zdroj: R-02/AK7)
// Tady část o nabídce; na dni D2 je místo blokace rezervace u klienta jako protějšek.
test(
  'a block from 12:00 leaves 11:00 and 13:00 on offer at the client, a booking at the client from 12:00 does not',
  { tag: ['@US-04', '@US-04/AK7', '@R-02/AK7', '@TC-04-13'] },
  async ({ page, db, testServices, testBookings, testBlocks, testSettings, testContact }) => {
    const { dayD, dayD2 } = gapDays();
    await prepareGapDays(db, testSettings, [dayD, dayD2], { travelPauseMinutes: 30, homePauseMinutes: 0 });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    await testBlocks.insert({ isoDay: dayD.iso, from: '12:00', to: '13:00' });
    await writeNeighbour(testBookings, service, { isoDay: dayD2.iso, from: '12:00', to: '13:00', location: 'client_home' });
    const gap = new GapClient(page, testBookings, ownerPhone);

    // Steps 1 and 2: day D with the block: 11:00 (ends at 12:00) and 13:00 (right after the block) are offered, no pause
    const timesD = await gap.showOffer(CLIENT_HOME, service.name, dayD.iso);
    expect(timesD).toEqual([...gridRange('09:00', '11:00'), ...gridRange('13:00', '16:00')]);

    // Steps 3 and 4: day D2 with a booking at the client in place of the block: the pause for the way is needed on both sides
    const timesD2 = await gap.showOffer(CLIENT_HOME, service.name, dayD2.iso);
    expect(timesD2).toEqual([...gridRange('09:00', '10:30'), ...gridRange('13:30', '16:00')]);

    // The only block of day D is 12:00-13:00
    expect(await testBlocks.onDay(dayD.iso)).toEqual([{ startsOnDay: dayD.iso, from: '12:00', to: '13:00' }]);
  },
);

// TC-04-14
// US-04/AK7: Když existuje blokace od 12:00, pak masáž u klienta končící ve 12:00 projde bez pauzy před blokací. (zdroj: R-02/AK7)
// Tady část o odeslání; na dni D2 je místo blokace rezervace u klienta jako protějšek.
test(
  'a send for 11:00 and one for 13:00 at the client next to a block are saved, a send for 11:00 before a booking at the client is refused',
  { tag: ['@US-04', '@US-04/AK7', '@R-02/AK7', '@TC-04-14'] },
  async ({ page, db, testServices, testBookings, testBlocks, testSettings, testContact }) => {
    const { dayD, dayD2 } = gapDays();
    await prepareGapDays(db, testSettings, [dayD, dayD2], { travelPauseMinutes: 30, homePauseMinutes: 0 });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    await testBlocks.insert({ isoDay: dayD.iso, from: '12:00', to: '13:00' });
    await writeNeighbour(testBookings, service, { isoDay: dayD2.iso, from: '12:00', to: '13:00', location: 'client_home' });
    const clientA = newClient(testBookings);
    const clientB = newClient(testBookings);
    const clientC = newClient(testBookings);
    const gap = new GapClient(page, testBookings, ownerPhone);

    // Steps 1 and 2: 11:00 ends exactly where the block starts and is saved
    expect(await gap.showOffer(CLIENT_HOME, service.name, dayD.iso)).toContain('11:00');
    await gap.fill('11:00', clientA);
    await gap.send();
    await gap.expectSaved(clientA, { isoDay: dayD.iso, from: '11:00', to: '12:00' });

    // Steps 3 and 4: 13:00 starts exactly where the block ends and is saved
    expect(await gap.showOffer(CLIENT_HOME, service.name, dayD.iso)).toContain('13:00');
    await gap.fill('13:00', clientB);
    await gap.send();
    await gap.expectSaved(clientB, { isoDay: dayD.iso, from: '13:00', to: '14:00' });

    // Steps 5 to 7: day D2, the same 11:00 before a booking at the client is not offered, a forged one is refused
    const timesD2 = await gap.showOffer(CLIENT_HOME, service.name, dayD2.iso);
    expect(timesD2).not.toContain('11:00');
    await gap.fill('11:00', clientC, { forged: true });
    const answer = await gap.send();
    expect(await testBookings.findByCustomerName(clientC.name)).toHaveLength(0);
    await gap.expectRefused(answer);
  },
);
