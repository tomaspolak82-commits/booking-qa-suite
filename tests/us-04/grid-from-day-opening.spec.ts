// US-04 AK9: when the working hours of a day start at 9:15, the interval 30 minutes is counted from the start of that day: 9:15,
// 9:45 and the following are offered; another day that starts at 9:00 keeps its own grid.
// Test cases: docs/test-cases/US-04-mrizka-zacatku.md (TC-04-24, TC-04-25).
import { TEST_SERVICE } from '../../data/booking-data';
import { ALL_STARTS_60, STARTS_60_FROM_0915 } from '../../data/offer-times';
import { GridClient } from '../../pages/booking-grid';
import { newClient } from '../../support/clients';
import { expect, test } from '../../support/fixtures';
import { prepareGapDays, setOwnerPhone } from '../../support/gaps';
import { gridDays } from '../../support/grid';
import { uniqueName } from '../../support/services';

// TC-04-24
// US-04/AK9: Když pracovní doba dne začíná v 9:15, pak se při intervalu 30 minut nabízí 9:15, 9:45 a další; interval se počítá od začátku
// pracovní doby tohoto dne. (zdroj: R-03/AK2)
test(
  'a day open from 09:15 offers 09:15, 09:45 and on, another day open from 09:00 keeps its grid',
  { tag: ['@US-04', '@US-04/AK9', '@R-03/AK2', '@TC-04-24'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const { noon, dayD, dayD2 } = gridDays();
    // Both days are checked as open 09:00-17:00 (and empty); then the weekday of day D is written 09:15-17:00, the fixture puts it back
    await prepareGapDays(db, testSettings, [dayD, dayD2]);
    await testSettings.setWeekday(dayD.iso, { closed: false, opensAt: '09:15', closesAt: '17:00' });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    await serverClock.set(noon);
    const grid = new GridClient(page, testBookings, ownerPhone);

    // Steps 1 and 2: day D, 14 starts from 09:15 (16:15 would end after the closing), no whole or half hour
    const timesD = await grid.showOffer(service.name, dayD.iso);
    expect(timesD).toEqual([...STARTS_60_FROM_0915]);
    expect(timesD).not.toContain('09:00');
    expect(timesD).not.toContain('09:30');
    await grid.expectOfferFor(dayD.iso);

    // Steps 3 and 4: day D2, the 15 starts from 09:00
    const timesD2 = await grid.showOffer(service.name, dayD2.iso);
    expect(timesD2).toEqual([...ALL_STARTS_60]);
    await grid.expectOfferFor(dayD2.iso);
  },
);

// TC-04-25
// US-04/AK9: Když pracovní doba dne začíná v 9:15, pak se při intervalu 30 minut nabízí 9:15, 9:45 a další; interval se počítá od začátku
// pracovní doby tohoto dne. (zdroj: R-03/AK2) Tady odeslání: tentýž čas projde na dni, kde leží na mřížce, a neprojde na dni, kde neleží.
test(
  'on the day open from 09:15 a send for 09:30 is refused and 09:15 saved, on the day open from 09:00 the other way round',
  { tag: ['@US-04', '@US-04/AK9', '@R-03/AK2', '@TC-04-25'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const { noon, dayD, dayD2 } = gridDays();
    await prepareGapDays(db, testSettings, [dayD, dayD2]);
    await testSettings.setWeekday(dayD.iso, { closed: false, opensAt: '09:15', closesAt: '17:00' });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const clients = [newClient(testBookings), newClient(testBookings), newClient(testBookings), newClient(testBookings)];
    await serverClock.set(noon);
    const grid = new GridClient(page, testBookings, ownerPhone);

    // Steps 1 and 2: on day D (from 09:15) 09:30 is refused and nothing is stored
    await grid.showOffer(service.name, dayD.iso);
    await grid.sendRefused('09:30', clients[0], dayD.iso, 'NOT_ON_GRID');

    // Step 3: on day D 09:15 is saved
    await grid.showOffer(service.name, dayD.iso);
    const savedD = await grid.sendAccepted('09:15', clients[1], dayD.iso, '10:15');
    expect(savedD.startsAtTime).toBe('09:15');

    // Steps 4 and 5: on day D2 (from 09:00) 09:15 is refused and nothing is stored
    await grid.showOffer(service.name, dayD2.iso);
    await grid.sendRefused('09:15', clients[2], dayD2.iso, 'NOT_ON_GRID');

    // Step 6: on day D2 09:00 is saved
    await grid.showOffer(service.name, dayD2.iso);
    const savedD2 = await grid.sendAccepted('09:00', clients[3], dayD2.iso, '10:00');
    expect(savedD2.startsAtTime).toBe('09:00');
  },
);
