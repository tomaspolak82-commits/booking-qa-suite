// US-15 AK5 to AK9, AK12 and AK32: what the form of the working hours refuses, what it accepts and what it says at the wrong day.
// Test cases: docs/test-cases/US-15-pracovni-doba.md (TC-15-05 to TC-15-10, TC-15-13, TC-15-17).
import { dayErrorText, SAVED_TEXT, SCHEDULE_NOT_SAVED_TEXT, WEEKDAY_NAMES } from '../../data/us15';
import { expect, openSettingsAsOwner, test } from '../../support/us15-fixtures';
import { requireNoOpenFutureBookings } from '../../support/us15-settings';

const MONDAY = 1;
const TUESDAY = 2;
const WEDNESDAY = 3;
const THURSDAY = 4;
const FRIDAY = 5;
const SATURDAY = 6;
const SUNDAY = 7;

// TC-15-05
// US-15/AK5: Když majitelka u pátku vyplní jen čas od 9:00 a čas do nechá prázdný, pak se rozvrh neuloží. (zdroj: M-8/AK2)
// US-15/AK9: Když se rozvrh kvůli neplatnému dni neuloží, pak se u chybného dne ukáže hláška (např. „Pátek: vyplňte čas od a do, nebo zaškrtněte Zavřeno.“). (zdroj: M-8/AK2, M-8/AK7)
test(
  'a Friday with only the start time is not saved, the message is at Friday only, and the change of Monday is not saved either',
  { tag: ['@US-15', '@US-15/AK5', '@US-15/AK9', '@M-8/AK2', '@M-8/AK7', '@TC-15-05'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    // Arrange: Friday and Monday are open 09:00-17:00; the whole schedule is read before the click
    await settingsGuard.writeWeekday(FRIDAY, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    await settingsGuard.writeWeekday(MONDAY, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const before = await settingsGuard.schedule();
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Steps 2 to 4: Friday keeps "Od" 09:00 and loses "Do", Monday starts at 10:00, then "Uložit"
    await settings.closesAt(FRIDAY).fill('');
    await settings.fillDay(MONDAY, { from: '10:00' });
    await settings.saveSchedule();

    // Assert: the message above, the message at Friday and nowhere else
    await expect(settings.scheduleError(SCHEDULE_NOT_SAVED_TEXT)).toBeVisible();
    await expect(settings.dayError(FRIDAY)).toHaveText(dayErrorText.timesMissing('Pátek'));
    await expect(settings.allDayErrors).toHaveCount(1);
    for (const weekday of [MONDAY, TUESDAY, WEDNESDAY, THURSDAY, SATURDAY, SUNDAY]) await expect(settings.dayError(weekday)).toHaveCount(0);

    // Assert: nothing was saved, not even the change of Monday
    expect(await settingsGuard.schedule()).toEqual(before);
  },
);

// TC-15-06
// US-15/AK6: Když majitelka u dne zadá začátek 17:00 a konec 9:00 (nebo stejný začátek i konec, 9:00–9:00), pak se rozvrh neuloží. (zdroj: M-8/AK2)
test(
  'a Wednesday that ends before it starts, or starts and ends at the same time, is not saved',
  { tag: ['@US-15', '@US-15/AK6', '@M-8/AK2', '@TC-15-06'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    await settingsGuard.writeWeekday(WEDNESDAY, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const before = await settingsGuard.schedule();
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Step 1: 17:00 to 09:00
    await settings.fillDay(WEDNESDAY, { from: '17:00', to: '09:00' });
    await settings.saveSchedule();
    await expect(settings.dayError(WEDNESDAY)).toHaveText(dayErrorText.closesBeforeOpens('Středa'));
    expect(await settingsGuard.schedule()).toEqual(before);

    // Step 2: 09:00 to 09:00 (both fields are written again: the form shows what was sent)
    await settings.fillDay(WEDNESDAY, { from: '09:00', to: '09:00' });
    await settings.saveSchedule();
    await expect(settings.dayError(WEDNESDAY)).toHaveText(dayErrorText.closesBeforeOpens('Středa'));
    expect(await settingsGuard.schedule()).toEqual(before);
    expect(await settingsGuard.weekday(WEDNESDAY)).toEqual({ weekday: WEDNESDAY, closed: false, opensAt: '09:00:00', closesAt: '17:00:00' });
  },
);

// TC-15-07
// US-15/AK6: Když majitelka u dne zadá začátek 17:00 a konec 9:00 (nebo stejný začátek i konec, 9:00–9:00), pak se rozvrh neuloží. (zdroj: M-8/AK2)
// US-15/AK7: Když majitelka u dne zadá čas, který není po 5 minutách (např. 9:03), pak se rozvrh neuloží. (zdroj: M-8/AK2)
// Hraniční případ: nejkratší pracovní doba 5 minut a časy po 5 minutách se uloží.
test(
  'a working time of five minutes and times on the five minute step are saved',
  { tag: ['@US-15', '@US-15/AK6', '@US-15/AK7', '@M-8/AK2', '@TC-15-07'] },
  async ({ page, db, ownerPassword, testOwner, settingsGuard }) => {
    await requireNoOpenFutureBookings(db);
    await settingsGuard.writeWeekday(WEDNESDAY, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Step 1: 09:00 to 09:05
    await settings.fillDay(WEDNESDAY, { from: '09:00', to: '09:05' });
    await settings.saveSchedule();
    await expect(settings.scheduleStatus).toHaveText(SAVED_TEXT);
    expect(await settingsGuard.weekday(WEDNESDAY)).toEqual({ weekday: WEDNESDAY, closed: false, opensAt: '09:00:00', closesAt: '09:05:00' });

    // Step 2: 09:05 to 17:05
    await settings.fillDay(WEDNESDAY, { from: '09:05', to: '17:05' });
    await settings.saveSchedule();
    await expect(settings.scheduleStatus).toHaveText(SAVED_TEXT);
    expect(await settingsGuard.weekday(WEDNESDAY)).toEqual({ weekday: WEDNESDAY, closed: false, opensAt: '09:05:00', closesAt: '17:05:00' });
  },
);

// TC-15-08
// US-15/AK7: Když majitelka u dne zadá čas, který není po 5 minutách (např. 9:03), pak se rozvrh neuloží. (zdroj: M-8/AK2)
test(
  'a time that is not on the five minute step is not saved',
  { tag: ['@US-15', '@US-15/AK7', '@M-8/AK2', '@TC-15-08'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    await settingsGuard.writeWeekday(WEDNESDAY, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const before = await settingsGuard.schedule();
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Step 1: start 09:03
    await settings.fillDay(WEDNESDAY, { from: '09:03', to: '17:00' });
    await settings.saveSchedule();
    await expect(settings.dayError(WEDNESDAY)).toHaveText(dayErrorText.timeFormat('Středa'));
    expect(await settingsGuard.schedule()).toEqual(before);

    // Step 2: end 17:02 (both fields are written again)
    await settings.fillDay(WEDNESDAY, { from: '09:00', to: '17:02' });
    await settings.saveSchedule();
    await expect(settings.dayError(WEDNESDAY)).toHaveText(dayErrorText.timeFormat('Středa'));
    expect(await settingsGuard.schedule()).toEqual(before);
  },
);

// TC-15-09
// US-15/AK8: Když majitelka u dne zadá čas se sekundami (např. 9:00:30), pak se rozvrh neuloží. (zdroj: M-8/AK2)
test(
  'a time with seconds is not saved and the form keeps the whole time that was sent',
  { tag: ['@US-15', '@US-15/AK8', '@M-8/AK2', '@TC-15-09'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    await settingsGuard.writeWeekday(WEDNESDAY, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const before = await settingsGuard.schedule();
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Step 1: the limit of 5 characters is removed in this page only, so the longer time can be typed
    await settings.allowLongTimes(WEDNESDAY);

    // Step 2: start with seconds. The whole text is in the field before it is sent, otherwise a shortened time would go.
    await settings.fillDay(WEDNESDAY, { from: '09:00:30', to: '17:00' });
    await expect(settings.opensAt(WEDNESDAY)).toHaveValue('09:00:30');
    await settings.saveSchedule();
    await expect(settings.dayError(WEDNESDAY)).toHaveText(dayErrorText.timeFormat('Středa'));
    await expect(settings.opensAt(WEDNESDAY)).toHaveValue('09:00:30');
    expect(await settingsGuard.schedule()).toEqual(before);

    // Step 3: end with seconds
    await settings.allowLongTimes(WEDNESDAY);
    await settings.fillDay(WEDNESDAY, { from: '09:00', to: '17:00:30' });
    await expect(settings.closesAt(WEDNESDAY)).toHaveValue('17:00:30');
    await settings.saveSchedule();
    await expect(settings.dayError(WEDNESDAY)).toHaveText(dayErrorText.timeFormat('Středa'));
    await expect(settings.closesAt(WEDNESDAY)).toHaveValue('17:00:30');
    expect(await settingsGuard.schedule()).toEqual(before);
  },
);

// TC-15-10
// US-15/AK9: Když se rozvrh kvůli neplatnému dni neuloží, pak se u chybného dne ukáže hláška (např. „Pátek: vyplňte čas od a do, nebo zaškrtněte Zavřeno.“). (zdroj: M-8/AK2, M-8/AK7)
test(
  'the message at a wrong day says what is wrong, once and only at that day',
  { tag: ['@US-15', '@US-15/AK9', '@M-8/AK2', '@M-8/AK7', '@TC-15-10'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    await settingsGuard.writeWeekday(FRIDAY, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Step 1: a start that is not on the five minute step
    await settings.fillDay(FRIDAY, { from: '09:03', to: '17:00' });
    await settings.saveSchedule();
    await expect(settings.dayError(FRIDAY)).toHaveText(dayErrorText.timeFormat('Pátek'));
    await expect(settings.allDayErrors).toHaveCount(1);

    // Step 2: the end before the start
    await settings.fillDay(FRIDAY, { from: '17:00', to: '09:00' });
    await settings.saveSchedule();
    await expect(settings.dayError(FRIDAY)).toHaveText(dayErrorText.closesBeforeOpens('Pátek'));
    await expect(settings.allDayErrors).toHaveCount(1);
    for (const weekday of [MONDAY, TUESDAY, WEDNESDAY, THURSDAY, SATURDAY, SUNDAY]) await expect(settings.dayError(weekday)).toHaveCount(0);
  },
);

// TC-15-13
// US-15/AK12: Když majitelka zadá pracovní dobu 0:00–24:00, pak se rozvrh uloží. (zdroj: M-8/AK2)
test(
  'a working time from 00:00 to 24:00 is saved and shown again',
  { tag: ['@US-15', '@US-15/AK12', '@M-8/AK2', '@TC-15-13'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    await settingsGuard.writeWeekday(WEDNESDAY, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Steps 1 and 2
    await settings.fillDay(WEDNESDAY, { from: '00:00', to: '24:00' });
    await settings.saveSchedule();
    await expect(settings.scheduleStatus).toHaveText(SAVED_TEXT);

    // Step 3: the page is opened again and shows both times
    await settings.open();
    await expect(settings.opensAt(WEDNESDAY)).toHaveValue('00:00');
    await expect(settings.closesAt(WEDNESDAY)).toHaveValue('24:00');
    expect(await settingsGuard.weekday(WEDNESDAY)).toEqual({ weekday: WEDNESDAY, closed: false, opensAt: '00:00:00', closesAt: '24:00:00' });
  },
);

// TC-15-17
// US-15/AK32: Když se rozvrh neuloží kvůli neplatné hodnotě ve více dnech, pak je hláška u každého chybného dne. (zdroj: M-8/AK7)
test(
  'a schedule wrong in four days shows one message at each of them and saves nothing',
  { tag: ['@US-15', '@US-15/AK32', '@M-8/AK7', '@TC-15-17'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    // Arrange: Monday to Friday are open 09:00-17:00
    for (const weekday of [MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY]) {
      await settingsGuard.writeWeekday(weekday, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    }
    const before = await settingsGuard.schedule();
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Steps 2 to 6: Monday without the end, Wednesday ends before it starts, Friday with 09:03, Tuesday without the start
    await settings.closesAt(MONDAY).fill('');
    await settings.fillDay(WEDNESDAY, { from: '17:00', to: '09:00' });
    await settings.fillDay(FRIDAY, { from: '09:03' });
    await settings.opensAt(TUESDAY).fill('');
    await settings.saveSchedule();

    // Assert: exactly four messages, each at its own day and with its own reason; none at Thursday and the weekend
    await expect(settings.dayError(MONDAY)).toHaveText(dayErrorText.timesMissing(WEEKDAY_NAMES[0]));
    await expect(settings.dayError(TUESDAY)).toHaveText(dayErrorText.timesMissing(WEEKDAY_NAMES[1]));
    await expect(settings.dayError(WEDNESDAY)).toHaveText(dayErrorText.closesBeforeOpens(WEEKDAY_NAMES[2]));
    await expect(settings.dayError(FRIDAY)).toHaveText(dayErrorText.timeFormat(WEEKDAY_NAMES[4]));
    await expect(settings.allDayErrors).toHaveCount(4);
    for (const weekday of [THURSDAY, SATURDAY, SUNDAY]) await expect(settings.dayError(weekday)).toHaveCount(0);

    // Assert: no day changed
    expect(await settingsGuard.schedule()).toEqual(before);
  },
);
