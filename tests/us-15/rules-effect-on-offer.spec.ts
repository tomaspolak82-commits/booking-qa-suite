// US-15 AK19, AK20 and AK21: what the owner's change of the rules does for the client: the interval of starts in the offer, the cutoff
// hour and the furthest day. The rule is set through the owner's form, the client is a second browser.
// Test cases: docs/test-cases/US-15-zmeny-a-rezervace.md (TC-15-71 to TC-15-75).
import type { Page } from '@playwright/test';
import type pg from 'pg';
import { errorAlertText, TEST_SERVICE } from '../../data/booking-data';
import { gridRange } from '../../data/gap-times';
import { ALL_STARTS_60 } from '../../data/offer-times';
import { SAVED_TEXT } from '../../data/us15';
import { ClientOfferView } from '../../pages/client-offer-view';
import { firstSendAtNoon } from '../../pages/booking-first-send';
import type { TestBookings } from '../../support/bookings';
import { newClient } from '../../support/clients';
import { startMinute } from '../../support/clock-days';
import { dayFromToday, firstOpenDayFromDayAfterTomorrow, pragueInstant } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import type { ServerClock } from '../../support/fixtures';
import type { TestOwner } from '../../support/owner';
import { type PreparedService, type TestServices, uniqueName } from '../../support/services';
import { expect, openSettingsAsOwner, test } from '../../support/us15-fixtures';
import { bookingsOfService } from '../../support/us15-evidence';
import type { SettingsGuard } from '../../support/us15-settings';

// TC-15-71
// US-15/AK19: Když majitelka změní interval začátků na 15 minut, pak se v nabídce klienta nově nabízí i čas 9:15. (zdroj: R-03/AK3)
test(
  'an interval of 15 minutes offers the time 09:15 that the interval of 30 minutes did not',
  { tag: ['@US-15', '@US-15/AK19', '@R-03/AK3', '@TC-15-71', '@core'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, testServices, settingsGuard }) => {
    // Arrange: interval 30, day D is the first open day from the day after tomorrow, 09:00-17:00 and empty
    const dayD = firstOpenDayFromDayAfterTomorrow();
    await requireEmptyDays(db, [dayD.iso]);
    await settingsGuard.useRules({ slotIntervalMinutes: 30 });
    await settingsGuard.openWeekdayOf(dayD, '09:00', '17:00');
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const view = new ClientOfferView(clientPage);

    // Step 1: starts every half hour, no 09:15
    await view.show(service.name, dayD.iso);
    const before = await view.offeredTimes();
    expect(before).toEqual(ALL_STARTS_60);
    expect(before).not.toContain('09:15');

    // Step 2: the owner chooses 15 minutes
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);
    await settings.chooseInterval('15');
    await settings.saveRules();
    await expect(settings.rulesStatus).toHaveText(SAVED_TEXT);
    expect((await settingsGuard.rules()).slotIntervalMinutes).toBe(15);

    // Step 3: starts every quarter of an hour from 09:00 to 16:00 (a 60 minute massage must end by 17:00)
    await view.show(service.name, dayD.iso);
    const after = await view.offeredTimes();
    expect(after).toEqual(gridRange('09:00', '16:00', 15));
    expect(after).toContain('09:15');
  },
);

type CutoffEnv = {
  page: Page;
  clientPage: Page;
  db: pg.Pool;
  ownerPassword: string;
  testOwner: TestOwner;
  testServices: TestServices;
  testBookings: TestBookings;
  serverClock: ServerClock;
  settingsGuard: SettingsGuard;
};

// Steps 1 to 4 of TC-15-72 and TC-15-73 ("Postup A" of docs/test-cases/US-03-lhuty-pro-rezervaci.md): the cutoff is 12:00, the clock of the
// application shows today 11:00, the client has the offer of tomorrow, 09:00 chosen, and the form filled in, and does not send it yet.
async function fillFormAfterCutoffChange(env: CutoffEnv) {
  const today = dayFromToday(0);
  const tomorrow = dayFromToday(1);
  await requireEmptyDays(env.db, [tomorrow.iso]);
  await env.settingsGuard.useRules({ cutoffHour: 18 });
  await env.settingsGuard.openWeekdayOf(tomorrow, '09:00', '17:00');
  const service: PreparedService = await env.testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
  const client = newClient(env.testBookings);
  const view = new ClientOfferView(env.clientPage);

  // Step 1: the owner chooses 12:00 and saves; the login comes before the clock is moved
  const settings = await openSettingsAsOwner(env.page, env.ownerPassword, env.testOwner);
  await settings.chooseCutoff('12');
  await settings.saveRules();
  await expect(settings.rulesStatus).toHaveText(SAVED_TEXT);
  expect((await env.settingsGuard.rules()).cutoffHour).toBe(12);

  // Steps 2 to 4: the clock shows 11:00, the client chooses tomorrow 09:00 and fills in the name and the phone
  await env.serverClock.set(pragueInstant(today.iso, '11:00'));
  await view.show(service.name, tomorrow.iso);
  await expect(view.offer.timeOption('09:00')).toBeVisible();
  await view.offer.chooseTime('09:00');
  await view.booking.fillClient(client.name, client.phone);
  return { today, tomorrow, service, client, view };
}

// TC-15-72
// US-15/AK20: Když majitelka změní uzávěrku na 12:00, pak odeslání rezervace na zítřek v 11:59 projde a ve 12:00 neprojde. (zdroj: R-05/AK5)
test(
  'with the cutoff changed to 12:00 a booking for tomorrow sent at 11:59 is accepted',
  { tag: ['@US-15', '@US-15/AK20', '@R-05/AK5', '@TC-15-72'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, testServices, testBookings, serverClock, settingsGuard }) => {
    const { today, tomorrow, client, view } = await fillFormAfterCutoffChange({ page, clientPage, db, ownerPassword, testOwner, testServices, testBookings, serverClock, settingsGuard });

    // Steps 5 and 6: the clock shows 11:59 and the form is sent
    const minute = startMinute();
    await serverClock.set(pragueInstant(today.iso, '11:59'));
    await view.booking.submitAndWaitForReply();
    minute.requireHeld();

    // Assert: the confirmation and one pending booking of the client for tomorrow 09:00
    await expect(view.booking.confirmation).toBeVisible();
    const stored = await testBookings.findByCustomerName(client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ status: 'pending', startsOnDay: tomorrow.iso, startsAtTime: '09:00' });
    expect((await settingsGuard.rules()).cutoffHour).toBe(12);
  },
);

// TC-15-73
// US-15/AK20: Když majitelka změní uzávěrku na 12:00, pak odeslání rezervace na zítřek v 11:59 projde a ve 12:00 neprojde. (zdroj: R-05/AK5)
// Kontrolní větev je TC-15-72: stejný postup a formulář, jiná minuta odeslání.
test(
  'with the cutoff changed to 12:00 a booking for tomorrow sent at 12:00 is refused and nothing is stored',
  { tag: ['@US-15', '@US-15/AK20', '@R-05/AK5', '@TC-15-73', '@core'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, testServices, testBookings, serverClock, settingsGuard }) => {
    const { today, client, view } = await fillFormAfterCutoffChange({ page, clientPage, db, ownerPassword, testOwner, testServices, testBookings, serverClock, settingsGuard });
    const ownerPhone = await settingsGuard.phone();

    // Steps 5 and 6: the clock shows 12:00 and the form is sent
    const minute = startMinute();
    await serverClock.set(pragueInstant(today.iso, '12:00'));
    await view.booking.submitAndWaitForReply();
    minute.requireHeld();

    // Assert: the whole message of the refusal, no confirmation, nothing stored
    await expect(view.booking.errorAlert).toHaveText(errorAlertText('BOOKING_CLOSED', ownerPhone));
    await expect(view.booking.confirmation).toHaveCount(0);
    expect(await testBookings.findByCustomerName(client.name)).toHaveLength(0);
  },
);

// TC-15-74
// US-15/AK21: Když majitelka změní nejzazší termín na 30 dní, pak rezervace na 30. den projde a na 31. den neprojde. (zdroj: R-05/AK5)
test(
  'with the furthest day changed to 30 days the 30th day is offered and a booking for it is accepted, the 31st day is not offered',
  { tag: ['@US-15', '@US-15/AK21', '@R-05/AK5', '@TC-15-74', '@core'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, testServices, testBookings, serverClock, settingsGuard }) => {
    // Arrange: P is the 30th and Q the 31st day from today (any weekday), both open 09:00-17:00 and empty
    const today = dayFromToday(0);
    const dayP = dayFromToday(30);
    const dayQ = dayFromToday(31);
    await requireEmptyDays(db, [dayP.iso, dayQ.iso]);
    await settingsGuard.useRules({ maxDaysAhead: 90 });
    await settingsGuard.openWeekdayOf(dayP, '09:00', '17:00');
    await settingsGuard.openWeekdayOf(dayQ, '09:00', '17:00');
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const client = newClient(testBookings);
    const view = new ClientOfferView(clientPage);

    // Step 1: the owner writes 30 and saves; the login comes before the clock is moved, the clock then shows today 12:00 (so the days do not
    // depend on midnight)
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);
    await settings.fillRules({ maxDays: '30' });
    await settings.saveRules();
    await expect(settings.rulesStatus).toHaveText(SAVED_TEXT);
    expect((await settingsGuard.rules()).maxDaysAhead).toBe(30);
    await serverClock.set(pragueInstant(today.iso, '12:00'));

    // Step 2: the last day on offer is P, Q is not on offer
    const days = await view.showDays(service.name);
    expect(days[days.length - 1]).toBe(dayP.iso);
    expect(days).not.toContain(dayQ.iso);

    // Steps 3 and 4: the booking for P at 09:00 is accepted
    await view.show(service.name, dayP.iso);
    await view.offer.chooseTime('09:00');
    await view.booking.fillClient(client.name, client.phone);
    await view.booking.submitAndWaitForReply();
    await expect(view.booking.confirmation).toBeVisible();
    const stored = await testBookings.findByCustomerName(client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ status: 'pending', startsOnDay: dayP.iso, startsAtTime: '09:00' });
  },
);

// TC-15-75
// US-15/AK21: Když majitelka změní nejzazší termín na 30 dní, pak rezervace na 30. den projde a na 31. den neprojde. (zdroj: R-05/AK5)
// Kontrolní větev je TC-15-74: rezervace na den P projde se stejným nastavením. Tady kopie požadavku na den Q.
test(
  'with the furthest day changed to 30 days a booking for the 31st day is refused by the server as too far ahead',
  { tag: ['@US-15', '@US-15/AK21', '@R-05/AK5', '@TC-15-75'] },
  async ({ page, clientPage, request, extraHTTPHeaders, db, ownerPassword, testOwner, testServices, testBookings, serverClock, settingsGuard }) => {
    // Arrange: as in TC-15-74
    const today = dayFromToday(0);
    const dayP = dayFromToday(30);
    const dayQ = dayFromToday(31);
    await requireEmptyDays(db, [dayP.iso, dayQ.iso]);
    await settingsGuard.useRules({ maxDaysAhead: 90 });
    await settingsGuard.openWeekdayOf(dayP, '09:00', '17:00');
    await settingsGuard.openWeekdayOf(dayQ, '09:00', '17:00');
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });

    // Step 1: the owner writes 30 and saves
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);
    await settings.fillRules({ maxDays: '30' });
    await settings.saveRules();
    await expect(settings.rulesStatus).toHaveText(SAVED_TEXT);
    expect((await settingsGuard.rules()).maxDaysAhead).toBe(30);

    // Step 2: the client books P at 09:00 in the browser at today 12:00 (the control: the 30th day passes); its request is kept
    const copies = await firstSendAtNoon({ page: clientPage, request, extraHTTPHeaders, serverClock, testBookings }, { today, dayD: dayP, service });

    // Step 3: a copy of the request for Q (a client of its own) is refused with the code of too far ahead
    const tooFar = await copies.send(dayQ.iso, '09:00');
    expect(copies.verdict(tooFar)).toBe('refused TOO_FAR_AHEAD');

    // Assert: only the booking for P is stored, nothing under the name of step 3
    const stored = await bookingsOfService(db, service.id);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ status: 'pending', startsOnDay: dayP.iso, startsAtTime: '09:00' });
    expect(await testBookings.findByCustomerName(tooFar.client.name)).toHaveLength(0);
  },
);
