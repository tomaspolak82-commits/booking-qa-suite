// Unit tests of the shared mutant run (lib/mutant.mjs) and of who may skip the clean run: `npm run test:scripts`.
// Nothing here applies a mutant or touches app_src.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { mutationProof } from './batch.mjs';
import { ROOT } from './config.mjs';
import { GATE_CLEAN_RUN, judgeMutantRun, KILLED, mutantExit, mutantProblem, mutantResult, runMutant } from './mutant.mjs';
import { EXIT } from './run-suite.mjs';

const mutant = (over = {}) => ({
  id: 'US-01-AK1-x',
  ak: 'US-01/AK1',
  tag: '@US-01/AK1',
  description: 'd',
  file: 'src/a.ts',
  find: 'a',
  replace: 'b',
  expectFail: { file: 'us-01/a.spec.ts', line: 10 },
  ...over,
});
const failed = (file, line) => ({ title: 't', status: 'failed', error: { message: 'm', location: { file, line } } });
const record = (tests, expected = tests.length) => ({ runId: 'r-mutant', inputsHash: 'h', tests, summary: { expected } });
const verdict = (tests, expected) => judgeMutantRun(mutant(), record(tests, expected)).verdict;

test('mutant fields: a broken or escaping mutant is refused before app_src is read', () => {
  assert.equal(mutantProblem(mutant()), null);
  assert.match(mutantProblem(mutant({ id: '' })), /"id"/);
  assert.match(mutantProblem(mutant({ expectFail: { file: 'a', line: '10' } })), /expectFail/);
  assert.match(mutantProblem(mutant({ tag: '@US-01 || true' })), /not allowed/);
  assert.match(mutantProblem(mutant({ replace: 'a' })), /the same/);
  for (const file of ['../scripts/gate.mjs', 'tests/us-01/a.spec.ts', 'node_modules/x.js', '.next\\x.js']) {
    assert.match(mutantProblem(mutant({ file })), /outside the app source/, file);
  }
  assert.match(mutantProblem(null), /JSON object/);
});

test('verdict: killed at the expected line, elsewhere, survived, invalid, environment', () => {
  assert.equal(verdict([failed(join(ROOT, 'tests', 'us-01', 'a.spec.ts'), 10)]), KILLED, 'absolute path made relative to tests/');
  assert.equal(verdict([failed('us-01/a.spec.ts', 11)]), 'killed elsewhere');
  assert.equal(verdict([{ title: 't', status: 'passed' }]), 'survived');
  assert.equal(judgeMutantRun(mutant(), undefined).verdict, 'invalid mutant (app did not build)');
  const noLocation = { title: 't', status: 'failed', error: null };
  assert.match(verdict([noLocation, noLocation]), /^BLOKOVÁNO/);
});

test('manual run: the clean run decides together with the verdict', () => {
  const base = { mutant: mutant(), verdict: KILLED, failures: [], mutantRecord: record([]), recordedAt: 'x' };
  const passed = mutantResult({ ...base, clean: { exit: EXIT.PASSED, record: { runId: 'r-clean' } } });
  assert.equal(passed.cleanRun, 'r-clean');
  assert.equal(passed.cleanPassed, true);
  assert.equal('gateRuns' in passed, false);
  assert.equal(mutantExit(passed), EXIT.PASSED);
  assert.equal(mutantExit(mutantResult({ ...base, clean: { exit: EXIT.FAILED, record: { runId: 'r-clean' } } })), EXIT.FAILED, 'clean run failed');
  assert.equal(mutantExit(mutantResult({ ...base, clean: null })), EXIT.FAILED, 'no clean run and no gate runs');
  assert.equal(mutantExit(mutantResult({ ...base, verdict: 'survived', clean: { exit: EXIT.PASSED, record: { runId: 'r' } } })), EXIT.FAILED);
});

test('gate run: no clean run, the result says so and names the part 4 runs', () => {
  const gateRuns = ['g-1', 'g-2', 'g-3'];
  const result = mutantResult({ mutant: mutant(), verdict: KILLED, failures: [], mutantRecord: record([]), clean: null, gateRuns, recordedAt: 'x' });
  assert.equal(result.cleanRun, GATE_CLEAN_RUN);
  assert.equal(result.cleanPassed, null);
  assert.deepEqual(result.gateRuns, gateRuns);
  assert.equal(mutantExit(result), EXIT.PASSED);
  assert.equal(mutantExit({ ...result, verdict: 'killed elsewhere' }), EXIT.FAILED);
  assert.equal(mutantExit({ ...result, gateRuns: undefined }), EXIT.FAILED, 'gate marker without the part 4 runs');
  assert.equal(mutantExit({ ...result, verdict: 'BLOKOVÁNO (x)' }), EXIT.BLOCKED);
});

test('a gate result is no seen-to-fail proof for check:done, which needs its own clean run', () => {
  const t = { title: 't', file: 'us-01/a.spec.ts' };
  const failures = [{ test: 't', file: 'us-01/a.spec.ts', line: 10 }];
  const result = mutantResult({ mutant: mutant(), verdict: KILLED, failures, mutantRecord: record([]), clean: null, gateRuns: ['g-1'], recordedAt: 'x' });
  const inputs = { 'tests/us-01/a.spec.ts': 'h' };
  assert.equal(mutationProof(t, [{ result, mutantInputs: inputs, cleanInputs: inputs }], inputs).ok, false);
});

test('only a non-empty list of part 4 run ids skips the clean run; anything else is refused before app_src', async () => {
  for (const gateRuns of [[], 'g-1', [''], [1], null]) {
    await assert.rejects(runMutant('mutants/none.json', { gateRuns }), TypeError, JSON.stringify(gateRuns));
  }
  // The gate's list of part 4 and its run ids come together.
  await assert.rejects(runMutant('mutants/none.json', { gateRuns: ['g-1'] }), TypeError);
  await assert.rejects(runMutant('mutants/none.json', { gateList: [{ id: 'a' }] }), TypeError);
});

test('npm run mutate has no switch that skips the clean run', () => {
  const mutate = join(ROOT, 'scripts', 'mutate.mjs');
  for (const extra of ['--no-clean', '--gate', '--gate-runs=g-1']) {
    // Refused while reading the arguments, before the environment or app_src is looked at.
    const run = spawnSync(process.execPath, [mutate, 'mutants/none.json', extra], { cwd: ROOT, encoding: 'utf8' });
    assert.equal(run.status, EXIT.REFUSED, `${extra}: ${run.stderr}`);
  }
  const source = readFileSync(mutate, 'utf8').replace(/^\s*\/\/.*$/gm, '');
  assert.match(source, /runMutant\(mutantPath\)/, 'mutate.mjs calls runMutant without options');
  assert.doesNotMatch(source, /gateRuns|process\.env/, 'no other way in');
});

test('the gate runs mutants in its own process through runMutant, with the part 4 runs', () => {
  const source = readFileSync(join(ROOT, 'scripts', 'gate.mjs'), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  assert.match(source, /runMutant\(.*, \{ gateRuns, gateList: listed \}\)/);
  assert.match(source, /inputsFingerprint\(/, 'checks the inputs fingerprint after the mutants');
  assert.doesNotMatch(source, /mutate\.mjs/, 'no child process with its own clean run');
});
