// US-15 AK1: the application starts over a fresh database with the default settings.
// Test case: docs/test-cases/US-15-pracovni-doba.md (TC-15-01).
import { WEEKDAY_NAMES } from '../../data/us15';
import { expect, openSettingsAsOwner, test } from '../../support/us15-fixtures';
import { DEFAULT_RULES_ROW, readFreshSettings } from '../../support/us15-settings';

// TC-15-01
// US-15/AK1: Když se aplikace spustí nad čerstvou databází bez jakékoli změny nastavení, pak jsou nastaveny výchozí hodnoty: týdenní rozvrh Po–Pá 9:00–17:00 (víkend zavřený), interval začátků 30 minut, pauza u nás 0 a pauza na přesun 30 minut, uzávěrka den předem v 18:00, nejzazší termín 90 dní, limit rezervací na telefon 2. (zdroj: M-8)
test(
  'a fresh database holds the default schedule and rules, and the settings page shows them',
  { tag: ['@US-15', '@US-15/AK1', '@M-8', '@TC-15-01'] },
  async ({ page, db, ownerPassword, testOwner, settingsGuard }) => {
    // Step 1: the copy the preparation of the database saved after the migrations, before the application started
    // (a missing copy is BLOKOVÁNO inside readFreshSettings)
    const fresh = await readFreshSettings(db);

    // Assert step 1: Monday to Friday open 09:00-17:00, Saturday and Sunday closed, and the rules of the AK
    expect(fresh.schedule.map((day) => day.weekday)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (const day of fresh.schedule.slice(0, 5)) {
      expect(day, `weekday ${day.weekday} of the fresh database`).toEqual({ weekday: day.weekday, closed: false, opensAt: '09:00:00', closesAt: '17:00:00' });
    }
    expect(fresh.schedule[5].closed).toBe(true);
    expect(fresh.schedule[6].closed).toBe(true);
    expect(fresh.rules).toEqual({
      slotIntervalMinutes: 30,
      homePauseMinutes: 0,
      travelPauseMinutes: 30,
      cutoffHour: 18,
      maxDaysAhead: 90,
      maxBookingsPerPhone: 2,
    });
    expect(fresh.rules).toEqual(DEFAULT_RULES_ROW);

    // Step 2: the live rows have the same values as the copy (a difference may come from a test that did not put its change
    // back; AK1 is not disproved by it, but the test cannot say more)
    expect(await settingsGuard.schedule(), 'the live schedule differs from the fresh copy').toEqual(fresh.schedule);
    expect(await settingsGuard.rules(), 'the live rules differ from the fresh copy').toEqual(fresh.rules);

    // Step 3: the owner opens the settings page: the fields show the same
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);
    for (const [index, day] of fresh.schedule.entries()) {
      const weekday = index + 1;
      if (day.closed) {
        await expect(settings.closedCheckbox(weekday), `${WEEKDAY_NAMES[index]} is closed`).toBeChecked();
      } else {
        await expect(settings.closedCheckbox(weekday), `${WEEKDAY_NAMES[index]} is open`).not.toBeChecked();
        await expect(settings.opensAt(weekday)).toHaveValue('09:00');
        await expect(settings.closesAt(weekday)).toHaveValue('17:00');
      }
    }
    await expect(settings.travelPause).toHaveValue('30');
    await expect(settings.homePause).toHaveValue('0');
    await expect(settings.interval).toHaveValue('30');
    await expect(settings.cutoff).toHaveValue('18');
    await expect(settings.maxDays).toHaveValue('90');
    await expect(settings.maxPerPhone).toHaveValue('2');
  },
);
