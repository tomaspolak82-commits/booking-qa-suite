// Done-check of procedure 2 (plan, section 6): test cases -> automated tests. Closes a batch.
//
// Usage: npm run check:done -- docs/test-cases/<batch>.md
//
// Reads only files and run records, starts nothing. Checks:
//   (1) procedure 1 is done: check-test-cases passes including Tomáš's approvals
//   (2) every automated test case has a test tagged with its id; no test points to an unknown test case
//   (3) lint: no forbidden construct in test code (the gate's lint), no locator in tests/, every test has expect(...)
//   (4) every test passed its last three runs on the current test inputs and the clean app (runs with problems outside
//       the tests, as the gate sees them, do not count), or ended "failed" in all three at the line an approved bug
//       report in docs/bugs/ gives for it
//   (5) every test was seen failing on a mutant at the expected line, with the current test inputs; a mutant whose
//       expectFail was moved onto the line where an earlier attempt failed does not count. Not asked of a test that
//       part 4 excused by a known bug: once the app is fixed it passes, the excuse goes and the mutant is asked for.
//   (6) the independent review docs/reviews/<batch>-tests.md names the current inputs fingerprint
// Exit codes: 0 done, 1 not done, 2 wrong usage.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { APP_COMMIT, ROOT, RUN_INPUTS, RUNS_DIR } from './lib/config.mjs';
import { honestProof, lintSpec, readKnownBugs, retargetedResults, runProblems, runVerdicts, tcTags, testKey } from './lib/batch.mjs';
import { combinedHash, hashFiles } from './lib/fingerprint.mjs';
import { lintTestCode } from './lib/lint-tests.mjs';
import { isAutomated, parseBatch } from './lib/test-cases.mjs';

const targets = process.argv.slice(2);
if (targets.length !== 1) {
  console.error('Usage: npm run check:done -- docs/test-cases/<batch>.md');
  process.exit(2);
}
const batchPath = relative(ROOT, join(process.cwd(), targets[0])).replaceAll('\\', '/');
if (!batchPath.startsWith('docs/test-cases/') || !existsSync(join(ROOT, batchPath))) {
  console.error(`Not a batch file in docs/test-cases/: ${targets[0]}`);
  process.exit(2);
}

const problems = [];
const fail = (message) => problems.push(message);
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const section = (title) => console.log(`\n${title}`);

section('(1) Test cases (procedure 1)');
const tc = spawnSync(process.execPath, [join(ROOT, 'scripts', 'check-test-cases.mjs'), batchPath], { cwd: ROOT, encoding: 'utf8' });
process.stdout.write(tc.stdout.replace(/^/gm, '  '));
if (tc.status !== 0) fail('check-test-cases did not pass');
const batch = parseBatch(readFileSync(join(ROOT, batchPath), 'utf8'));
const automated = batch.testCases.filter(isAutomated);
const batchIds = new Set(batch.testCases.map((t) => t.id));

// Valid run records: current test inputs, clean app at the pinned commit, no problem outside the tests (skipped,
// not executed, test.fail, errors outside tests: lib/batch.mjs runProblems, as the gate judges a run). Oldest first.
const currentInputs = hashFiles(RUN_INPUTS);
const inputsHash = combinedHash(currentInputs);
const sameInputs = (inputs) => JSON.stringify(inputs) === JSON.stringify(currentInputs);
const runRecord = (runId) => {
  const path = join(RUNS_DIR, runId ?? '', 'record.json');
  return runId && existsSync(path) ? readJson(path) : null;
};
const currentRecords = (existsSync(RUNS_DIR) ? readdirSync(RUNS_DIR) : [])
  .map(runRecord)
  .filter((r) => r && !r.app.dirty && r.app.commit === APP_COMMIT && sameInputs(r.inputs))
  .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
const problemRuns = currentRecords.filter((r) => runProblems(r).length > 0);
const records = currentRecords.filter((r) => runProblems(r).length === 0);

section('(2) Tests of the automated test cases');
const batchTests = new Map(); // key -> test (from the newest valid record that ran it)
for (const record of records) {
  for (const t of record.tests) if (tcTags(t.tags).some((id) => batchIds.has(id))) batchTests.set(testKey(t), t);
}
// A test tagged with this batch's numbering (TC-05-…) but an id the batch file does not have.
const prefixes = new Set([...batchIds].map((id) => id.slice(0, 6)));
for (const t of records.at(-1)?.tests ?? []) {
  for (const id of tcTags(t.tags)) {
    if (prefixes.has(id.slice(0, 6)) && !batchIds.has(id)) fail(`${testKey(t)}: tag ${id} is not a test case of the batch`);
  }
}
for (const testCase of automated) {
  const tests = [...batchTests.values()].filter((t) => tcTags(t.tags).includes(testCase.id));
  if (tests.length === 0) fail(`${testCase.id} (${testCase.layers.join(', ')}) has no test in a run on the current inputs (tag @${testCase.id})`);
  else console.log(`  ${testCase.id}: ${tests.map(testKey).join('; ')}`);
}
for (const testCase of batch.testCases.filter((t) => !isAutomated(t))) console.log(`  ${testCase.id}: not automated (${testCase.layers.join(', ')})`);

section('(3) Lint');
const lintProblems = problems.length;
for (const f of lintTestCode()) fail(`${f.file}:${f.line} [${f.rule}] ${f.why}`);
const specFiles = [...new Set([...batchTests.values()].map((t) => `tests/${t.file}`))];
for (const file of specFiles) {
  if (!existsSync(join(ROOT, file))) { fail(`${file}: file not found`); continue; }
  for (const f of lintSpec(file, readFileSync(join(ROOT, file), 'utf8'))) fail(`${f.file}:${f.line} [${f.rule}] ${f.why}`);
}
if (problems.length === lintProblems) console.log(`  ✔ gate lint clean, ${specFiles.length} spec file(s) without locators and with assertions`);

section('(4) Three runs on the current inputs');
// Same judgement as the gate (lib/batch.mjs: knownBugs, runVerdicts).
for (const r of problemRuns) console.log(`  ! run ${r.runId} not counted: ${runProblems(r).join('; ')}`);
const bugs = readKnownBugs();
for (const { file, key, why } of bugs.unapproved) {
  if (batchTests.has(key)) console.log(`  ! ${file} lists ${key} but ${why}`);
}
const knownBugTests = new Map(); // key -> report file, for tests part 4 excused by a known bug
for (const verdict of runVerdicts([...batchTests.keys()], records, bugs.known)) {
  if (verdict.ok) console.log(`  ✔ ${verdict.text}`);
  else fail(verdict.text);
  if (verdict.ok && verdict.knownBug) knownBugTests.set(verdict.key, verdict.knownBug);
}

section('(5) Seen failing on a mutant');
const MUTATIONS = join(ROOT, 'reports', 'mutations');
const mutationResults = (existsSync(MUTATIONS) ? readdirSync(MUTATIONS) : [])
  .filter((name) => name.endsWith('.json'))
  .map((name) => readJson(join(MUTATIONS, name)))
  .map((result) => ({ result, mutantInputs: runRecord(result.mutantRun)?.inputs ?? null, cleanInputs: runRecord(result.cleanRun)?.inputs ?? null }));
// A result whose expectFail was moved onto the line where an earlier attempt failed is no proof (lib/batch.mjs).
const retargeted = retargetedResults(mutationResults.map((e) => e.result));
const batchSpecs = new Set([...batchTests.values()].map((t) => t.file));
const where = (place) => `${place.file}:${place.line}`;
for (const { result, earlier } of retargeted) {
  if (batchSpecs.has(result.mutant.expectFail.file)) {
    const moved = `${where(earlier.mutant.expectFail)} to ${where(result.mutant.expectFail)}`;
    const attempt = `the attempt of ${earlier.recordedAt} failed ("${earlier.verdict}")`;
    console.log(`  ! mutant ${result.mutant.id}: expectFail moved from ${moved}, where ${attempt}; not counted as proof`);
  }
}
for (const [key, test] of batchTests) {
  const proof = honestProof(test, mutationResults, currentInputs);
  if (proof.ok) console.log(`  ✔ ${key} (mutant ${proof.mutant})`);
  else if (knownBugTests.has(key)) {
    console.log(`  - ${key}: no mutant asked while it fails on the known bug ${knownBugTests.get(key)}; after the app fix it must pass and get one`);
  } else if (proof.retargetedOnly) {
    fail(`${key}: killed only by a mutant whose expectFail was moved onto the line of an earlier failed attempt; write a mutant that fails at the AK check`);
  } else fail(`${key}: no mutant killed it at the expected line on the current inputs (npm run mutate -- mutants/<id>.json)`);
}

section('(6) Independent review');
const reviewPath = `docs/reviews/${basename(batchPath, '.md')}-tests.md`;
if (!existsSync(join(ROOT, reviewPath))) fail(`missing ${reviewPath} (test-reviewer's findings and how each was handled)`);
else if (!readFileSync(join(ROOT, reviewPath), 'utf8').includes(`Otisk vstupů: ${inputsHash}`)) {
  fail(`${reviewPath} does not name the current inputs ("Otisk vstupů: ${inputsHash}"): the review is older than the tests`);
} else console.log(`  ✔ ${reviewPath}`);

console.log(`\nInputs fingerprint: ${inputsHash}`);
for (const problem of problems) console.log(`FAIL ${problem}`);
console.log(problems.length === 0 ? 'RESULT: DONE' : `RESULT: NOT DONE (${problems.length} problems)`);
// The batch is closed by the gate, which only Tomáš runs; the agent passes this line on to him (Tomáš 2026-12-11).
if (problems.length === 0) console.log('NEXT: Dávka je hotová, teď Tomáš spustí `npm run gate` ve svém terminálu.');
process.exit(problems.length === 0 ? 0 : 1);
