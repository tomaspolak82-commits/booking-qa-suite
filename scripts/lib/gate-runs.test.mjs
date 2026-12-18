// Unit tests of the gate's test selection (part 4b): run with `npm run test:scripts`. No database.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runProblems } from './batch.mjs';
import { repeatProblems, specFingerprints, testsToRepeat } from './gate-runs.mjs';
import { gateOptionsProblem, TAG_PATTERN, testListText, testsFromReport } from './run-suite.mjs';

const t = (id, file, line, tags, title = id) => ({ id, file, line, tags, title });
const LISTED = [
  t('a1', 'us-03/cutoff.spec.ts', 10, ['US-03', 'US-03/AK1']),
  t('a2', 'us-03/cutoff.spec.ts', 40, ['US-03', 'US-03/AK2']),
  t('a3', 'us-03/cutoff.spec.ts', 80, ['US-03', 'US-03/AK10']),
  t('b1', 'us-04/gaps.spec.ts', 5, ['US-04', 'US-04/AK1']),
];

test('repeat: only tests in new or changed spec files, never the known-bug tests; no previous state means all', () => {
  const current = { 'us-03/cutoff.spec.ts': 'h2', 'us-04/gaps.spec.ts': 'g1' };
  assert.deepEqual(testsToRepeat(LISTED, current, { 'us-03/cutoff.spec.ts': 'h1', 'us-04/gaps.spec.ts': 'g1' }).map((x) => x.id), ['a1', 'a2', 'a3']);
  assert.deepEqual(testsToRepeat(LISTED, current, { 'us-03/cutoff.spec.ts': 'h2' }).map((x) => x.id), ['b1']);
  assert.deepEqual(testsToRepeat(LISTED, current, current), []);
  assert.deepEqual(testsToRepeat(LISTED, current, null).map((x) => x.id), ['a1', 'a2', 'a3', 'b1']);
  assert.deepEqual(testsToRepeat(LISTED, current, null, new Set(['us-03/cutoff.spec.ts › a2'])).map((x) => x.id), ['a1', 'a3', 'b1']);
});

test('repeat verdict: every repetition must run and pass', () => {
  const ok = { id: 'a1', status: 'passed', error: null };
  const bad = { id: 'a1', status: 'failed', error: { location: { line: 22 } } };
  assert.deepEqual(repeatProblems({ tests: Array(10).fill(ok) }, [LISTED[0]], 10), []);
  assert.deepEqual(repeatProblems({ tests: [...Array(9).fill(ok), bad] }, [LISTED[0]], 10), [
    'us-03/cutoff.spec.ts › a1: unstable, 1 of 10 repetitions did not pass (failed at line 22)',
  ]);
  assert.deepEqual(repeatProblems({ tests: Array(9).fill(ok) }, [LISTED[0]], 10), ['us-03/cutoff.spec.ts › a1: 9 of 10 repetitions ran']);
});

test('spec fingerprints cover the spec files under tests/, relative to tests/', () => {
  const specs = specFingerprints();
  assert.ok(Object.keys(specs).length > 0);
  for (const [file, hash] of Object.entries(specs)) {
    assert.match(file, /^[^/].*\.spec\.ts$/);
    assert.doesNotMatch(file, /^tests\//);
    assert.equal(typeof hash, 'string');
  }
});

test('gate options of runSuite are checked: the list of part 4, entries of it, a repeat of at least 2', () => {
  assert.equal(gateOptionsProblem(undefined, '@US-01'), null);
  assert.equal(gateOptionsProblem({ listed: LISTED }), null);
  assert.equal(gateOptionsProblem({ listed: LISTED, only: [LISTED[0]] }, '@US-03/AK1'), null);
  assert.equal(gateOptionsProblem({ listed: LISTED, only: [LISTED[1]], repeatEach: 10 }), null);
  assert.match(gateOptionsProblem({ listed: [] }), /non-empty/);
  assert.match(gateOptionsProblem({ listed: LISTED }, '@US-03'), /tag cannot be combined/);
  assert.match(gateOptionsProblem({ listed: LISTED, only: [t('x', 'f', 1, [])] }), /entries of gate.listed/);
  assert.match(gateOptionsProblem({ listed: LISTED, only: [LISTED[0]], repeatEach: 1 }), /at least 2/);
});

test('the repeat run selects tests by a test list: file › describes › title, from the report or the listing', () => {
  const spec = (title, line) => ({ id: title, title, file: 'us-03/cutoff.spec.ts', line, tags: [], tests: [{ projectName: 'chromium', expectedStatus: 'passed', results: [] }] });
  const report = { suites: [{ title: 'us-03/cutoff.spec.ts', specs: [spec('top', 3)], suites: [{ title: 'group', specs: [spec('inner', 9)] }] }] };
  const tests = testsFromReport(report);
  assert.deepEqual(tests.map((x) => x.titlePath), [['top'], ['group', 'inner']]);
  assert.equal(testListText(tests), 'us-03/cutoff.spec.ts › top\nus-03/cutoff.spec.ts › group › inner\n');
  // A listing kept before titlePath existed still gives a list (tests without describes).
  assert.equal(testListText([LISTED[0]]), 'us-03/cutoff.spec.ts › a1\n');
});

test('npm test accepts story, criterion, test case, smoke and core tags, nothing else', () => {
  for (const tag of ['@US-05', '@TK-02/AK5', '@TC-05-01', '@smoke', '@core']) assert.match(tag, TAG_PATTERN);
  for (const tag of ['@TC-5-1', '@TC-05-01/AK1', '@TC-05', 'TC-05-01', '@US-05|@US-06']) assert.doesNotMatch(tag, TAG_PATTERN);
});

test('a run that executed tests it did not expect is a run problem; older records without the field are not', () => {
  const summary = { expected: 1, executed: 1, skipped: 0, missing: [], notExpectedToPass: [], reportErrors: [] };
  assert.deepEqual(runProblems({ summary }), []);
  assert.deepEqual(runProblems({ summary: { ...summary, extra: [] } }), []);
  assert.deepEqual(runProblems({ summary: { ...summary, extra: ['x:chromium'] } }), ['executed without being expected: x:chromium']);
});
