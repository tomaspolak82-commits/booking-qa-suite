// US-04 AK12: on the day of the change to summer time a time that does not exist in Prague (2:00 and 2:30) is not offered, on the
// day of the change to winter time a time that repeats (2:00 and 2:30) is not offered, the day being open from 0:00 to 24:00.
// Test cases: docs/test-cases/US-04-mrizka-zacatku.md (TC-04-31 to TC-04-39).
import { ROUND_THE_CLOCK, SERVICE_90, TEST_SERVICE } from '../../data/booking-data';
import { ALL_STARTS_60_ROUND_THE_CLOCK } from '../../data/gap-times';
import { STARTS_60_ROUND_THE_CLOCK_ON_CLOCK_CHANGE_DAY } from '../../data/offer-times';
import { GridClient } from '../../pages/booking-grid';
import { newClient } from '../../support/clients';
import { expect, test } from '../../support/fixtures';
import { setOwnerPhone } from '../../support/gaps';
import { prepareClockChangeWeek } from '../../support/grid';
import { uniqueName } from '../../support/services';

// TC-04-31
// US-04/AK12: Když je pracovní doba v nejbližší den přechodu na letní čas od 0:00 do 24:00, pak se nenabídne čas, který v Praze neexistuje
// (2:00 a 2:30); v den přechodu na zimní čas se při téže pracovní době nenabídne čas, který se opakuje (2:00 a 2:30). (zdroj: R-16/AK4)
// Tady nabídka v den přechodu na letní čas.
test(
  'on the day of the change to summer time 02:00 and 02:30 are not offered, the Sunday before offers them',
  { tag: ['@US-04', '@US-04/AK12', '@R-16/AK4', '@TC-04-31'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const week = await prepareClockChangeWeek(db, testSettings, 'spring', ROUND_THE_CLOCK);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    await serverClock.set(week.clockAt);
    const grid = new GridClient(page, testBookings, ownerPhone);

    // Steps 2 and 3: the control Sunday K offers all 47 starts, 02:00 and 02:30 too
    const timesK = await grid.showOffer(service.name, week.control.iso);
    expect(timesK).toEqual([...ALL_STARTS_60_ROUND_THE_CLOCK]);
    expect(timesK).toContain('02:00');
    expect(timesK).toContain('02:30');
    await grid.expectOfferFor(week.control.iso);

    // Steps 4 and 5: the day of the change Y offers 45 starts, without 02:00 and 02:30, with 01:30 and 03:00
    const timesY = await grid.showOffer(service.name, week.change.iso);
    expect(timesY).toEqual([...STARTS_60_ROUND_THE_CLOCK_ON_CLOCK_CHANGE_DAY]);
    expect(timesY).toContain('01:30');
    expect(timesY).toContain('03:00');
    expect(timesY).not.toContain('02:00');
    expect(timesY).not.toContain('02:30');
    expect(timesK.filter((time) => !timesY.includes(time))).toEqual(['02:00', '02:30']);
    await grid.expectOfferFor(week.change.iso);
  },
);

// TC-04-32
// US-04/AK12: Když je pracovní doba v nejbližší den přechodu na letní čas od 0:00 do 24:00, pak se nenabídne čas, který v Praze neexistuje
// (2:00 a 2:30); v den přechodu na zimní čas se při téže pracovní době nenabídne čas, který se opakuje (2:00 a 2:30). (zdroj: R-16/AK4)
// Tady nabídka v den přechodu na zimní čas (den má 25 hodin).
test(
  'on the day of the change to winter time 02:00 and 02:30 are not offered, the Sunday before offers them',
  { tag: ['@US-04', '@US-04/AK12', '@R-16/AK4', '@TC-04-32'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const week = await prepareClockChangeWeek(db, testSettings, 'autumn', ROUND_THE_CLOCK);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    await serverClock.set(week.clockAt);
    const grid = new GridClient(page, testBookings, ownerPhone);

    // Steps 2 and 3: the control Sunday K offers all 47 starts, 02:00 and 02:30 too
    const timesK = await grid.showOffer(service.name, week.control.iso);
    expect(timesK).toEqual([...ALL_STARTS_60_ROUND_THE_CLOCK]);
    expect(timesK).toContain('02:00');
    expect(timesK).toContain('02:30');
    await grid.expectOfferFor(week.control.iso);

    // Steps 4 and 5: the day of the change Y offers 45 starts, without 02:00 and 02:30, with 01:30 and 03:00
    const timesY = await grid.showOffer(service.name, week.change.iso);
    expect(timesY).toEqual([...STARTS_60_ROUND_THE_CLOCK_ON_CLOCK_CHANGE_DAY]);
    expect(timesY).toContain('01:30');
    expect(timesY).toContain('03:00');
    expect(timesY).not.toContain('02:00');
    expect(timesY).not.toContain('02:30');
    await grid.expectOfferFor(week.change.iso);
  },
);

// TC-04-33
// US-04/AK12: Když je pracovní doba v nejbližší den přechodu na letní čas od 0:00 do 24:00, pak se nenabídne čas, který v Praze neexistuje
// (2:00 a 2:30); v den přechodu na zimní čas se při téže pracovní době nenabídne čas, který se opakuje (2:00 a 2:30). (zdroj: R-16/AK4)
// Tady odeslání na neexistující 2:00 a 2:30 v den přechodu na letní čas.
test(
  'a send for 02:00 or 02:30 on the day of the change to summer time is refused and saves nothing, 03:00 is saved',
  { tag: ['@US-04', '@US-04/AK12', '@R-16/AK4', '@TC-04-33', '@core'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const week = await prepareClockChangeWeek(db, testSettings, 'spring', ROUND_THE_CLOCK);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const clients = [newClient(testBookings), newClient(testBookings), newClient(testBookings), newClient(testBookings)];
    await serverClock.set(week.clockAt);
    const grid = new GridClient(page, testBookings, ownerPhone);

    // Steps 1 to 4: 02:00 and 02:30 on day Y are refused, each from a new page, and nothing is stored
    for (const [index, time] of ['02:00', '02:30'].entries()) {
      await grid.showOffer(service.name, week.change.iso);
      await grid.sendRefused(time, clients[index], week.change.iso, 'TIME_NOT_OFFERED');
    }

    // Step 5: 03:00 on day Y is saved
    await grid.showOffer(service.name, week.change.iso);
    const savedSpringChange = await grid.sendAccepted('03:00', clients[2], week.change.iso, '04:00');
    expect(savedSpringChange.startsAtTime).toBe('03:00');

    // Step 6: the same 02:00 on day K, without a clock change, is saved
    await grid.showOffer(service.name, week.control.iso);
    const savedSpringControl = await grid.sendAccepted('02:00', clients[3], week.control.iso, '03:00');
    expect(savedSpringControl.startsAtTime).toBe('02:00');
  },
);

// TC-04-34
// US-04/AK12: Když je pracovní doba v nejbližší den přechodu na letní čas od 0:00 do 24:00, pak se nenabídne čas, který v Praze neexistuje
// (2:00 a 2:30); v den přechodu na zimní čas se při téže pracovní době nenabídne čas, který se opakuje (2:00 a 2:30). (zdroj: R-16/AK4)
// Tady odeslání na opakované 2:00 a 2:30 v den přechodu na zimní čas.
test(
  'a send for 02:00 or 02:30 on the day of the change to winter time is refused and saves nothing, 03:00 is saved',
  { tag: ['@US-04', '@US-04/AK12', '@R-16/AK4', '@TC-04-34', '@core'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const week = await prepareClockChangeWeek(db, testSettings, 'autumn', ROUND_THE_CLOCK);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const clients = [newClient(testBookings), newClient(testBookings), newClient(testBookings), newClient(testBookings)];
    await serverClock.set(week.clockAt);
    const grid = new GridClient(page, testBookings, ownerPhone);

    // Steps 1 to 4: 02:00 and 02:30 on day Y are refused, each from a new page, and nothing is stored
    for (const [index, time] of ['02:00', '02:30'].entries()) {
      await grid.showOffer(service.name, week.change.iso);
      await grid.sendRefused(time, clients[index], week.change.iso, 'TIME_NOT_OFFERED');
    }

    // Step 5: 03:00 on day Y is saved
    await grid.showOffer(service.name, week.change.iso);
    const savedWinterChange = await grid.sendAccepted('03:00', clients[2], week.change.iso, '04:00');
    expect(savedWinterChange.startsAtTime).toBe('03:00');

    // Step 6: the same 02:00 on day K, without a clock change, is saved
    await grid.showOffer(service.name, week.control.iso);
    const savedWinterControl = await grid.sendAccepted('02:00', clients[3], week.control.iso, '03:00');
    expect(savedWinterControl.startsAtTime).toBe('02:00');
  },
);

// TC-04-35
// US-04/AK12: Když je pracovní doba v nejbližší den přechodu na letní čas od 0:00 do 24:00, pak se nenabídne čas, který v Praze neexistuje
// (2:00 a 2:30); v den přechodu na zimní čas se při téže pracovní době nenabídne čas, který se opakuje (2:00 a 2:30). (zdroj: R-16/AK4)
// Tady 01:30 před skokem: nabídne se a konec se počítá ve skutečných minutách.
test(
  'on the day of the change to summer time 01:30 is offered and the booking lasts 60 real minutes, ending at 03:30',
  { tag: ['@US-04', '@US-04/AK12', '@R-16/AK4', '@TC-04-35', '@core'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const week = await prepareClockChangeWeek(db, testSettings, 'spring', ROUND_THE_CLOCK);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const client = newClient(testBookings);
    await serverClock.set(week.clockAt);
    const grid = new GridClient(page, testBookings, ownerPhone);

    // Steps 1 and 2: 01:30 is on offer
    const times = await grid.showOffer(service.name, week.change.iso);
    expect(times).toContain('01:30');

    // Steps 3 and 4: it is saved, the hour 02:00-03:00 does not exist, so the end is 03:30 and the length 60 real minutes
    const row = await grid.sendAccepted('01:30', client, week.change.iso, '03:30');
    await grid.expectRealMinutes(row, 60);
  },
);

// TC-04-36
// US-04/AK12: Když je pracovní doba v nejbližší den přechodu na letní čas od 0:00 do 24:00, pak se nenabídne čas, který v Praze neexistuje
// (2:00 a 2:30); v den přechodu na zimní čas se při téže pracovní době nenabídne čas, který se opakuje (2:00 a 2:30). (zdroj: R-16/AK4)
// Tady poslední začátek dne přechodu na zimní čas: 23:00 končí o půlnoci, 23:30 by skončilo po zavření.
test(
  'on the day of the change to winter time 23:00 ends at midnight and is saved, 23:30 is not offered and is refused',
  { tag: ['@US-04', '@US-04/AK12', '@R-16/AK4', '@TC-04-36'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const week = await prepareClockChangeWeek(db, testSettings, 'autumn', ROUND_THE_CLOCK);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const clientA = newClient(testBookings);
    const clientB = newClient(testBookings);
    await serverClock.set(week.clockAt);
    const grid = new GridClient(page, testBookings, ownerPhone);

    // Steps 1 to 3: 23:00 is on offer, 23:30 is not; 23:30 sent on a day without bookings is refused as outside the hours
    const times = await grid.showOffer(service.name, week.change.iso);
    expect(times).toContain('23:00');
    expect(times).not.toContain('23:30');
    await grid.sendRefused('23:30', clientA, week.change.iso, 'OUTSIDE_HOURS');

    // Steps 4 and 5: 23:00 is saved and ends at midnight, 60 real minutes
    await grid.showOffer(service.name, week.change.iso);
    const row = await grid.sendAccepted('23:00', clientB, week.change.iso, '00:00');
    await grid.expectRealMinutes(row, 60);
  },
);

// TC-04-37
// US-04/AK12: Když je pracovní doba v nejbližší den přechodu na letní čas od 0:00 do 24:00, pak se nenabídne čas, který v Praze neexistuje
// (2:00 a 2:30); v den přechodu na zimní čas se při téže pracovní době nenabídne čas, který se opakuje (2:00 a 2:30). (zdroj: R-16/AK4)
// Tady pracovní doba 0:00-3:00: 01:00 končí ve 3:00 (skutečných 60 minut), 01:30 by skončilo po zavření.
test(
  'on the day of the change to summer time with hours 00:00-03:00 01:00 is saved and 01:30 is not offered and is refused',
  { tag: ['@US-04', '@US-04/AK12', '@R-16/AK4', '@TC-04-37'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const week = await prepareClockChangeWeek(db, testSettings, 'spring', { opensAt: '00:00', closesAt: '03:00' });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const clientA = newClient(testBookings);
    const clientB = newClient(testBookings);
    await serverClock.set(week.clockAt);
    const grid = new GridClient(page, testBookings, ownerPhone);

    // Step 2: only 00:00, 00:30 and 01:00 are on offer
    const times = await grid.showOffer(service.name, week.change.iso);
    expect(times).toEqual(['00:00', '00:30', '01:00']);

    // Steps 3 and 4: 01:30 is refused as outside the hours and nothing is stored
    await grid.sendRefused('01:30', clientA, week.change.iso, 'OUTSIDE_HOURS');

    // Steps 5 and 6: 01:00 is saved, ends at 03:00 Prague time after 60 real minutes
    await grid.showOffer(service.name, week.change.iso);
    const row = await grid.sendAccepted('01:00', clientB, week.change.iso, '03:00');
    await grid.expectRealMinutes(row, 60);
  },
);

// TC-04-38
// US-04/AK12: Když je pracovní doba v nejbližší den přechodu na letní čas od 0:00 do 24:00, pak se nenabídne čas, který v Praze neexistuje
// (2:00 a 2:30); v den přechodu na zimní čas se při téže pracovní době nenabídne čas, který se opakuje (2:00 a 2:30). (zdroj: R-16/AK4)
// Tady 01:30 před opakovanou hodinou: nabídne se a trvá 60 skutečných minut.
test(
  'on the day of the change to winter time 01:30 is offered and the booking lasts 60 real minutes, ending at 02:30',
  { tag: ['@US-04', '@US-04/AK12', '@R-16/AK4', '@TC-04-38'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const week = await prepareClockChangeWeek(db, testSettings, 'autumn', ROUND_THE_CLOCK);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const client = newClient(testBookings);
    await serverClock.set(week.clockAt);
    const grid = new GridClient(page, testBookings, ownerPhone);

    // Steps 2 and 3: the offer is for day Y and holds 01:30
    const times = await grid.showOffer(service.name, week.change.iso);
    expect(times).toContain('01:30');
    await grid.expectOfferFor(week.change.iso);

    // Steps 4 and 5: 01:30 is saved and lasts 60 real minutes, not 120
    const row = await grid.sendAccepted('01:30', client, week.change.iso, '02:30');
    await grid.expectRealMinutes(row, 60);
  },
);

// TC-04-39
// US-04/AK12: Když je pracovní doba v nejbližší den přechodu na letní čas od 0:00 do 24:00, pak se nenabídne čas, který v Praze neexistuje
// (2:00 a 2:30); v den přechodu na zimní čas se při téže pracovní době nenabídne čas, který se opakuje (2:00 a 2:30). (zdroj: R-16/AK4)
// Tady 90minutová služba od 01:30 přes přeskočenou hodinu: končí ve 04:00 po 90 skutečných minutách.
test(
  'on the day of the change to summer time a 90 minute massage from 01:30 ends at 04:00 after 90 real minutes',
  { tag: ['@US-04', '@US-04/AK12', '@R-16/AK4', '@TC-04-39'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    const week = await prepareClockChangeWeek(db, testSettings, 'spring', ROUND_THE_CLOCK);
    const service = await testServices.create({ name: uniqueName('QA masáž 90'), ...SERVICE_90 });
    const ownerPhone = await setOwnerPhone(testContact);
    const client = newClient(testBookings);
    await serverClock.set(week.clockAt);
    const grid = new GridClient(page, testBookings, ownerPhone);

    // Steps 2 and 3: the offer is for day Y, holds 01:30 and not 02:00 and 02:30
    const times = await grid.showOffer(service.name, week.change.iso);
    expect(times).toContain('01:30');
    expect(times).not.toContain('02:00');
    expect(times).not.toContain('02:30');
    await grid.expectOfferFor(week.change.iso);

    // Steps 4 and 5: 01:30 is saved, the end is 04:00 Prague time and the length 90 real minutes
    const row = await grid.sendAccepted('01:30', client, week.change.iso, '04:00');
    await grid.expectRealMinutes(row, 90);
  },
);
