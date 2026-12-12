// US-04 AK7: a block needs no pause around it, whatever the place of the massage: with a block from 12:00 and a pause at the
// studio of 15 minutes, a massage at the studio that ends at 12:00 is accepted (before a booking at the studio the pause applies).
// Test cases: docs/test-cases/US-04-mezery-mezi-masazemi.md (TC-04-40).
import { TEST_SERVICE } from '../../data/booking-data';
import { gridRange } from '../../data/gap-times';
import { GapClient, STUDIO } from '../../pages/booking-gaps';
import { newClient } from '../../support/clients';
import { gapDays, pausesInDatabase, prepareGapDays, setOwnerPhone, writeNeighbour } from '../../support/gaps';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// TC-04-40
// US-04/AK7: Když existuje blokace od 12:00, pak masáž končící ve 12:00 projde bez pauzy před blokací, i když je pauza u nás
// nenulová. (zdroj: R-02/AK7) Na dni D2 je místo blokace rezervace u nás jako protějšek.
test(
  'with the pause at the studio 15 minutes a massage at the studio before and after a block from 12:00 is saved, before a booking at the studio it is not',
  { tag: ['@US-04', '@US-04/AK7', '@R-02/AK7', '@TC-04-40'] },
  async ({ page, db, testServices, testBookings, testBlocks, testSettings, testContact }) => {
    const { dayD, dayD2 } = gapDays();
    await prepareGapDays(db, testSettings, [dayD, dayD2], { travelPauseMinutes: 30, homePauseMinutes: 15 });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    await testBlocks.insert({ isoDay: dayD.iso, from: '12:00', to: '13:00' });
    await writeNeighbour(testBookings, service, { isoDay: dayD2.iso, from: '12:00', to: '13:00', location: 'studio' });
    const clientA = newClient(testBookings);
    const clientB = newClient(testBookings);
    const clientC = newClient(testBookings);
    const gap = new GapClient(page, testBookings, ownerPhone);

    // The pause at the studio really is on (15), so the offer around the block is not an effect of a zero pause
    expect((await pausesInDatabase(db)).homePauseMinutes).toBe(15);

    // Steps 1 and 2: day D with the block: 11:00 (ends at 12:00) and 13:00 (right after the block) are offered, no pause
    const timesD = await gap.showOffer(STUDIO, service.name, dayD.iso);
    expect(timesD).toEqual([...gridRange('09:00', '11:00'), ...gridRange('13:00', '16:00')]);
    expect(timesD).toContain('11:00');
    expect(timesD).toContain('13:00');

    // Step 3: 11:00 ends exactly where the block starts and is saved
    await gap.fill('11:00', clientA);
    await gap.send();
    await gap.expectSaved(clientA, { isoDay: dayD.iso, from: '11:00', to: '12:00' });

    // Step 4: a new load, 13:00 starts exactly where the block ends and is saved
    expect(await gap.showOffer(STUDIO, service.name, dayD.iso)).toContain('13:00');
    await gap.fill('13:00', clientB);
    await gap.send();
    await gap.expectSaved(clientB, { isoDay: dayD.iso, from: '13:00', to: '14:00' });

    // Step 5: day D2, a booking at the studio in place of the block: the pause at the studio applies on both sides
    const timesD2 = await gap.showOffer(STUDIO, service.name, dayD2.iso);
    expect(timesD2).toEqual([...gridRange('09:00', '10:30'), ...gridRange('13:30', '16:00')]);
    expect(timesD2).not.toContain('11:00');
    expect(timesD2).not.toContain('13:00');

    // Steps 6 and 7: a forged 11:00 before the booking at the studio is refused and nothing is stored
    await gap.fill('11:00', clientC, { forged: true });
    const answer = await gap.send();
    expect(await testBookings.findByCustomerName(clientC.name)).toHaveLength(0);
    await gap.expectRefused(answer);

    // The only block of day D is 12:00-13:00
    expect(await testBlocks.onDay(dayD.iso)).toEqual([{ startsOnDay: dayD.iso, from: '12:00', to: '13:00' }]);
  },
);
