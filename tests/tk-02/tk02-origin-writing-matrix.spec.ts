// TK-02/AK18–20: eight genuine writing steps, including the third manual step with clientChecked.
// Test cases: TK-02-ochrana-formularu, TC-02-92–95, 98, 99.
import { expect, test } from '../../support/tk02-perm-fixtures';
import { PermEnv } from '../../support/tk02-perm-env';
import { exercise } from '../../support/tk02-origin-matrix';
import { WRITING_PATHS, WARNING_PATHS, writingPath } from '../../support/tk02-origin-phases';

const cases = [
  { tc: '@TC-02-93', ak: '@TK-02/AK18', mode: 'null' },
  { tc: '@TC-02-95', ak: '@TK-02/AK19', mode: 'missing' },
  { tc: '@TC-02-98', ak: '@TK-02/AK20', mode: 'own' },
  { tc: '@TC-02-99', ak: '@TK-02/AK17', mode: 'foreign' },
] as const;

for (const scenario of cases) {
  for (const path of WRITING_PATHS) {
    test(`writing Origin ${scenario.mode}: ${path}`, { tag: ['@TK-02', scenario.tc, scenario.ak, '@Z-3/AK1'] }, async ({ page, playwright, baseURL, records, tk02, testSettings, testContact, db, extraHTTPHeaders }, testInfo) => {
      const fixtures = { page, playwright, baseURL, records, tk02, testSettings, testContact, db, extraHTTPHeaders };
      // Arrange: legitimate questions obtain target-specific fingerprints and leave target and audit unchanged.
      const env = await PermEnv.start(fixtures, fixtures.extraHTTPHeaders, 3);
      await env.signIn();
      const ops = await writingPath(env, path);
      const evidence = [];
      // Act/assert: null/missing test the writing phase; own/foreign cover every phase of the matrix.
      for (const op of scenario.mode === 'null' || scenario.mode === 'missing' ? ops.slice(-1) : ops) {
        const checked = await exercise(env, fixtures.db, op, scenario.mode);
        evidence.push(...checked.evidence);
        expect(checked.problems, op.name).toEqual([]);
      }
      await testInfo.attach('origin-matrix', { body: JSON.stringify(evidence), contentType: 'application/json' });
    });
  }
}

for (const scenario of [
  { tc: '@TC-02-92', ak: '@TK-02/AK18', mode: 'null' },
  { tc: '@TC-02-94', ak: '@TK-02/AK19', mode: 'missing' },
] as const) {
  for (const path of WARNING_PATHS) {
    test(`question Origin ${scenario.mode}: ${path}`, { tag: ['@TK-02', scenario.tc, scenario.ak, '@Z-3/AK1'] }, async ({ page, playwright, baseURL, records, tk02, testSettings, testContact, db, extraHTTPHeaders }, testInfo) => {
      const fixtures = { page, playwright, baseURL, records, tk02, testSettings, testContact, db, extraHTTPHeaders };
      // Arrange: the warning variants supplement first-step captures of the ordinary administration groups.
      const env = await PermEnv.start(fixtures, fixtures.extraHTTPHeaders, 1);
      await env.signIn();
      const ops = await writingPath(env, path);
      const evidence = [];
      // Act/assert: include the manual second step that only offers matching clients.
      for (const op of ops.slice(0, -1)) {
        const checked = await exercise(env, fixtures.db, op, scenario.mode);
        evidence.push(...checked.evidence);
        expect(checked.problems, op.name).toEqual([]);
      }
      await testInfo.attach('origin-matrix', { body: JSON.stringify(evidence), contentType: 'application/json' });
    });
  }
}
