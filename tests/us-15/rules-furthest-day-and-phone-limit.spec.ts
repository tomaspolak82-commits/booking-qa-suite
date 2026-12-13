// US-15 AK17 and AK22: the furthest day of booking (1 to 365 days) and the limit of bookings per phone (1 to 10): what is saved, what is
// refused by the application and by the database.
// Test cases: docs/test-cases/US-15-pravidla-a-kontakt.md (TC-15-51 to TC-15-56).
import { INVALID_INPUT_TEXT, SAVED_TEXT } from '../../data/us15';
import { expect, openSettingsAsOwner, test } from '../../support/us15-fixtures';
import { DEFAULT_RULES_ROW } from '../../support/us15-settings';

// SQLSTATE 23514 = check_violation.
const CHECK_VIOLATION = '23514';

// TC-15-51
// US-15/AK17: Když majitelka nastaví nejzazší termín rezervace na 1 nebo 365 dní, pak se uloží; hodnoty 0 a 366 se neuloží, ani přímo v databázi. (zdroj: M-8/AK3)
test(
  'the furthest day of 1 and of 365 days is saved',
  { tag: ['@US-15', '@US-15/AK17', '@M-8/AK3', '@TC-15-51'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    await settingsGuard.useRules({ maxDaysAhead: 90 });
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    for (const days of ['1', '365']) {
      await settings.fillRules({ maxDays: days });
      await settings.saveRules();
      await expect(settings.rulesStatus, `after ${days} days`).toHaveText(SAVED_TEXT);
      expect(await settingsGuard.rules(), `stored after ${days} days`).toEqual({ ...DEFAULT_RULES_ROW, maxDaysAhead: Number(days) });
    }
  },
);

// TC-15-52
// US-15/AK17: Když majitelka nastaví nejzazší termín rezervace na 1 nebo 365 dní, pak se uloží; hodnoty 0 a 366 se neuloží, ani přímo v databázi. (zdroj: M-8/AK3)
test(
  'the furthest day of 0 and of 366 days is refused and nothing is saved',
  { tag: ['@US-15', '@US-15/AK17', '@M-8/AK3', '@TC-15-52'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    await settingsGuard.useRules({ maxDaysAhead: 90 });
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    for (const days of ['0', '366']) {
      await settings.fillRules({ maxDays: days });
      await settings.saveRules();
      await expect(settings.rulesError, `${days} days`).toHaveText(INVALID_INPUT_TEXT);
      expect((await settingsGuard.rules()).maxDaysAhead, `after ${days} days`).toBe(90);
    }
  },
);

// TC-15-53
// US-15/AK17: Když majitelka nastaví nejzazší termín rezervace na 1 nebo 365 dní, pak se uloží; hodnoty 0 a 366 se neuloží, ani přímo v databázi. (zdroj: M-8/AK3)
test(
  'the database refuses a furthest day of 0 and of 366 days',
  { tag: ['@US-15', '@US-15/AK17', '@M-8/AK3', '@TC-15-53'] },
  async ({ settingsGuard }) => {
    await settingsGuard.useRules({ maxDaysAhead: 90 });

    await settingsGuard.writeRule('maxDaysAhead', 30);
    expect((await settingsGuard.rules()).maxDaysAhead).toBe(30);

    for (const days of [0, 366]) {
      await expect(settingsGuard.writeRule('maxDaysAhead', days), `the write of ${days} was not refused`).rejects.toMatchObject({ code: CHECK_VIOLATION });
      expect((await settingsGuard.rules()).maxDaysAhead, `after ${days}`).toBe(30);
    }
  },
);

// TC-15-54
// US-15/AK22: Když majitelka nastaví limit rezervací na telefon na 1 nebo 10, pak se uloží; hodnoty 0 a 11 se neuloží, ani přímo v databázi. (zdroj: R-06/AK4)
test(
  'a limit of bookings per phone of 1 and of 10 is saved',
  { tag: ['@US-15', '@US-15/AK22', '@R-06/AK4', '@TC-15-54'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    await settingsGuard.useRules({ maxBookingsPerPhone: 2 });
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    for (const limit of ['1', '10']) {
      await settings.fillRules({ maxPerPhone: limit });
      await settings.saveRules();
      await expect(settings.rulesStatus, `after limit ${limit}`).toHaveText(SAVED_TEXT);
      expect(await settingsGuard.rules(), `stored after limit ${limit}`).toEqual({ ...DEFAULT_RULES_ROW, maxBookingsPerPhone: Number(limit) });
    }
  },
);

// TC-15-55
// US-15/AK22: Když majitelka nastaví limit rezervací na telefon na 1 nebo 10, pak se uloží; hodnoty 0 a 11 se neuloží, ani přímo v databázi. (zdroj: R-06/AK4)
test(
  'a limit of bookings per phone of 0 and of 11 is refused and nothing is saved',
  { tag: ['@US-15', '@US-15/AK22', '@R-06/AK4', '@TC-15-55'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    await settingsGuard.useRules({ maxBookingsPerPhone: 2 });
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    for (const limit of ['0', '11']) {
      await settings.fillRules({ maxPerPhone: limit });
      await settings.saveRules();
      await expect(settings.rulesError, `limit ${limit}`).toHaveText(INVALID_INPUT_TEXT);
      expect((await settingsGuard.rules()).maxBookingsPerPhone, `after limit ${limit}`).toBe(2);
    }
  },
);

// TC-15-56
// US-15/AK22: Když majitelka nastaví limit rezervací na telefon na 1 nebo 10, pak se uloží; hodnoty 0 a 11 se neuloží, ani přímo v databázi. (zdroj: R-06/AK4)
test(
  'the database refuses a limit of bookings per phone of 0 and of 11',
  { tag: ['@US-15', '@US-15/AK22', '@R-06/AK4', '@TC-15-56'] },
  async ({ settingsGuard }) => {
    await settingsGuard.useRules({ maxBookingsPerPhone: 2 });

    await settingsGuard.writeRule('maxBookingsPerPhone', 3);
    expect((await settingsGuard.rules()).maxBookingsPerPhone).toBe(3);

    for (const limit of [0, 11]) {
      await expect(settingsGuard.writeRule('maxBookingsPerPhone', limit), `the write of ${limit} was not refused`).rejects.toMatchObject({ code: CHECK_VIOLATION });
      expect((await settingsGuard.rules()).maxBookingsPerPhone, `after ${limit}`).toBe(3);
    }
  },
);
