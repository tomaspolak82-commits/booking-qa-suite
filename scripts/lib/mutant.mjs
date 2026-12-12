// One mutant run (plan, section 3), shared by scripts/mutate.mjs and gate part 5: applies one described change to one
// file in app_src, runs the tests of one criterion, restores the file (also on error or Ctrl+C) and checks app_src is
// clean at the pinned commit again.
//
// The clean run after the mutant (same tests on the restored app) is skipped only when the caller passes the run ids of
// gate part 4, which ran the whole suite on the clean app three times with the same inputs (docs/decisions.md,
// 2026-12-11: Rychlejší brána). mutate.mjs never passes them and takes no switches, so a manual run always has its
// clean run. A result written without one says so: cleanRun = GATE_CLEAN_RUN, cleanPassed = null, which check:done
// (lib/batch.mjs, mutationProof) does not accept as a proof. In the gate the mutant run also has only the test that holds
// expectFail, uses the list part 4 made and no trace or screenshots (docs/decisions.md, 2026-12-12: krok A); the result
// names that test in onlyTest.
//
// Mutant file: { "id", "ak", "tag", "description", "file" (relative to app_src), "find", "replace",
//                "expectFail": { "file" (relative to tests/), "line" } }
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, normalize, relative } from 'node:path';
import { APP_DIR, ROOT } from './config.mjs';
import { testAtLine } from './gate-runs.mjs';
import { appState, EXIT, runSuite, TAG_PATTERN } from './run-suite.mjs';
import { adminProblem } from './test-db.mjs';

export const RESULTS_DIR = join(ROOT, 'reports', 'mutations');
export const GATE_CLEAN_RUN = 'covered by gate part 4';
export const KILLED = 'killed at the expected line';

// Problem with the mutant's own fields, or null. Does not read app_src.
export function mutantProblem(mutant) {
  if (mutant === null || typeof mutant !== 'object') return 'the mutant file must hold a JSON object';
  for (const field of ['id', 'ak', 'tag', 'description', 'file', 'find', 'replace']) {
    if (typeof mutant[field] !== 'string' || mutant[field] === '') return `mutant field "${field}" must be a non-empty string`;
  }
  if (typeof mutant.expectFail?.file !== 'string' || !Number.isInteger(mutant.expectFail?.line)) return 'mutant needs expectFail: { file, line }';
  if (!TAG_PATTERN.test(mutant.tag)) return `tag ${mutant.tag} is not allowed`;
  if (mutant.find === mutant.replace) return 'find and replace are the same';
  const target = normalize(mutant.file);
  if (isAbsolute(target) || target.startsWith('..') || /^(tests|\.github|node_modules|\.next)[\\/]/.test(target)) return `file ${mutant.file} is outside the app source`;
  return null;
}

// Where the tests failed on the mutant and what that means. record: the mutant run's record, or undefined/null when the
// app did not build. Returns { failures, verdict }.
export function judgeMutantRun(mutant, record) {
  const failures = (record?.tests ?? [])
    .filter((t) => t.status !== 'passed' && t.status !== 'skipped')
    .map((t) => ({
      test: t.title,
      // Playwright reports the location of the failed check; made relative to tests/ like expectFail.file.
      file: t.error?.location
        ? (isAbsolute(t.error.location.file) ? relative(join(ROOT, 'tests'), t.error.location.file) : t.error.location.file).replaceAll('\\', '/')
        : null,
      line: t.error?.location?.line ?? null,
      message: t.error?.message ?? null,
    }));
  const expectedHit = failures.some((f) => f.file === mutant.expectFail.file && f.line === mutant.expectFail.line);
  const allFailed = record && failures.length === record.summary.expected && failures.every((f) => f.line === null);

  let verdict;
  if (!record) verdict = 'invalid mutant (app did not build)';
  else if (allFailed) verdict = 'BLOKOVÁNO (every test failed without an assertion location: app not running?)';
  else if (failures.length === 0) verdict = 'survived';
  else if (expectedHit) verdict = KILLED;
  else verdict = 'killed elsewhere';
  return { failures, verdict };
}

// The result file's content. clean: the clean run's runSuite result (manual run) or null (gate, gateRuns given).
// onlyTest: the one test the gate ran ("tests/<file>:<declaration line>"), or undefined for a manual run of the tag.
export function mutantResult({ mutant, verdict, failures, mutantRecord, clean, gateRuns, onlyTest, recordedAt }) {
  return {
    mutant,
    verdict,
    failures,
    mutantRun: mutantRecord?.runId ?? null,
    cleanRun: gateRuns ? GATE_CLEAN_RUN : (clean?.record?.runId ?? null),
    cleanPassed: gateRuns ? null : clean?.exit === EXIT.PASSED,
    ...(gateRuns ? { gateRuns } : {}),
    ...(onlyTest ? { onlyTest } : {}),
    testInputsHash: mutantRecord?.inputsHash ?? null,
    recordedAt,
  };
}

// Exit code of one mutant: killed at the expected line, and (manual run) the clean run after it passed.
export function mutantExit(result) {
  if (result.verdict.startsWith('BLOKOVÁNO')) return EXIT.BLOCKED;
  const cleanOk = result.cleanRun === GATE_CLEAN_RUN ? result.cleanPassed === null && Array.isArray(result.gateRuns) : result.cleanPassed === true;
  return result.verdict === KILLED && cleanOk ? EXIT.PASSED : EXIT.FAILED;
}

const validGateRuns = (gateRuns) => Array.isArray(gateRuns) && gateRuns.length > 0 && gateRuns.every((id) => typeof id === 'string' && id !== '');

// Runs one mutant. options.gateRuns: run ids of gate part 4, options.gateList: the tests part 4 listed (only the gate
// passes them; then no clean run, only the test holding expectFail runs, without trace and screenshots, lib/gate-runs.mjs).
// Returns { exit, message, verdict?, failures?, result?, resultFile?, testInputs? } and never exits the process, except
// on Ctrl+C/SIGTERM while the mutant is applied (file restored first, exit 130).
// testInputs: the test input fingerprints of the mutant run (record.inputs), or null when there is no record.
export async function runMutant(mutantPath, { gateRuns, gateList } = {}) {
  if (gateRuns !== undefined && !validGateRuns(gateRuns)) throw new TypeError('gateRuns must be the non-empty list of gate part 4 run ids');
  if ((gateRuns === undefined) !== (gateList === undefined)) throw new TypeError('gateRuns and gateList come together, from gate part 4');

  let mutant;
  try {
    mutant = JSON.parse(readFileSync(mutantPath, 'utf8'));
  } catch (error) {
    return { exit: EXIT.REFUSED, message: `x cannot read mutant ${mutantPath}: ${error.message}` };
  }
  const problem = mutantProblem(mutant);
  if (problem) return { exit: EXIT.REFUSED, message: `x ${problem}` };
  const target = normalize(mutant.file);
  const targetPath = join(APP_DIR, target);

  // A missing environment is reported before app_src is touched.
  const envProblem = adminProblem();
  if (envProblem) return { exit: EXIT.BLOCKED, message: `BLOKOVÁNO: ${envProblem}` };

  const before = appState();
  if (!before.pinned || before.dirty) return { exit: EXIT.REFUSED, message: `x app_src must be clean at the pinned commit before a mutant:\n${before.status}` };
  let original;
  try {
    original = readFileSync(targetPath, 'utf8');
  } catch (error) {
    return { exit: EXIT.REFUSED, message: `x cannot read ${mutant.file} in app_src: ${error.message}` };
  }
  const occurrences = original.split(mutant.find).length - 1;
  if (occurrences !== 1) return { exit: EXIT.REFUSED, message: `x "find" occurs ${occurrences}× in ${mutant.file}, it must occur exactly once` };
  // Gate: only the test that holds expectFail (the verdict judges only that place; part 4 ran the whole suite clean).
  let gate;
  if (gateList) {
    const { test, problem: selectProblem } = testAtLine(gateList, mutant.expectFail, mutant.tag);
    if (selectProblem) return { exit: EXIT.FAILED, message: `x ${mutant.id}: ${selectProblem}` };
    gate = { listed: gateList, only: [test], lean: true };
  }

  const restore = () => spawnSync('git', ['-C', APP_DIR, 'checkout', '--', target.replaceAll('\\', '/')], { encoding: 'utf8' });
  const onSignal = () => {
    restore();
    process.exit(130);
  };
  process.on('SIGINT', onSignal);
  process.on('SIGTERM', onSignal);

  let mutated;
  try {
    writeFileSync(targetPath, original.replace(mutant.find, mutant.replace));
    console.log(`- mutant ${mutant.id} applied to ${mutant.file}`);
    mutated = await runSuite({ tag: mutant.tag, allowDirtyApp: true, label: `mutant-${mutant.id}`, gate });
  } finally {
    restore();
    process.off('SIGINT', onSignal);
    process.off('SIGTERM', onSignal);
  }
  const after = appState();
  if (!after.pinned || after.dirty) return { exit: EXIT.FAILED, message: `x app_src NOT clean after restoring ${mutant.file}:\n${after.status}` };
  console.log(`✔ ${mutant.file} restored, app_src clean`);

  if (mutated.exit === EXIT.BLOCKED || mutated.exit === EXIT.REFUSED) return { exit: mutated.exit, message: mutated.message };

  const { failures, verdict } = judgeMutantRun(mutant, mutated.record);

  let clean = null;
  if (!gateRuns) {
    console.log('- clean app again, the same tests must pass ...');
    clean = await runSuite({ tag: mutant.tag, label: `after-${mutant.id}` });
  }

  const onlyTest = gate ? `tests/${gate.only[0].file}:${gate.only[0].line}` : undefined;
  const result = mutantResult({ mutant, verdict, failures, mutantRecord: mutated.record, clean, gateRuns, onlyTest, recordedAt: new Date().toISOString() });
  mkdirSync(RESULTS_DIR, { recursive: true });
  const resultFile = join(RESULTS_DIR, `${mutant.id}-${result.recordedAt.replace(/[:.]/g, '-')}.json`);
  writeFileSync(resultFile, `${JSON.stringify(result, null, 2)}\n`);

  const exit = mutantExit(result);
  const cleanText = gateRuns ? `clean run ${GATE_CLEAN_RUN}` : `clean run ${result.cleanPassed ? 'passed' : 'FAILED'}`;
  return {
    exit,
    message: `${exit === EXIT.PASSED ? '✔' : 'x'} ${mutant.id}: ${verdict}; ${cleanText}`,
    verdict,
    failures,
    result,
    resultFile,
    testInputs: mutated.record?.inputs ?? null,
  };
}
