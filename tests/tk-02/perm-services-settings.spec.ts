// TK-02 AK6 and AK7: services, the schedule, the rules, the contact and the blocks cannot be changed without a login: every request is refused and the records stay as
// they were. Test cases: docs/test-cases/TK-02-opravneni-spravy.md (TC-02-72, TC-02-73, TC-02-74).
// The owner works on a sample record in the browser, the request is captured and its copies are sent from outside the browser (support/tk02-http.ts):
// without a cookie to the target, with the valid session to the control record. The settings are one record each: the fixtures put the originals back.
import { controlProblems, invalidCopyProblems, refusalProblems } from '../../support/tk02-perm-checks';
import { PermEnv } from '../../support/tk02-perm-env';
import { addService, deleteService, editService, saveContact, saveRules, saveSchedule, setServiceActive } from '../../support/tk02-perm-ops-settings';
import { startGroup } from '../../support/tk02-perm-suites';
import { expect, test } from '../../support/tk02-perm-fixtures';

// TC-02-72
// TK-02/AK6: Když se bez přihlášení pošle přidání, úprava, vypnutí, zapnutí nebo smazání služby, nebo uložení rozvrhu, pravidel či kontaktu, pak server vrátí chybu a služby i nastavení zůstanou beze změny. (zdroj: M-7/AK3)
test(
  'adding, editing, switching off and on and deleting a service without a login are refused and the services stay as they were',
  { tag: ['@TK-02', '@TK-02/AK6', '@M-7/AK3', '@TC-02-72', '@core'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    // Arrange: an offered service S1 (edit, switching off, delete), a switched off one S2 (switching on) and a service N that does not exist yet
    const env = await PermEnv.start({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 0);
    await env.signIn();
    const add = await addService(env);
    const edit = await editService(env);
    const off = await setServiceActive(env, false);
    const on = await setServiceActive(env, true);
    const remove = await deleteService(env);
    const ops = [add, edit, off, on, remove];

    // Act and assert: five requests without a cookie, each answered by an error about the login; S1 and S2 as they were, N does not exist, no audit row
    expect(await refusalProblems(env, ops, null)).toEqual([]);
    expect(await off.readTarget(), 'the service to switch off is still offered').toContain('"active": true');
    expect(await on.readTarget(), 'the service to switch on is still switched off').toContain('"active": false');
    expect(await add.readTarget(), 'the new service does not exist').toContain('services named: 0');

    // Control: the same requests with the valid session change the control services
    expect(await controlProblems(env, ops)).toEqual([]);
  },
);

// TC-02-73
// TK-02/AK6: Když se bez přihlášení pošle přidání, úprava, vypnutí, zapnutí nebo smazání služby, nebo uložení rozvrhu, pravidel či kontaktu, pak server vrátí chybu a služby i nastavení zůstanou beze změny. (zdroj: M-7/AK3)
test(
  'saving the schedule, the rules and the contact without a login is refused, also with invalid values, and the settings stay as they were',
  { tag: ['@TK-02', '@TK-02/AK6', '@M-7/AK3', '@TC-02-73', '@core'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    // Arrange: the copies bring values that differ from the stored ones (Monday 08:00 to 12:00, a step of 15 minutes, an invented phone)
    const env = await PermEnv.start({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 2);
    await env.signIn();
    const schedule = await saveSchedule(env);
    const rules = await saveRules(env);
    const contact = await saveContact(env);
    const settings = [schedule, rules, contact];
    const service = await addService(env);

    // Act and assert: three requests without a cookie are refused, the schedule (7 rows), the rules and the contact are as they were, no audit row
    expect(await refusalProblems(env, settings, null)).toEqual([]);

    // Hardening: invalid values without a login get the error about the login, not the error of the values; with a login the error of the values
    expect(await invalidCopyProblems(env, [schedule, rules, service])).toEqual([]);

    // Control: with the valid session the values are saved
    expect(await controlProblems(env, settings)).toEqual([]);
  },
);

// TC-02-74
// TK-02/AK7: Když se bez přihlášení pošle vytvoření nebo odstranění blokace hodin či dne, pak server vrátí chybu a blokace v databázi zůstanou beze změny. (zdroj: Z-2)
test(
  'adding and removing a block of hours and of a whole day without a login are refused and the blocks stay as they were',
  { tag: ['@TK-02', '@TK-02/AK7', '@Z-2', '@TC-02-74', '@core'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    // Arrange: blocks B1 (hours) and B2 (a whole day) to remove, own days to add blocks to
    const { env, ops } = await startGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'blocks');
    expect(ops).toHaveLength(4);

    // Act and assert: four requests without a cookie, each answered by an error about the login; no block on the days to add to, B1 and B2 as they were, no audit row
    expect(await refusalProblems(env, ops, null)).toEqual([]);

    // Control: with the valid session both blocks are added and both removed
    expect(await controlProblems(env, ops)).toEqual([]);
  },
);
