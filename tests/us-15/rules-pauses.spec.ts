// US-15 AK13 and AK18: the pauses (at the studio, on the way to the client) are saved from 0 to 60 minutes; 61 and -1 are refused,
// by the application and by the database. Test cases: docs/test-cases/US-15-pravidla-a-kontakt.md (TC-15-41, TC-15-42, TC-15-43).
import { INVALID_INPUT_TEXT, SAVED_TEXT } from '../../data/us15';
import { expect, openSettingsAsOwner, test } from '../../support/us15-fixtures';
import { DEFAULT_RULES_ROW } from '../../support/us15-settings';

// SQLSTATE 23514 = check_violation.
const CHECK_VIOLATION = '23514';

// TC-15-41
// US-15/AK13: Když majitelka zadá pauzu u nás 0 nebo 60 minut, pak se uloží; hodnoty 61 a −1 se neuloží, ani přímo v databázi. (zdroj: M-8/AK3)
// US-15/AK18: Když majitelka nastaví pauzu na přesun na 0 nebo na 60 minut, pak se uloží; 61 minut a záporná hodnota se neuloží. (zdroj: R-02/AK5)
test(
  'pauses of 0 and 60 minutes are saved, each in its own field',
  { tag: ['@US-15', '@US-15/AK13', '@US-15/AK18', '@M-8/AK3', '@R-02/AK5', '@TC-15-41'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    // Arrange: both pauses 15 minutes
    await settingsGuard.useRules({ homePauseMinutes: 15, travelPauseMinutes: 15 });
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);
    const rulesBefore = { ...DEFAULT_RULES_ROW, homePauseMinutes: 15, travelPauseMinutes: 15 };
    expect(await settingsGuard.rules()).toEqual(rulesBefore);

    // Step 2: at the studio 0, on the way 60 (the two different values show a swap of the fields)
    await settings.fillRules({ homePause: '0', travelPause: '60' });
    await settings.saveRules();
    await expect(settings.rulesStatus).toHaveText(SAVED_TEXT);
    expect(await settingsGuard.rules()).toEqual({ ...rulesBefore, homePauseMinutes: 0, travelPauseMinutes: 60 });

    // Step 3: at the studio 60, on the way 0
    await settings.fillRules({ homePause: '60', travelPause: '0' });
    await settings.saveRules();
    await expect(settings.rulesStatus).toHaveText(SAVED_TEXT);
    expect(await settingsGuard.rules()).toEqual({ ...rulesBefore, homePauseMinutes: 60, travelPauseMinutes: 0 });
  },
);

// TC-15-42
// US-15/AK13: Když majitelka zadá pauzu u nás 0 nebo 60 minut, pak se uloží; hodnoty 61 a −1 se neuloží, ani přímo v databázi. (zdroj: M-8/AK3)
// US-15/AK18: Když majitelka nastaví pauzu na přesun na 0 nebo na 60 minut, pak se uloží; 61 minut a záporná hodnota se neuloží. (zdroj: R-02/AK5)
test(
  'pauses of 61 and -1 minutes are refused with the message about a wrong value and nothing is saved',
  { tag: ['@US-15', '@US-15/AK13', '@US-15/AK18', '@M-8/AK3', '@R-02/AK5', '@TC-15-42'] },
  async ({ page, ownerPassword, testOwner, settingsGuard }) => {
    await settingsGuard.useRules({ homePauseMinutes: 15, travelPauseMinutes: 15 });
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Each try changes one field only: the other one is written again with 15, because the form shows what was sent
    const tries = [
      { title: 'at the studio 61', fields: { homePause: '61', travelPause: '15' } },
      { title: 'at the studio -1', fields: { homePause: '-1', travelPause: '15' } },
      { title: 'on the way 61', fields: { homePause: '15', travelPause: '61' } },
      { title: 'on the way -1', fields: { homePause: '15', travelPause: '-1' } },
    ];
    for (const { title, fields } of tries) {
      await settings.fillRules(fields);
      await settings.saveRules();
      await expect(settings.rulesError, title).toHaveText(INVALID_INPUT_TEXT);
      expect(await settingsGuard.rules(), `after ${title}`).toMatchObject({ homePauseMinutes: 15, travelPauseMinutes: 15 });
    }
  },
);

// TC-15-43
// US-15/AK13: Když majitelka zadá pauzu u nás 0 nebo 60 minut, pak se uloží; hodnoty 61 a −1 se neuloží, ani přímo v databázi. (zdroj: M-8/AK3)
// US-15/AK18: Když majitelka nastaví pauzu na přesun na 0 nebo na 60 minut, pak se uloží; 61 minut a záporná hodnota se neuloží. (zdroj: R-02/AK5)
test(
  'the database refuses pauses of 61 and -1 minutes written outside the application',
  { tag: ['@US-15', '@US-15/AK13', '@US-15/AK18', '@M-8/AK3', '@R-02/AK5', '@TC-15-43'] },
  async ({ settingsGuard }) => {
    await settingsGuard.useRules({ homePauseMinutes: 15, travelPauseMinutes: 15 });

    // Step 1: a valid value goes through
    await settingsGuard.writeRule('homePauseMinutes', 20);
    expect(await settingsGuard.rules()).toMatchObject({ homePauseMinutes: 20, travelPauseMinutes: 15 });

    // Steps 2 to 5: every wrong value is refused and the pauses stay 20 and 15
    const refused = [
      { title: 'at the studio 61', rule: 'homePauseMinutes', value: 61 },
      { title: 'at the studio -1', rule: 'homePauseMinutes', value: -1 },
      { title: 'on the way 61', rule: 'travelPauseMinutes', value: 61 },
      { title: 'on the way -1', rule: 'travelPauseMinutes', value: -1 },
    ] as const;
    for (const { title, rule, value } of refused) {
      await expect(settingsGuard.writeRule(rule, value), `the write of ${title} was not refused`).rejects.toMatchObject({ code: CHECK_VIOLATION });
      expect(await settingsGuard.rules(), `after ${title}`).toMatchObject({ homePauseMinutes: 20, travelPauseMinutes: 15 });
    }
  },
);
