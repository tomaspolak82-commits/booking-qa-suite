// Unit tests of the batch fingerprint and the gate's whole-suite runs (lib/inputs.mjs): `npm run test:scripts`.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runVerdicts } from './batch.mjs';
import { RUN_INPUTS, RUN_JUDGES } from './config.mjs';
import {
  batchInputsNow, batchSpecFiles, fullRunsDecision, importClosure, importSpecifiers, recordMatches, resolveImport, sharedStateNow,
  specSourcesNow,
} from './inputs.mjs';
import { testCaseIds } from './test-cases.mjs';

test('import specifiers: from, side effect, dynamic import, require; not in comments or other strings', () => {
  const source = [
    "// import x from './commented';",
    "import { a,\n  b } from '../../support/fixtures';",
    "import type { T } from './types';",
    "import './side-effect';",
    "export * from './reexport';",
    "const m = await import('./dynamic');",
    "const n = require('./required');",
    "const s = 'from \"./in-a-string\"';",
    "import { test } from '@playwright/test';",
  ].join('\n');
  assert.deepEqual(importSpecifiers(source), [
    '../../support/fixtures', './types', './side-effect', './reexport', './dynamic', './required', '@playwright/test',
  ]);
});

test('relative imports resolve like TypeScript; packages are not files; a missing file is an error, not a skip', () => {
  const files = new Set(['support/fixtures.ts', 'support/db/index.ts', 'data/values.json', 'pages/page.ts']);
  const isFile = (f) => files.has(f);
  assert.equal(resolveImport('tests/us-05/a.spec.ts', '../../support/fixtures', isFile), 'support/fixtures.ts');
  assert.equal(resolveImport('support/fixtures.ts', './db', isFile), 'support/db/index.ts');
  assert.equal(resolveImport('support/fixtures.ts', '../data/values.json', isFile), 'data/values.json');
  assert.equal(resolveImport('support/fixtures.ts', '../pages/page.js', isFile), 'pages/page.ts');
  assert.equal(resolveImport('support/fixtures.ts', 'pg', isFile), null);
  assert.equal(resolveImport('support/fixtures.ts', 'node:fs', isFile), null);
  assert.throws(() => resolveImport('support/fixtures.ts', './gone', isFile), /resolves to no file/);
  assert.throws(() => resolveImport('support/fixtures.ts', '../../../outside', isFile), /leaves the repository/);
});

test('import closure follows shared files transitively, once each, and stops at leaf files', () => {
  const sources = {
    'tests/a.spec.ts': "import { x } from '../support/x';\nimport { p } from '../pages/p';",
    'tests/b.spec.ts': "import { p } from '../pages/p';",
    'support/x.ts': "import { y } from './y';\nimport { app } from '../app_src/lib';",
    'support/y.ts': "import { x } from './x';",
    'pages/p.ts': "import { test } from '@playwright/test';",
    'app_src/lib.ts': "import { deep } from './deep';",
  };
  const read = (f) => sources[f];
  const isFile = (f) => f in sources;
  assert.deepEqual(importClosure(['tests/a.spec.ts'], read, isFile, (f) => f.startsWith('app_src/')), [
    'app_src/lib.ts', 'pages/p.ts', 'support/x.ts', 'support/y.ts', 'tests/a.spec.ts',
  ]);
  assert.deepEqual(importClosure(['tests/b.spec.ts'], read, isFile), ['pages/p.ts', 'tests/b.spec.ts']);
});

test('batch spec files: ran with a batch tag in a record, or name a batch id in the source; only files that exist', () => {
  const ids = new Set(['TC-05-01', 'TC-05-02']);
  const records = [
    { tests: [{ file: 'us-05/a.spec.ts', tags: ['@TC-05-01'] }, { file: 'us-05/other.spec.ts', tags: ['@TC-05-30'] }] },
    { tests: [{ file: 'us-07/c.spec.ts', tags: ['@US-07', '@TC-05-02'] }, { file: 'us-05/deleted.spec.ts', tags: ['@TC-05-02'] }] },
  ];
  const sources = new Map([
    ['tests/us-05/a.spec.ts', ''],
    ['tests/us-05/other.spec.ts', "test('x', { tag: ['@TC-05-30'] }, () => {});"],
    ['tests/us-07/c.spec.ts', ''],
    ['tests/us-05/new.spec.ts', "test('y', { tag: ['@TC-05-02'] }, () => {});"],
    ['tests/us-05/near.spec.ts', "test('z', { tag: ['@TC-05-021'] }, () => {});"],
  ]);
  assert.deepEqual(batchSpecFiles(records, ids, sources), ['tests/us-05/a.spec.ts', 'tests/us-05/new.spec.ts', 'tests/us-07/c.spec.ts']);
});

test('a record proves a batch only when every batch input has the same fingerprint; other files may differ', () => {
  const files = { 'tests/a.spec.ts': 'a1', 'support/x.ts': 'x1' };
  assert.equal(recordMatches({ inputs: { 'tests/a.spec.ts': 'a1', 'support/x.ts': 'x1', 'tests/b.spec.ts': 'b9' } }, files), true);
  assert.equal(recordMatches({ inputs: { 'tests/a.spec.ts': 'a1', 'support/x.ts': 'x2' } }, files), false, 'shared file changed');
  assert.equal(recordMatches({ inputs: { 'tests/a.spec.ts': 'a1' } }, files), false, 'file the record did not have');
  assert.equal(recordMatches({}, files), false);
});

test('the batch fingerprint of this repository covers the judges of a run and only run inputs', () => {
  const specs = [...specSourcesNow().keys()];
  assert.ok(specs.length > 0);
  const one = batchInputsNow([specs[0]]);
  assert.deepEqual(one.outside, []);
  assert.ok(Object.keys(one.files).includes(specs[0]));
  assert.ok(Object.keys(one.files).includes('playwright.config.ts'));
  assert.ok(Object.keys(one.files).some((f) => f.startsWith('scripts/app-clock/')));
  assert.ok(Object.keys(one.files).every((f) => RUN_INPUTS.some((entry) => f === entry || f.startsWith(`${entry}/`))));
  assert.ok(!Object.keys(one.files).some((f) => specs.includes(f) && f !== specs[0]), 'no other spec file');
  for (const judge of RUN_JUDGES) assert.ok(RUN_INPUTS.includes(judge), `${judge} is a run input`);
});

test('the gate\'s shared state covers shared code, run judges and helpers in tests/, not spec files', () => {
  const files = Object.keys(sharedStateNow('a'.repeat(40)).files);
  assert.ok(files.some((f) => f.startsWith('support/')));
  assert.ok(files.includes('playwright.config.ts'));
  assert.ok(!files.some((f) => /\.spec\.ts$/.test(f)));
});

test('gate: whole suite once when nothing shared changed, 3× after a change of app, shared code or a run judge', () => {
  const previous = { appCommit: 'a'.repeat(40), files: { 'support/x.ts': '1', 'playwright.config.ts': '2' } };
  assert.deepEqual(fullRunsDecision(previous, structuredClone(previous)), { runs: 1, reasons: [] });
  assert.deepEqual(fullRunsDecision(previous, { ...previous, appCommit: 'b'.repeat(40) }).runs, 3);
  assert.deepEqual(fullRunsDecision(previous, { ...previous, files: { ...previous.files, 'support/x.ts': '9' } }), { runs: 3, reasons: ['changed: support/x.ts'] });
  assert.deepEqual(fullRunsDecision(previous, { ...previous, files: { ...previous.files, 'pages/new.ts': '3' } }).reasons, ['new: pages/new.ts']);
  assert.deepEqual(fullRunsDecision(previous, { ...previous, files: { 'support/x.ts': '1' } }).reasons, ['removed: playwright.config.ts']);
  assert.deepEqual(fullRunsDecision(undefined, previous), { runs: 3, reasons: ['the last passed gate kept no shared state'] });
  assert.deepEqual(fullRunsDecision({ passedAt: 'x' }, previous).runs, 3);
});

test('verdict over one gate run: passed once is enough there; check:done still needs three', () => {
  const key = 'us-05/a.spec.ts › t';
  const record = (runId, status) => ({ runId, tests: [{ file: 'us-05/a.spec.ts', title: 't', status, error: null }] });
  assert.deepEqual(runVerdicts([key], [record('1', 'passed')], new Map(), 1).map((v) => v.ok), [true]);
  assert.deepEqual(runVerdicts([key], [record('1', 'passed')], new Map()).map((v) => v.ok), [false]);
  assert.match(runVerdicts([key], [record('1', 'failed')], new Map(), 1)[0].text, /failed its last 1 runs/);
});

test('test case ids are collected from every batch text', () => {
  const batch = (ids) => `# Test casy: x\n${ids.map((id) => `## ${id}: t\n- **AK:** US-05/AK1`).join('\n')}`;
  assert.deepEqual([...testCaseIds([batch(['TC-05-01', 'TC-05-02']), batch(['TC-02-61']), '# README'])], ['TC-05-01', 'TC-05-02', 'TC-02-61']);
});
