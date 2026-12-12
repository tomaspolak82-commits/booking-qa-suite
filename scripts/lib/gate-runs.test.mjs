// Unit tests of the gate's test selection (part 4b and part 5): run with `npm run test:scripts`. No database.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runProblems } from './batch.mjs';
import { repeatProblems, specFingerprints, testAtLine, testsToRepeat } from './gate-runs.mjs';
import { gateOptionsProblem } from './run-suite.mjs';

const t = (id, file, line, tags, title = id) => ({ id, file, line, tags, title });
const LISTED = [
  t('a1', 'us-03/cutoff.spec.ts', 10, ['US-03', 'US-03/AK1']),
  t('a2', 'us-03/cutoff.spec.ts', 40, ['US-03', 'US-03/AK2']),
  t('a3', 'us-03/cutoff.spec.ts', 80, ['US-03', 'US-03/AK10']),
  t('b1', 'us-04/gaps.spec.ts', 5, ['US-04', 'US-04/AK1']),
];

test('a mutant runs the test declared last at or before its expectFail line, in the same file', () => {
  assert.equal(testAtLine(LISTED, { file: 'us-03/cutoff.spec.ts', line: 37 }, '@US-03/AK1').test.id, 'a1');
  assert.equal(testAtLine(LISTED, { file: 'us-03/cutoff.spec.ts', line: 40 }, '@US-03/AK2').test.id, 'a2');
  assert.equal(testAtLine(LISTED, { file: 'us-03/cutoff.spec.ts', line: 200 }, '@US-03/AK10').test.id, 'a3');
});

test('no test before the line, or a test without the mutant tag, is a problem, never another test', () => {
  assert.match(testAtLine(LISTED, { file: 'us-03/cutoff.spec.ts', line: 3 }, '@US-03/AK1').problem, /no listed test/);
  assert.match(testAtLine(LISTED, { file: 'us-05/other.spec.ts', line: 30 }, '@US-05/AK1').problem, /no listed test/);
  // AK1 must not match AK10: the tag is compared whole.
  const wrongTag = testAtLine(LISTED, { file: 'us-03/cutoff.spec.ts', line: 90 }, '@US-03/AK1');
  assert.equal(wrongTag.test, null);
  assert.match(wrongTag.problem, /does not carry the mutant's tag @US-03\/AK1/);
});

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
  assert.equal(gateOptionsProblem({ listed: LISTED, only: [LISTED[0]], lean: true }, '@US-03/AK1'), null);
  assert.equal(gateOptionsProblem({ listed: LISTED, only: [LISTED[1]], repeatEach: 10 }), null);
  assert.match(gateOptionsProblem({ listed: [] }), /non-empty/);
  assert.match(gateOptionsProblem({ listed: LISTED }, '@US-03'), /tag cannot be combined/);
  assert.match(gateOptionsProblem({ listed: LISTED, only: [t('x', 'f', 1, [])] }), /entries of gate.listed/);
  assert.match(gateOptionsProblem({ listed: LISTED, only: [LISTED[0]], repeatEach: 1 }), /at least 2/);
});

test('a run that executed tests it did not expect is a run problem; older records without the field are not', () => {
  const summary = { expected: 1, executed: 1, skipped: 0, missing: [], notExpectedToPass: [], reportErrors: [] };
  assert.deepEqual(runProblems({ summary }), []);
  assert.deepEqual(runProblems({ summary: { ...summary, extra: [] } }), []);
  assert.deepEqual(runProblems({ summary: { ...summary, extra: ['x:chromium'] } }), ['executed without being expected: x:chromium']);
});
