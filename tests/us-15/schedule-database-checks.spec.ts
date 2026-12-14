// US-15 AK10 and AK11: the table of the working hours refuses a wrong day itself, when it is written outside the application.
// Test cases: docs/test-cases/US-15-pracovni-doba.md (TC-15-11, TC-15-12).
import { expect, test } from '../../support/us15-fixtures';
import type { DayWrite } from '../../support/us15-settings';

// SQLSTATE 23514 = check_violation.
const CHECK_VIOLATION = '23514';
const WEDNESDAY = 3;

// TC-15-11
// US-15/AK10: Když se do databáze mimo aplikaci zapíše den s jedním vyplněným časem, s koncem před začátkem, s časem mimo krok 5 minut (9:03) nebo s časem se sekundami, pak ho databáze odmítne a původní rozvrh zůstane. (zdroj: M-8/AK2)
test(
  'the database refuses a day with one time, with the end before the start, off the five minute step or with seconds',
  { tag: ['@US-15', '@US-15/AK10', '@M-8/AK2', '@TC-15-11'] },
  async ({ settingsGuard }) => {
    // Arrange: the Wednesday is open 09:00-17:00 (the fixture puts the first state back)
    await settingsGuard.writeWeekday(WEDNESDAY, { closed: false, opensAt: '09:00', closesAt: '17:00' });

    // Step 1: a valid day goes through, so a refusal below cannot come from the permission or the name of a column
    await settingsGuard.writeWeekday(WEDNESDAY, { closed: false, opensAt: '09:05', closesAt: '17:00' });
    const afterControl = await settingsGuard.weekday(WEDNESDAY);
    expect(afterControl).toEqual({ weekday: WEDNESDAY, closed: false, opensAt: '09:05:00', closesAt: '17:00:00' });

    // Steps 2 to 6: every wrong day is refused by a check of the table, and the Wednesday stays as the control left it
    const wrong: { title: string; day: DayWrite }[] = [
      { title: 'only the start', day: { closed: false, opensAt: '09:00', closesAt: null } },
      { title: 'only the end', day: { closed: false, opensAt: null, closesAt: '17:00' } },
      { title: 'the end before the start', day: { closed: false, opensAt: '17:00', closesAt: '09:00' } },
      { title: 'a start off the five minute step', day: { closed: false, opensAt: '09:03', closesAt: '17:00' } },
      { title: 'a start with seconds', day: { closed: false, opensAt: '09:00:30', closesAt: '17:00' } },
      { title: 'an end off the five minute step', day: { closed: false, opensAt: '09:00', closesAt: '17:02' } },
      { title: 'an end with seconds', day: { closed: false, opensAt: '09:00', closesAt: '17:00:30' } },
    ];
    for (const { title, day } of wrong) {
      await expect(settingsGuard.writeWeekday(WEDNESDAY, day), `the write of ${title} was not refused`).rejects.toMatchObject({ code: CHECK_VIOLATION });
      expect(await settingsGuard.weekday(WEDNESDAY), `the Wednesday changed after ${title}`).toEqual(afterControl);
    }
  },
);

// TC-15-12
// US-15/AK11: Když se do databáze mimo aplikaci zapíše den se stejným začátkem i koncem (9:00–9:00), pak ho databáze odmítne a původní rozvrh zůstane. (zdroj: M-8/AK2)
test(
  'the database refuses a day with the same start and end',
  { tag: ['@US-15', '@US-15/AK11', '@M-8/AK2', '@TC-15-12'] },
  async ({ settingsGuard }) => {
    await settingsGuard.writeWeekday(WEDNESDAY, { closed: false, opensAt: '09:00', closesAt: '17:00' });

    // Step 1: the shortest valid day goes through
    await settingsGuard.writeWeekday(WEDNESDAY, { closed: false, opensAt: '09:00', closesAt: '09:05' });
    const afterControl = await settingsGuard.weekday(WEDNESDAY);
    expect(afterControl).toEqual({ weekday: WEDNESDAY, closed: false, opensAt: '09:00:00', closesAt: '09:05:00' });

    // Step 2: the same start and end is refused and the Wednesday stays 09:00-09:05
    await expect(settingsGuard.writeWeekday(WEDNESDAY, { closed: false, opensAt: '09:00', closesAt: '09:00' })).rejects.toMatchObject({ code: CHECK_VIOLATION });
    expect(await settingsGuard.weekday(WEDNESDAY)).toEqual(afterControl);
  },
);
