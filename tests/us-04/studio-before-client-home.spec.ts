// US-04 AK3: the pause for the way applies also before a massage at the client's home, not only after it: with the pause 30 minutes
// a massage at the studio that would end less than 30 minutes before a massage at the client is refused.
// Test cases: docs/test-cases/US-04-mezery-mezi-masazemi.md (TC-04-20).
import { TEST_SERVICE } from '../../data/booking-data';
import { gridRange } from '../../data/gap-times';
import { GapClient, STUDIO } from '../../pages/booking-gaps';
import { newClient } from '../../support/clients';
import { gapDays, prepareGapDays, setOwnerPhone, writeNeighbour } from '../../support/gaps';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

// TC-04-20
// US-04/AK3: Když je pauza na přesun 30 minut a existuje 60minutová masáž u klienta 9:00–10:00, pak masáž u nás začínající v 10:00
// neprojde (chybí pauza) a v 10:30 projde. (zdroj: R-02/AK3) Tady směr opačný: masáž u nás PŘED následující masáží u klienta 12:00–13:00.
test(
  'at the studio the offer before a following massage at the client keeps the pause for the way, before a following massage at the studio it does not',
  { tag: ['@US-04', '@US-04/AK3', '@R-02/AK3', '@TC-04-20'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    const { dayD, dayD2 } = gapDays();
    await prepareGapDays(db, testSettings, [dayD, dayD2], { travelPauseMinutes: 30, homePauseMinutes: 0 });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const atClient = await writeNeighbour(testBookings, service, { isoDay: dayD.iso, from: '12:00', to: '13:00', location: 'client_home' });
    const atStudio = await writeNeighbour(testBookings, service, { isoDay: dayD2.iso, from: '12:00', to: '13:00', location: 'studio' });
    const forgedClient = newClient(testBookings);
    const goodClient = newClient(testBookings);
    const gap = new GapClient(page, testBookings, ownerPhone);

    // Steps 1 and 2: day D, the neighbour that follows is at the client: 11:00 to 13:00 is missing (11:00 and 11:30 leave less than
    // 30 minutes before 12:00, 12:00 and 12:30 overlap, 13:00 lacks the pause after it), 10:30 is the last start before it
    const beforeClient = await gap.showOffer(STUDIO, service.name, dayD.iso);
    expect(beforeClient).toEqual([...gridRange('09:00', '10:30'), ...gridRange('13:30', '16:00')]);

    // Steps 3 and 4: a forged 11:00 is refused and nothing is stored
    await gap.fill('11:00', forgedClient, { forged: true });
    const forgedAnswer = await gap.send();
    expect(await testBookings.findByCustomerName(forgedClient.name)).toHaveLength(0);
    await gap.expectRefused(forgedAnswer);

    // Steps 5 and 6: a new load of the offer, 10:30 is saved (it ends at 11:30, 30 minutes before the neighbour)
    expect(await gap.showOffer(STUDIO, service.name, dayD.iso)).toContain('10:30');
    await gap.fill('10:30', goodClient);
    await gap.send();
    await gap.expectSaved(goodClient, { isoDay: dayD.iso, from: '10:30', to: '11:30' });

    // Steps 7 and 8: day D2, the neighbour that follows is at the studio: the pause at the studio is 0, so 11:00 is offered as well
    const beforeStudio = await gap.showOffer(STUDIO, service.name, dayD2.iso);
    expect(beforeStudio).toEqual([...gridRange('09:00', '11:00'), ...gridRange('13:00', '16:00')]);

    // The days differ only in the place of the neighbour
    expect((await testBookings.findByCustomerName(atClient.customer.name))[0].location).toBe('client_home');
    expect((await testBookings.findByCustomerName(atStudio.customer.name))[0].location).toBe('studio');
  },
);
