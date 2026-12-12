// Unit tests of the gate's lint, manifest comparison and mutant selection: run with `npm run test:scripts`.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { ROOT } from './config.mjs';
import { mutantChanges, mutantFileHashes, mutantFingerprints, mutantsDue } from './gate-mutants.mjs';
import { compareJudges } from './judges.mjs';
import { lintSource, stripComments } from './lint-tests.mjs';

const rules = (source) => lintSource('x.spec.ts', source).map((f) => `${f.line}:${f.rule}`);

test('planted skip, only, fixme and fail are found, also hidden', () => {
  assert.deepEqual(rules("test.skip('a', async () => {});"), ['1:skip-only-fixme']);
  assert.deepEqual(rules("test.only('a', async () => {});"), ['1:skip-only-fixme']);
  assert.deepEqual(rules("test.describe.fixme('a', () => {});"), ['1:skip-only-fixme']);
  assert.deepEqual(rules('test.fail();'), ['1:skip-only-fixme']);
  assert.deepEqual(rules("test['skip']('a', async () => {});"), ['1:skip-only-fixme', '1:skip-only-fixme']);
  assert.deepEqual(rules('if (ready) test . skip();'), ['1:skip-only-fixme']);
  assert.deepEqual(rules("test('a', { annotation: { type: 'skip' } }, async () => {});"), ['1:skip-only-fixme', '1:expected-status']);
});

test('weakening constructs are found', () => {
  assert.deepEqual(rules('await expect.soft(page).toHaveTitle(/x/);'), ['1:soft-assert']);
  assert.deepEqual(rules('try { await expect(a).toBe(1); } catch { }'), ['1:catch']);
  assert.deepEqual(rules('await page.waitForTimeout(500);'), ['1:timeout']);
  assert.deepEqual(rules('await expect(a).toBeVisible({ timeout: 60000 });'), ['1:timeout']);
  assert.deepEqual(rules('test.describe.configure({ retries: 2 });'), ['1:retries']);
  assert.deepEqual(rules("import { readFileSync } from 'node:fs';"), ['1:forbidden-module']);
  assert.deepEqual(rules("import { execSync } from 'child_process';"), ['1:forbidden-module']);
  assert.deepEqual(rules('const url = process.env.DATABASE_URL;'), ['1:process']);
  assert.deepEqual(rules("const m = await import('node:fs');"), ['1:forbidden-module']);
  assert.deepEqual(rules('test.info().expectedStatus = "failed";'), ['1:expected-status']);
});

test('comments do not trigger rules, code after a URL in a string still does', () => {
  assert.deepEqual(rules('// test.skip is forbidden here\n/* test.only */\nconst a = 1;'), []);
  assert.deepEqual(rules("const u = 'http://x'; test.skip();"), ['1:skip-only-fixme']);
  assert.equal(stripComments('a /* b\nc */ d').split('\n').length, 2, 'line numbers kept');
});

test('allowed test code passes', () => {
  assert.deepEqual(rules("await expect(card).toContainText('650 Kč');"), []);
  assert.deepEqual(rules('try { await use(x); } finally { await x.close(); }'), []);
  assert.deepEqual(rules("const service = await testServices.create({ name: 'QA', active: true });"), []);
});

test('manifest comparison reports changed, new and missing judge files', () => {
  const approved = { 'scripts/gate.mjs': 'a', 'scripts/lib/config.mjs': 'b', 'CLAUDE.md': 'c' };
  const current = { 'scripts/gate.mjs': 'a', 'scripts/lib/config.mjs': 'CHANGED', 'scripts/new-helper.mjs': 'd' };
  assert.deepEqual(compareJudges(approved, current), {
    changed: ['scripts/lib/config.mjs'],
    added: ['scripts/new-helper.mjs'],
    removed: ['CLAUDE.md'],
  });
  assert.deepEqual(compareJudges(approved, { ...approved }), { changed: [], added: [], removed: [] });
});

test('gate part 5: only new or changed mutants are due again', () => {
  const previous = { 'mutants/a.json': '1', 'mutants/b.json': '2' };
  assert.deepEqual(mutantsDue({ 'mutants/a.json': '1', 'mutants/b.json': 'CHANGED', 'mutants/c.json': '3' }, previous), ['mutants/b.json', 'mutants/c.json']);
  assert.deepEqual(mutantsDue({ ...previous }, previous), []);
  assert.deepEqual(mutantsDue({ ...previous }, null), ['mutants/a.json', 'mutants/b.json'], 'never passed: all are due');
});

test('gate part 5: every mutant file has a fingerprint over its own file, its spec and the shared test code', () => {
  const fingerprints = mutantFingerprints();
  const mutants = readdirSync(join(ROOT, 'mutants')).filter((f) => f.endsWith('.json'));
  assert.deepEqual(Object.keys(fingerprints).sort(), mutants.map((f) => `mutants/${f}`).sort());
  assert.ok(Object.values(fingerprints).every((h) => /^[0-9a-f]{64}$/.test(h)));
  assert.deepEqual(mutantFingerprints(), fingerprints, 'the same files give the same fingerprints');
});

test('gate start: mutants removed or rewritten since the last passed gate are reported', () => {
  const now = { 'mutants/a.json': 'a2', 'mutants/c.json': 'c1' };
  assert.deepEqual(mutantChanges(now, { 'mutants/a.json': 'a1', 'mutants/b.json': 'b1', 'mutants/c.json': 'c1' }), {
    removed: ['mutants/b.json'], changed: ['mutants/a.json'], known: true,
  });
  // A gate state from before file fingerprints: removals are known from the mutant keys, rewrites are not.
  assert.deepEqual(mutantChanges(now, undefined, { 'mutants/a.json': 'x', 'mutants/b.json': 'y' }), { removed: ['mutants/b.json'], changed: [], known: true });
  assert.deepEqual(mutantChanges(now, undefined, undefined), { removed: [], changed: [], known: false });
  const files = mutantFileHashes();
  assert.ok(Object.keys(files).length > 0 && Object.keys(files).every((f) => f.startsWith('mutants/')));
});

test('gate part 4 and check:done judge failing tests and bug reports with the same functions, not a copy', async () => {
  for (const script of ['gate.mjs', 'check-batch-done.mjs']) {
    // Syntax only (node --check runs nothing): the gate itself is run by Tomáš alone.
    const check = spawnSync(process.execPath, ['--check', join(ROOT, 'scripts', script)], { encoding: 'utf8' });
    assert.equal(check.status, 0, `${script} parses: ${check.stderr}`);
    const source = readFileSync(join(ROOT, 'scripts', script), 'utf8');
    // Every name imported from lib/ exists there (node --check does not resolve imports).
    for (const [, names, lib] of source.matchAll(/import \{([^}]*)\} from '\.\/lib\/([\w-]+\.mjs)'/g)) {
      const exported = await import(`./${lib}`);
      for (const name of names.split(',').map((n) => n.trim()).filter(Boolean)) assert.ok(name in exported, `${script}: ${lib} exports ${name}`);
    }
    const imported = /import \{([^}]*)\} from '\.\/lib\/batch\.mjs'/.exec(source)?.[1] ?? '';
    for (const name of ['readKnownBugs', 'runVerdicts']) assert.match(imported, new RegExp(`\\b${name}\\b`), `${script} imports ${name}`);
    // Own judgement would need these: stability over runs, report parsing, approval hashes.
    for (const own of [/\bstability\s*\(/, /\bbugEntries\s*\(/, /\bfailurePlace\s*\(/, /\bapprovalHash\s*\(/, /docs\/bugs/]) {
      assert.doesNotMatch(source.replace(/^\s*\/\/.*$/gm, ''), own, `${script} has no own ${own}`);
    }
  }
});
