// US-15 AK31: when a form of the settings is not saved, it shows what the owner sent, not the stored values.
// Test cases: docs/test-cases/US-15-pracovni-doba.md (TC-15-14, TC-15-15, TC-15-16).
import { CONTACT_PHONE_BEFORE, dayErrorText, INVALID_INPUT_TEXT, SCHEDULE_NOT_SAVED_TEXT } from '../../data/us15';
import { expect, openSettingsAsOwner, test } from '../../support/us15-fixtures';
import { DEFAULT_RULES_ROW } from '../../support/us15-settings';

const WEDNESDAY = 3;
const SATURDAY = 6;

// TC-15-14
// US-15/AK31: Když se rozvrh, pravidla nebo kontakt neuloží (neplatná hodnota), pak formulář ukáže hodnoty, které majitelka odeslala, včetně zaškrtnutého „Zavřeno“, a ne původní uložené hodnoty. (zdroj: M-8/AK7)
test(
  'after a refused schedule the form shows what was sent, with Closed checked or cleared, not the stored hours',
  { tag: ['@US-15', '@US-15/AK31', '@M-8/AK7', '@TC-15-14'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    // Arrange: Wednesday open 09:00-17:00, Saturday closed with no times
    await settingsGuard.writeWeekday(WEDNESDAY, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    await settingsGuard.writeWeekday(SATURDAY, { closed: true, opensAt: null, closesAt: null });
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Steps 2 to 4: Wednesday is closed, Saturday is opened with no times, then "Uložit"
    await settings.closedCheckbox(WEDNESDAY).check();
    await settings.closedCheckbox(SATURDAY).uncheck();
    await settings.fillDay(SATURDAY, { from: '', to: '' });
    await settings.saveSchedule();

    // Assert: the schedule was refused (Saturday has no times)
    await expect(settings.scheduleError(SCHEDULE_NOT_SAVED_TEXT)).toBeVisible();
    await expect(settings.dayError(SATURDAY)).toHaveText(dayErrorText.timesMissing('Sobota'));

    // Assert: the form shows what was sent. The form first goes back to its stored values and then shows the sent ones, so every
    // field is read with waiting.
    await expect(settings.closedCheckbox(WEDNESDAY)).toBeChecked();
    await expect(settings.opensAt(WEDNESDAY)).toHaveValue('09:00');
    await expect(settings.closesAt(WEDNESDAY)).toHaveValue('17:00');
    await expect(settings.closedCheckbox(SATURDAY)).not.toBeChecked();
    await expect(settings.opensAt(SATURDAY)).toHaveValue('');
    await expect(settings.closesAt(SATURDAY)).toHaveValue('');

    // Assert: the database kept the Wednesday open and the Saturday closed
    expect(await settingsGuard.weekday(WEDNESDAY)).toEqual({ weekday: WEDNESDAY, closed: false, opensAt: '09:00:00', closesAt: '17:00:00' });
    expect(await settingsGuard.weekday(SATURDAY)).toEqual({ weekday: SATURDAY, closed: true, opensAt: null, closesAt: null });
  },
);

// TC-15-15
// US-15/AK31: Když se rozvrh, pravidla nebo kontakt neuloží (neplatná hodnota), pak formulář ukáže hodnoty, které majitelka odeslala, včetně zaškrtnutého „Zavřeno“, a ne původní uložené hodnoty. (zdroj: M-8/AK7)
test(
  'after refused rules the form shows what was sent, not the stored values',
  { tag: ['@US-15', '@US-15/AK31', '@M-8/AK7', '@TC-15-15'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    // Arrange: the default rules
    await settingsGuard.useRules();
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Steps 2 to 4: six values, one of them (400 days) outside the range, then "Uložit"
    await settings.fillRules({ homePause: '10', travelPause: '20', maxDays: '400', maxPerPhone: '5' });
    await settings.chooseInterval('15');
    await settings.chooseCutoff('12');
    await settings.saveRules();

    // Assert: refused with the general message
    await expect(settings.rulesError).toHaveText(INVALID_INPUT_TEXT);

    // Assert: all six fields show what was sent (the selects are created again with the sent value, so they are read with waiting)
    await expect(settings.homePause).toHaveValue('10');
    await expect(settings.travelPause).toHaveValue('20');
    await expect(settings.interval).toHaveValue('15');
    await expect(settings.cutoff).toHaveValue('12');
    await expect(settings.maxDays).toHaveValue('400');
    await expect(settings.maxPerPhone).toHaveValue('5');

    // Assert: the rules in the database are the default ones, also the pause for the way to the client (30)
    expect(await settingsGuard.rules()).toEqual(DEFAULT_RULES_ROW);
  },
);

// TC-15-16
// US-15/AK31: Když se rozvrh, pravidla nebo kontakt neuloží (neplatná hodnota), pak formulář ukáže hodnoty, které majitelka odeslala, včetně zaškrtnutého „Zavřeno“, a ne původní uložené hodnoty. (zdroj: M-8/AK7)
test(
  'after a refused contact the form shows the phone that was sent, not the stored one',
  { tag: ['@US-15', '@US-15/AK31', '@M-8/AK7', '@TC-15-16'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    // Arrange: a phone of the test
    await settingsGuard.writePhone(CONTACT_PHONE_BEFORE);
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Steps 2 and 3: "abc", then "Uložit"
    await settings.contactPhone.fill('abc');
    await settings.saveContact();

    // Assert: refused, the field keeps "abc", the stored phone is unchanged
    await expect(settings.contactError).toHaveText(INVALID_INPUT_TEXT);
    await expect(settings.contactPhone).toHaveValue('abc');
    expect(await settingsGuard.phone()).toBe(CONTACT_PHONE_BEFORE);
  },
);
