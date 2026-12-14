// US-15 AK2, AK3 and AK4: what a saved change of the working hours does in the client's offer (a new hour, a closed day, a closed day
// that is opened again). Test cases: docs/test-cases/US-15-pracovni-doba.md (TC-15-02, TC-15-03, TC-15-04).
import { NO_FREE_TIME_TEXT, TEST_SERVICE } from '../../data/booking-data';
import { gridRange } from '../../data/gap-times';
import { ALL_STARTS_60 } from '../../data/offer-times';
import { SAVED_TEXT } from '../../data/us15';
import { ClientOfferView } from '../../pages/client-offer-view';
import { firstWeekdayFromDayAfterTomorrow } from '../../support/clock-days';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { uniqueName } from '../../support/services';
import { expect, openSettingsAsOwner, test } from '../../support/us15-fixtures';
import { isoWeekdayOf, requireNoOpenFutureBookings } from '../../support/us15-settings';

// TC-15-02
// US-15/AK2: Když majitelka změní pracovní dobu středy na 10:00–18:00 a uloží, pak se v nabídce klienta pro středu hned nabízejí časy v rozmezí 10:00–18:00 a čas 9:00 se nenabízí. (zdroj: M-8, M-8/AK1)
test(
  'a Wednesday changed to 10:00-18:00 is offered from 10:00 to 17:00 at once and 9:00 is not offered',
  { tag: ['@US-15', '@US-15/AK2', '@M-8', '@M-8/AK1', '@TC-15-02', '@core'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, testServices, settingsGuard }) => {
    // Arrange: day S is the first Wednesday from the day after tomorrow, open 09:00-17:00, nothing of anybody else around it;
    // no open booking anywhere that the new hours could put outside them (otherwise BLOKOVÁNO)
    const dayS = firstWeekdayFromDayAfterTomorrow(3);
    await requireNoOpenFutureBookings(db);
    await requireEmptyDays(db, [dayS.iso]);
    await settingsGuard.useRules();
    await settingsGuard.openWeekdayOf(dayS, '09:00', '17:00');
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const scheduleBefore = await settingsGuard.schedule();
    const client = new ClientOfferView(clientPage);

    // Step 1: the client sees 09:00
    await client.show(service.name, dayS.iso);
    expect(await client.offeredTimes()).toEqual(ALL_STARTS_60);

    // Steps 2 and 3: the owner changes the Wednesday and saves
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);
    await settings.fillDay(3, { from: '10:00', to: '18:00' });
    await settings.saveSchedule();
    await expect(settings.scheduleStatus).toHaveText(SAVED_TEXT);

    // Step 4: the client asks again: from 10:00 to 17:00 (a 60 minute massage ends at 18:00), not 9:00 and not 9:30
    await client.show(service.name, dayS.iso);
    const times = await client.offeredTimes();
    expect(times).toEqual(gridRange('10:00', '17:00'));
    expect(times).not.toContain('09:00');
    expect(times).not.toContain('09:30');

    // Database: the Wednesday has 10:00 and 18:00, the other days are as before
    const scheduleAfter = await settingsGuard.schedule();
    expect(scheduleAfter[2]).toEqual({ weekday: 3, closed: false, opensAt: '10:00:00', closesAt: '18:00:00' });
    expect(scheduleAfter.filter((day) => day.weekday !== 3)).toEqual(scheduleBefore.filter((day) => day.weekday !== 3));
  },
);

// TC-15-03
// US-15/AK3: Když majitelka u dne zaškrtne „Zavřeno“ a uloží, pak nabídka toho dne zobrazí jen „V tento den není volný termín“. (zdroj: M-8/AK1, R-12/AK2)
test(
  'a day marked closed shows the client only the sentence that no term is free',
  { tag: ['@US-15', '@US-15/AK3', '@M-8/AK1', '@R-12/AK2', '@TC-15-03', '@core'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, testServices, settingsGuard }) => {
    // Arrange: day S is the first open day from the day after tomorrow, nothing of anybody else around it
    const dayS = firstOpenDayFromDayAfterTomorrow();
    const weekday = isoWeekdayOf(dayS);
    await requireNoOpenFutureBookings(db);
    await requireEmptyDays(db, [dayS.iso]);
    await settingsGuard.useRules();
    await settingsGuard.openWeekdayOf(dayS, '09:00', '17:00');
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const client = new ClientOfferView(clientPage);

    // Steps 1 and 2: the owner closes the weekday of S and saves
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);
    await settings.closedCheckbox(weekday).check();
    await settings.saveSchedule();
    await expect(settings.scheduleStatus).toHaveText(SAVED_TEXT);

    // Step 3: the client sees only the sentence: no time, no field to send a booking
    await client.show(service.name, dayS.iso);
    expect(await client.partAfterTheChoice()).toEqual([{ tag: 'p', text: NO_FREE_TIME_TEXT }]);
    await expect(client.offer.timeGroup).toHaveCount(0);
    await expect(client.booking.nameField).toHaveCount(0);
    await expect(client.booking.submitButton).toHaveCount(0);

    // Database: the day is stored as closed
    expect((await settingsGuard.weekday(weekday)).closed).toBe(true);
  },
);

// TC-15-04
// US-15/AK4: Když majitelka u dne s pracovní dobou 9:00–17:00 zaškrtne „Zavřeno“, uloží, a později „Zavřeno“ zruší, pak jsou v polích zpět časy 9:00 a 17:00; po dobu, kdy byl den zavřený, ho nabídka brala jako zavřený. (zdroj: M-8/AK6)
test(
  'a closed day keeps its working hours and opens with them again when Closed is cleared',
  { tag: ['@US-15', '@US-15/AK4', '@M-8/AK6', '@TC-15-04'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, testServices, settingsGuard }) => {
    // Arrange: day S is the first open day from the day after tomorrow; its weekday is open 09:00-17:00
    const dayS = firstOpenDayFromDayAfterTomorrow();
    const weekday = isoWeekdayOf(dayS);
    await requireNoOpenFutureBookings(db);
    await requireEmptyDays(db, [dayS.iso]);
    await settingsGuard.useRules();
    await settingsGuard.openWeekdayOf(dayS, '09:00', '17:00');
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const client = new ClientOfferView(clientPage);

    // Step 1: the owner closes the weekday and saves; the day is closed and the stored times stay
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);
    await settings.closedCheckbox(weekday).check();
    await settings.saveSchedule();
    await expect(settings.scheduleStatus).toHaveText(SAVED_TEXT);
    expect(await settingsGuard.weekday(weekday)).toEqual({ weekday, closed: true, opensAt: '09:00:00', closesAt: '17:00:00' });

    // Step 2: for the client the day is closed
    await client.show(service.name, dayS.iso);
    expect(await client.partAfterTheChoice()).toEqual([{ tag: 'p', text: NO_FREE_TIME_TEXT }]);

    // Step 3: the owner opens the page again: the closed day still has 09:00 and 17:00 in its fields
    await settings.open();
    await expect(settings.closedCheckbox(weekday)).toBeChecked();
    await expect(settings.opensAt(weekday)).toHaveValue('09:00');
    await expect(settings.closesAt(weekday)).toHaveValue('17:00');

    // Steps 4 and 5: Closed is cleared and the hours are saved
    await settings.closedCheckbox(weekday).uncheck();
    await settings.saveSchedule();
    await expect(settings.scheduleStatus).toHaveText(SAVED_TEXT);
    expect(await settingsGuard.weekday(weekday)).toEqual({ weekday, closed: false, opensAt: '09:00:00', closesAt: '17:00:00' });

    // Step 6: the day is open again, the client sees the times
    await client.show(service.name, dayS.iso);
    expect(await client.offeredTimes()).toEqual(ALL_STARTS_60);
  },
);
