// US-15 AK14 to AK16, AK29 and AK30: the interval of starts and the cutoff hour (what is saved, what is refused by the application and
// by the database) and the sentence with an example under the cutoff.
// Test cases: docs/test-cases/US-15-pravidla-a-kontakt.md (TC-15-44 to TC-15-50, TC-15-61, TC-15-62).
import { CUTOFF_EXAMPLE_MIDNIGHT_TEXT, cutoffExampleText, INVALID_INPUT_TEXT, SAVED_TEXT, SLOT_INTERVALS } from '../../data/us15';
import { expect, openSettingsAsOwner, test } from '../../support/us15-fixtures';
import { DEFAULT_RULES_ROW } from '../../support/us15-settings';

// SQLSTATE 23514 = check_violation, 22P02 = invalid_text_representation (a text that is not a number).
const CHECK_VIOLATION = '23514';
const INVALID_NUMBER_TEXT = '22P02';

// TC-15-44
// US-15/AK14: Když majitelka zvolí interval začátků, pak se uloží jen hodnoty 10, 15, 20, 30 a 60 minut; jiná hodnota (např. 25) se neuloží, ani přímo v databázi. (zdroj: M-8/AK3)
test(
  'the interval of starts offers 10, 15, 20, 30 and 60 minutes and each of them is saved',
  { tag: ['@US-15', '@US-15/AK14', '@M-8/AK3', '@TC-15-44'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    await settingsGuard.useRules({ slotIntervalMinutes: 30 });
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Step 1: exactly these choices
    expect(await settings.optionValues(settings.interval)).toEqual([...SLOT_INTERVALS]);

    // Steps 2 to 6: the order 10, 15, 20, 60, 30 changes the value at every step
    for (const minutes of ['10', '15', '20', '60', '30']) {
      await settings.chooseInterval(minutes);
      await settings.saveRules();
      await expect(settings.rulesStatus, `after ${minutes} minutes`).toHaveText(SAVED_TEXT);
      expect(await settingsGuard.rules(), `stored after ${minutes} minutes`).toEqual({ ...DEFAULT_RULES_ROW, slotIntervalMinutes: Number(minutes) });
    }
  },
);

// TC-15-45
// US-15/AK14: Když majitelka zvolí interval začátků, pak se uloží jen hodnoty 10, 15, 20, 30 a 60 minut; jiná hodnota (např. 25) se neuloží, ani přímo v databázi. (zdroj: M-8/AK3)
test(
  'an interval of 25 minutes that the form does not offer is refused by the application',
  { tag: ['@US-15', '@US-15/AK14', '@M-8/AK3', '@TC-15-45'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    await settingsGuard.useRules({ slotIntervalMinutes: 30 });
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Steps 2 and 3: the choice 25 is added to this page, chosen and sent
    await settings.chooseAddedOption(settings.interval, '25');
    await settings.saveRules();

    await expect(settings.rulesError).toHaveText(INVALID_INPUT_TEXT);
    expect((await settingsGuard.rules()).slotIntervalMinutes).toBe(30);
  },
);

// TC-15-46
// US-15/AK14: Když majitelka zvolí interval začátků, pak se uloží jen hodnoty 10, 15, 20, 30 a 60 minut; jiná hodnota (např. 25) se neuloží, ani přímo v databázi. (zdroj: M-8/AK3)
test(
  'the database refuses an interval of starts that is not allowed',
  { tag: ['@US-15', '@US-15/AK14', '@M-8/AK3', '@TC-15-46'] },
  async ({ settingsGuard }) => {
    await settingsGuard.useRules({ slotIntervalMinutes: 30 });

    // Step 1: an allowed value goes through
    await settingsGuard.writeRule('slotIntervalMinutes', 15);
    expect((await settingsGuard.rules()).slotIntervalMinutes).toBe(15);

    // Steps 2 to 4: 25, 5 and 90 are refused and the interval stays 15
    for (const value of [25, 5, 90]) {
      await expect(settingsGuard.writeRule('slotIntervalMinutes', value), `the write of ${value} was not refused`).rejects.toMatchObject({ code: CHECK_VIOLATION });
      expect((await settingsGuard.rules()).slotIntervalMinutes, `after ${value}`).toBe(15);
    }
  },
);

// TC-15-47
// US-15/AK15: Když majitelka nastaví uzávěrku na hodinu 0 nebo 23, pak se uloží; hodinu 24 a −1 aplikace neuloží a databáze je také odmítne. (zdroj: M-8/AK3)
test(
  'a cutoff at hour 0 and at hour 23 is saved',
  { tag: ['@US-15', '@US-15/AK15', '@M-8/AK3', '@TC-15-47'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    await settingsGuard.useRules({ cutoffHour: 18 });
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    await settings.chooseCutoff('0');
    await settings.saveRules();
    await expect(settings.rulesStatus).toHaveText(SAVED_TEXT);
    expect(await settingsGuard.rules()).toEqual({ ...DEFAULT_RULES_ROW, cutoffHour: 0 });

    await settings.chooseCutoff('23');
    await settings.saveRules();
    await expect(settings.rulesStatus).toHaveText(SAVED_TEXT);
    expect(await settingsGuard.rules()).toEqual({ ...DEFAULT_RULES_ROW, cutoffHour: 23 });
  },
);

// TC-15-48
// US-15/AK15: Když majitelka nastaví uzávěrku na hodinu 0 nebo 23, pak se uloží; hodinu 24 a −1 aplikace neuloží a databáze je také odmítne. (zdroj: M-8/AK3)
test(
  'a cutoff at hour 24 and at hour -1 that the form does not offer is refused by the application',
  { tag: ['@US-15', '@US-15/AK15', '@M-8/AK3', '@TC-15-48'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    await settingsGuard.useRules({ cutoffHour: 18 });
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    for (const hour of ['24', '-1']) {
      await settings.chooseAddedOption(settings.cutoff, hour);
      await settings.saveRules();
      await expect(settings.rulesError, `hour ${hour}`).toHaveText(INVALID_INPUT_TEXT);
      expect((await settingsGuard.rules()).cutoffHour, `after hour ${hour}`).toBe(18);
    }
  },
);

// TC-15-49
// US-15/AK15: Když majitelka nastaví uzávěrku na hodinu 0 nebo 23, pak se uloží; hodinu 24 a −1 aplikace neuloží a databáze je také odmítne. (zdroj: M-8/AK3)
test(
  'the database refuses a cutoff at hour 24 and at hour -1',
  { tag: ['@US-15', '@US-15/AK15', '@M-8/AK3', '@TC-15-49'] },
  async ({ settingsGuard }) => {
    await settingsGuard.useRules({ cutoffHour: 18 });

    await settingsGuard.writeRule('cutoffHour', 23);
    expect((await settingsGuard.rules()).cutoffHour).toBe(23);

    for (const hour of [24, -1]) {
      await expect(settingsGuard.writeRule('cutoffHour', hour), `the write of ${hour} was not refused`).rejects.toMatchObject({ code: CHECK_VIOLATION });
      expect((await settingsGuard.rules()).cutoffHour, `after ${hour}`).toBe(23);
    }
  },
);

// TC-15-50
// US-15/AK16: Když majitelka nastaví uzávěrku na 12:30 (ne celou hodinu), pak se neuloží, ani přímo v databázi. (zdroj: M-8/AK3)
test(
  'a cutoff of 12:30 is refused by the application and by the database as a number that is not whole',
  { tag: ['@US-15', '@US-15/AK16', '@M-8/AK3', '@TC-15-50'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    await settingsGuard.useRules({ cutoffHour: 18 });
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Steps 2 and 3: the choice "12:30" is added to this page, chosen and sent; nothing is saved
    await settings.chooseAddedOption(settings.cutoff, '12:30');
    await settings.saveRules();
    await expect(settings.rulesError).toHaveText(INVALID_INPUT_TEXT);
    expect((await settingsGuard.rules()).cutoffHour).toBe(18);

    // Step 4: hour 12 written outside the application goes through (a different value from 18, so the change is seen)
    await settingsGuard.writeRule('cutoffHour', 12);
    expect((await settingsGuard.rules()).cutoffHour).toBe(12);

    // Step 5: the text "12:30" is not a whole number; the database refuses it as a number that is written wrongly (22P02),
    // not by another check, and the hour stays 12
    await expect(settingsGuard.writeRule('cutoffHour', '12:30')).rejects.toMatchObject({ code: INVALID_NUMBER_TEXT });
    expect((await settingsGuard.rules()).cutoffHour).toBe(12);
  },
);

// TC-15-61
// US-15/AK29: Když majitelka zvolí v nastavení uzávěrky hodinu 18, pak obrazovka nastavení ukáže větu s příkladem, např. „Rezervaci na středu lze poslat nejpozději v úterý do 18:00“. (zdroj: M-8/AK5)
test(
  'a cutoff at 18:00 shows the sentence with the example at once and after the page is opened again',
  { tag: ['@US-15', '@US-15/AK29', '@M-8/AK5', '@TC-15-61'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    await settingsGuard.useRules({ cutoffHour: 12 });
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Step 1: the sentence follows the stored hour
    await expect(settings.cutoffExample).toContainText(cutoffExampleText(12));

    // Step 2: the choice of 18 changes the sentence before anything is saved
    await settings.chooseCutoff('18');
    await expect(settings.cutoffExample).toContainText(cutoffExampleText(18));

    // Step 3: saved
    await settings.saveRules();
    await expect(settings.rulesStatus).toHaveText(SAVED_TEXT);
    expect((await settingsGuard.rules()).cutoffHour).toBe(18);

    // Step 4: the page is opened again, the cutoff is 18 and the sentence is the same
    await settings.open();
    await expect(settings.cutoff).toHaveValue('18');
    await expect(settings.cutoffExample).toContainText(cutoffExampleText(18));
  },
);

// TC-15-62
// US-15/AK30: Když majitelka zvolí v nastavení uzávěrky hodinu 0, pak obrazovka nastavení ukáže větu s příkladem, např. „Rezervaci na středu lze poslat nejpozději v pondělí do 24:00“. (zdroj: M-8/AK5)
test(
  'a cutoff at midnight shows the sentence with Monday until 24:00 at once and after the page is opened again',
  { tag: ['@US-15', '@US-15/AK30', '@M-8/AK5', '@TC-15-62'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    await settingsGuard.useRules({ cutoffHour: 18 });
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Step 2: the choice of 0:00 changes the sentence before anything is saved
    await settings.chooseCutoff('0');
    await expect(settings.cutoffExample).toContainText(CUTOFF_EXAMPLE_MIDNIGHT_TEXT);

    // Step 3: saved
    await settings.saveRules();
    await expect(settings.rulesStatus).toHaveText(SAVED_TEXT);
    expect((await settingsGuard.rules()).cutoffHour).toBe(0);

    // Step 4: the page is opened again, the cutoff is 0:00 and the sentence is the same
    await settings.open();
    await expect(settings.cutoff).toHaveValue('0');
    await expect(settings.cutoffExample).toContainText(CUTOFF_EXAMPLE_MIDNIGHT_TEXT);
  },
);
