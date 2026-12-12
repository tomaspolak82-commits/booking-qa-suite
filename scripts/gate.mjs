// Gate that closes a batch (plan, section 3). Run by Tomáš in his own terminal, never by an agent.
// Parts: (1) judge files match the approved manifest, (2) lint and type check (tsc --noEmit) of test code, and the
//     TK-02/AK5 check of the app's module exports and server actions (lib/owner-guard.mjs),
// (3) app_src clean at the pinned commit,
// (4) the whole suite 3× with fixed settings, every listed test executed, nothing skipped, same inputs each time;
//     every test passed all three runs, or ended "failed" in all three at the line an approved report in docs/bugs/
//     gives for it (the same verdict as check:done, lib/batch.mjs),
// (4b) the tests in spec files new or changed since the last passed gate once more with --repeat-each 10, every
//     repetition passed (lib/gate-runs.mjs; known-bug tests of part 4 left out),
// (5) the mutants whose test or shared test code changed since the last passed gate run again and must be killed
//     at their expected line (lib/gate-mutants.mjs). Without the clean run after each mutant: part 4 ran the clean app
//     three times on the same inputs (lib/mutant.mjs, docs/decisions.md 2026-12-11: Rychlejší brána). Each mutant run
//     must have the test inputs of part 4, and after the last mutant the inputs fingerprint must equal part 4's.
//     Each mutant runs only the test that holds its expectFail, from the list run 1 of part 4 made, without trace and
//     screenshots (lib/gate-runs.mjs; docs/decisions.md 2026-12-12: zrychlení brány, krok A).
// Prints approvals recorded since the last passed gate, so an approval Tomáš did not make stands out, and the mutants
// removed or rewritten since then (lib/gate-mutants.mjs, mutantChanges).
// Exit codes: 0 passed, 1 failed, 3 BLOKOVÁNO (environment missing; parts 1–3 still reported).
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { APP_COMMIT, APP_DIR, ROOT } from './lib/config.mjs';
import { readKnownBugs, runProblems, runVerdicts, testKey } from './lib/batch.mjs';
import { combinedHash } from './lib/fingerprint.mjs';
import { mutantChanges, mutantFileHashes, mutantFingerprints, mutantsDue } from './lib/gate-mutants.mjs';
import { compareJudges, currentJudges, readManifest } from './lib/judges.mjs';
import { lintTestCode } from './lib/lint-tests.mjs';
import { REPEAT_EACH, repeatProblems, specFingerprints, testsToRepeat } from './lib/gate-runs.mjs';
import { runMutant } from './lib/mutant.mjs';
import { formatOwnerGuard } from './lib/owner-guard-report.mjs';
import { checkOwnerGuard } from './lib/owner-guard.mjs';
import { appState, EXIT, inputsFingerprint, runSuite } from './lib/run-suite.mjs';
import { strayConfigs, typeCheck } from './lib/typecheck.mjs';

const LAST_GATE = join(ROOT, 'reports', 'gate-last.json');
const RUNS = 3;
let failed = false;
const fail = (message) => {
  failed = true;
  console.log(`  x ${message}`);
};

console.log('Gate');

// New approvals since the last passed gate.
const lastGateState = existsSync(LAST_GATE) ? JSON.parse(readFileSync(LAST_GATE, 'utf8')) : null;
const lastGate = lastGateState?.passedAt ?? null;
const approvals = existsSync(join(ROOT, 'docs', 'approvals.json')) ? JSON.parse(readFileSync(join(ROOT, 'docs', 'approvals.json'), 'utf8')) : {};
const manifest = readManifest();
const recent = Object.entries(approvals).filter(([, a]) => !lastGate || a.approvedAt > lastGate);
if (manifest && (!lastGate || manifest.approvedAt > lastGate)) recent.push(['judge files (manifest)', { approvedAt: manifest.approvedAt }]);
console.log(`\nApprovals since the last passed gate (${lastGate ?? 'never'}): ${recent.length}`);
for (const [file, a] of recent) console.log(`  - ${a.approvedAt} ${file}`);
if (recent.length > 0) console.log('  Check that you made each of them yourself.');

// Mutants removed or rewritten since the last passed gate: only Tomáš removes a mutant, the gate makes it visible.
const mutantFiles = mutantFileHashes();
const mutantDiff = mutantChanges(mutantFiles, lastGateState?.mutantFiles, lastGateState?.mutants);
if (!mutantDiff.known) console.log('\nMutants removed or changed since the last passed gate: unknown (no passed gate yet)');
else {
  console.log(`\nMutants removed or changed since the last passed gate: ${mutantDiff.removed.length} removed, ${mutantDiff.changed.length} changed`);
  for (const file of mutantDiff.removed) console.log(`  - removed: ${file}`);
  for (const file of mutantDiff.changed) console.log(`  - changed: ${file}`);
  if (!lastGateState.mutantFiles) console.log('  (the last passed gate kept no file fingerprints, so rewritten mutants are known from the next gate on)');
  if (mutantDiff.removed.length + mutantDiff.changed.length > 0) console.log('  Check that you removed or approved each of them yourself.');
}

console.log('\n(1) Judge files against the approved manifest');
if (!manifest) fail('no manifest: run `npm run approve -- --judges` in your terminal');
else {
  const diff = compareJudges(manifest.files, currentJudges());
  for (const file of diff.changed) fail(`changed: ${file}`);
  for (const file of diff.added) fail(`new, not approved: ${file}`);
  for (const file of diff.removed) fail(`missing: ${file}`);
  if (diff.changed.length + diff.added.length + diff.removed.length === 0) console.log(`  ✔ ${Object.keys(manifest.files).length} files match (approved ${manifest.approvedAt})`);
}

console.log('\n(2) Lint and type check of tests/, pages/, data/, support/');
const findings = lintTestCode();
for (const f of findings) fail(`${f.file}:${f.line} [${f.rule}] ${f.text}  (${f.why})`);
if (findings.length === 0) console.log('  ✔ no forbidden constructs');
const types = typeCheck();
for (const f of types.findings) fail(`${f.file}:${f.line} [${f.code}] ${f.text}`);
if (types.error) fail(`type check did not run: ${types.error}`);
if (types.ok) console.log('  ✔ types check (tsc --noEmit, tsconfig.json)');
for (const file of strayConfigs()) fail(`${file}: own TypeScript settings in test code; only the root tsconfig.json (a judge file) applies`);
// TK-02/AK5: every module export classified, owner operations call requireOwner, server actions covered by HTTP tests.
const ownerGuard = checkOwnerGuard();
for (const line of formatOwnerGuard(ownerGuard)) console.log(line);
if (!ownerGuard.ok) fail(`TK-02/AK5 check failed (${ownerGuard.error ?? `${ownerGuard.problems.length} problems`}); details: npm run check:owner-guard`);

console.log('\n(3) app_src');
const app = appState();
if (!app.pinned) fail(`app_src is at ${app.commit}, expected ${APP_COMMIT}`);
if (app.dirty) fail(`app_src has changes:\n${app.status}`);
const appEnv = readdirSync(APP_DIR).filter((entry) => entry.startsWith('.env'));
if (appEnv.length > 0) fail(`app_src contains ${appEnv.join(', ')}`);
if (app.pinned && !app.dirty && appEnv.length === 0) console.log(`  ✔ clean at ${APP_COMMIT.slice(0, 7)}`);

console.log(`\n(4) Whole suite ${RUNS}×`);
let blocked = false;
const records = [];
let listed = null;
const knownBugKeys = new Set();
if (failed) console.log('  - not run: parts 1–3 must pass first');
else {
  const hashes = new Set();
  for (let i = 1; i <= RUNS; i++) {
    console.log(`  run ${i}/${RUNS}`);
    // Run 1 lists the tests; runs 2 and 3 and part 5 reuse that list (same inputs fingerprint, checked below).
    const result = await runSuite({ label: `gate-${i}`, ...(listed ? { gate: { listed } } : {}) });
    if (i === 1) listed = result.listed;
    console.log(`  ${result.message}`);
    if (result.exit === EXIT.BLOCKED || result.exit === EXIT.REFUSED) {
      blocked = result.exit === EXIT.BLOCKED;
      if (!blocked) fail(result.message);
      break;
    }
    if (!result.record) {
      fail(`run ${i} has no run record`);
      break;
    }
    for (const problem of runProblems(result.record)) fail(`run ${i}: ${problem}`);
    records.push(result.record);
    hashes.add(result.record.inputsHash);
  }
  if (hashes.size > 1) fail('test inputs changed between the runs');
  // Failed tests are judged like check:done does (lib/batch.mjs): failing in all three runs on a bug listed in an
  // approved report in docs/bugs/ is allowed, anything else is not.
  if (records.length === RUNS) {
    const bugs = readKnownBugs();
    const keys = [...new Set(records.flatMap((record) => record.tests.map(testKey)))];
    for (const { file, key, why } of bugs.unapproved) if (keys.includes(key)) console.log(`  ! ${file} lists ${key} but ${why}`);
    for (const verdict of runVerdicts(keys, records, bugs.known)) {
      if (!verdict.ok) fail(verdict.text);
      else if (verdict.text !== verdict.key) console.log(`  ✔ ${verdict.text}`);
      if (verdict.ok && verdict.knownBug) knownBugKeys.add(verdict.key);
    }
  }
}

// Three runs in a row catch a test that fails one time in ten only in 27 % of cases (docs/decisions.md 2026-12-12).
console.log(`\n(4b) New or changed tests ${REPEAT_EACH}×`);
const specs = specFingerprints();
if (failed || blocked) console.log('  - not run: parts 1–4 must pass first');
else if (!listed) fail('part 4 left no list of tests to repeat');
else {
  const due = testsToRepeat(listed, specs, lastGateState?.specs ?? null, knownBugKeys);
  if (!lastGateState?.specs) console.log('  the last passed gate kept no spec fingerprints: every test counts as new');
  if (due.length === 0) console.log('  - no spec file is new or changed since the last passed gate');
  else {
    console.log(`  ${due.length} tests in ${new Set(due.map((t) => t.file)).size} new or changed spec files, each ${REPEAT_EACH}×`);
    const result = await runSuite({ label: 'gate-repeat', gate: { listed, only: due, repeatEach: REPEAT_EACH } });
    console.log(`  ${result.message}`);
    if (result.exit === EXIT.BLOCKED) blocked = true;
    else if (!result.record) fail(`the repeat run has no run record (${result.message})`);
    else {
      if (result.record.inputsHash !== records[0].inputsHash) fail('the repeat run had other test inputs than part 4');
      for (const problem of [...runProblems(result.record), ...repeatProblems(result.record, due, REPEAT_EACH)]) fail(`repeat: ${problem}`);
    }
  }
}

console.log('\n(5) Mutants of changed tests');
const fingerprints = mutantFingerprints();
if (failed || blocked) console.log('  - not run: parts 1–4 must pass first');
else if (records.length !== RUNS) fail(`part 4 left ${records.length} run records, ${RUNS} needed for the mutants`);
else if (!listed) fail('part 4 left no list of tests for the mutants');
else {
  // Part 4 passed: three records with one inputs hash, all on the clean pinned app.
  const part4Hash = records[0].inputsHash;
  const part4Tests = combinedHash(records[0].inputs);
  const gateRuns = records.map((record) => record.runId);
  const due = mutantsDue(fingerprints, lastGateState?.mutants ?? null);
  const unchanged = Object.keys(fingerprints).length - due.length;
  console.log(`  ${due.length} due, ${unchanged} unchanged since the last passed gate; clean run ${gateRuns.join(', ')}`);
  for (const [i, file] of due.entries()) {
    console.log(`  mutant ${i + 1}/${due.length}: ${file}`);
    const run = await runMutant(join(ROOT, file), { gateRuns, gateList: listed });
    console.log(`    ${run.message}`);
    for (const f of run.failures ?? []) console.log(`      failed: ${f.file}:${f.line} ${f.message ?? ''}`);
    if (run.resultFile) console.log(`      result: ${relative(ROOT, run.resultFile)}`);
    if (run.testInputs && combinedHash(run.testInputs) !== part4Tests) {
      fail(`${file}: the test inputs differ from part 4 (a file in tests/, pages/, data/, support/ or a setting changed during the gate)`);
    }
    if (run.exit === EXIT.BLOCKED) {
      blocked = true;
      break;
    }
    if (run.exit !== EXIT.PASSED) fail(`${file} was not killed at its expected line (npm run mutate -- ${file})`);
  }
  // The proof without clean runs rests on part 4: the inputs after the mutants must be those part 4 tested.
  const end = appState();
  const endHash = inputsFingerprint(end).hash;
  if (!end.pinned || end.dirty) fail(`app_src is not clean at the pinned commit after the mutants:\n${end.status}`);
  if (endHash !== part4Hash) fail('the inputs fingerprint after the mutants differs from part 4');
  else console.log(`  ✔ inputs fingerprint unchanged since part 4 (${part4Hash.slice(0, 12)})`);
}

if (failed) {
  console.log('\nGATE FAILED');
  process.exit(EXIT.FAILED);
}
if (blocked) {
  console.log('\nGATE BLOKOVÁNO: the checks before passed, the suite or a mutant could not run');
  process.exit(EXIT.BLOCKED);
}
writeFileSync(LAST_GATE, `${JSON.stringify({ passedAt: new Date().toISOString(), mutants: fingerprints, mutantFiles, specs }, null, 2)}\n`);
console.log('\nGATE PASSED');
