// TK-02/AK18–20: all administration actions, identical target and payload in the control.
// Test cases: TK-02-ochrana-formularu, TC-02-92, 94, 98, 99. Split by group to retain the 30 s limit.
import { expect, test } from '../../support/tk02-perm-fixtures';
import { startGroup } from '../../support/tk02-perm-suites';
import { type GroupName } from '../../support/tk02-perm-groups';
import { exercise, targetFingerprint, type OriginMode } from '../../support/tk02-origin-matrix';

const cases = [
  { tc: '@TC-02-92', ak: '@TK-02/AK18', mode: 'null' },
  { tc: '@TC-02-94', ak: '@TK-02/AK19', mode: 'missing' },
  { tc: '@TC-02-98', ak: '@TK-02/AK20', mode: 'own' },
  { tc: '@TC-02-99', ak: '@TK-02/AK17', mode: 'foreign' },
] as const;
const groups: GroupName[] = ['bookings', 'removals', 'days', 'blocks', 'services', 'settings', 'clients'];

for (const scenario of cases) {
  for (const group of groups) {
    test(`administration Origin ${scenario.mode}: ${group}`, {
      tag: ['@TK-02', scenario.tc, scenario.ak, '@Z-3/AK1', ...(group === 'bookings' && scenario.mode !== 'own' ? ['@core'] : [])],
    }, async ({ page, playwright, baseURL, records, tk02, testSettings, testContact, db, extraHTTPHeaders }, testInfo) => {
      const fixtures = { page, playwright, baseURL, records, tk02, testSettings, testContact, db, extraHTTPHeaders };
      // Arrange: independent sample/target records, session and browser captures for every operation.
      const { env, ops } = await startGroup(fixtures, fixtures.extraHTTPHeaders, group);
      for (const op of ops) {
        // Confirming the target may make its card; register its unique identity before any control writes.
        for (const secret of op.secrets) env.records.trackCardName(secret);
        if (op.name === 'saveScheduleAction') op.refused = await op.control(env.playwright, env.valid);
      }
      const evidence = [];
      // Act/assert: read immediately before and after each refusal, then exercise the SAME copy with own Origin.
      for (let index = 0; index < ops.length; index += 1) {
        let op = ops[index];
        if (op.name.includes('(second step)')) {
          if (scenario.mode === 'null' || scenario.mode === 'missing') continue; // Writing phases are TC-02-93/95.
          op = await targetFingerprint(env, ops[index - 1], op);
        }
        const checked = await exercise(env, fixtures.db, op, scenario.mode as OriginMode);
        evidence.push(...checked.evidence);
        expect(checked.problems, op.name).toEqual([]);
      }
      await testInfo.attach('origin-matrix', { body: JSON.stringify(evidence), contentType: 'application/json' });
    });
  }
}
