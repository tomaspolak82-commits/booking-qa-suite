// Done-check of procedure 2 (plan, section 6): test cases -> automated tests. Closes a batch.
//
// Usage: npm run check:done -- docs/test-cases/<batch>.md
//
// Reads only files and run records, starts nothing. Checks:
//   (1) procedure 1 is done: check-test-cases passes including Tomáš's approvals
//   (2) every automated test case has a test tagged with its id; no test in the batch's spec files has a test case tag
//       that no file in docs/test-cases/ defines
//   (3) lint: no forbidden construct in test code (the gate's lint), no locator in tests/, every test has expect(...)
//   (4) every test passed its last three runs on the current batch inputs and the clean app (runs with problems outside
//       the tests, as the gate sees them, do not count), or ended "failed" in all three at the line an approved bug
//       report in docs/bugs/ gives for it
//   (5) the independent review docs/reviews/<batch>-tests.md names the current batch inputs fingerprint
// Batch inputs = the batch's spec files, every file they import and the judges of a run (lib/inputs.mjs).
// Exit codes: 0 done, 1 not done, 2 wrong usage.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { APP_COMMIT, ROOT, RUNS_DIR } from './lib/config.mjs';
import { lintSpec, readKnownBugs, runProblems, runVerdicts, tcTags, testKey } from './lib/batch.mjs';
import { batchInputsNow, batchSpecFiles, recordMatches, specSourcesNow } from './lib/inputs.mjs';
import { lintTestCode } from './lib/lint-tests.mjs';
import { allTestCaseIds, isAutomated, parseBatch } from './lib/test-cases.mjs';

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

// Batch inputs (docs/decisions.md, 2026-12-12: kratší brána a otisk vstupů po dávkách): the batch's spec files, what
// they import and the judges of a run (lib/inputs.mjs). A change in another batch's spec file leaves this batch alone.
const runRecord = (runId) => {
  const path = join(RUNS_DIR, runId ?? '', 'record.json');
  return runId && existsSync(path) ? readJson(path) : null;
};
const appRecords = (existsSync(RUNS_DIR) ? readdirSync(RUNS_DIR) : [])
  .map(runRecord)
  .filter((r) => r && !r.app.dirty && r.app.commit === APP_COMMIT)
  .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
const sources = specSourcesNow();
const specs = batchSpecFiles(appRecords, batchIds, sources);
const inputs = batchInputsNow(specs);
for (const file of inputs.outside) fail(`${file} is imported by the batch's tests but is no run input, so no run record can prove it`);
const specSet = new Set(specs);
const ranBatchTestElsewhere = (r) => r.tests.some((t) => !specSet.has(`tests/${t.file}`) && tcTags(t.tags).some((id) => batchIds.has(id)));

// Valid run records: the batch inputs unchanged, clean app at the pinned commit, no batch test in a spec file that is
// gone, no problem outside the tests (skipped, not executed, test.fail, errors outside tests: lib/batch.mjs
// runProblems, as the gate judges a run). Oldest first.
const currentRecords = appRecords.filter((r) => recordMatches(r, inputs.files) && !ranBatchTestElsewhere(r));
const problemRuns = currentRecords.filter((r) => runProblems(r).length > 0);
const records = currentRecords.filter((r) => runProblems(r).length === 0);

section('(2) Tests of the automated test cases');
console.log(`  spec files of the batch: ${specs.length === 0 ? 'none found' : specs.join(', ')}`);
const batchTests = new Map(); // key -> test (from the newest valid record that ran it)
for (const record of records) {
  for (const t of record.tests) if (tcTags(t.tags).some((id) => batchIds.has(id))) batchTests.set(testKey(t), t);
}
// A test in the batch's spec files tagged with a test case id that no file in docs/test-cases/ has. Tags of other
// batches (same story, or a TK with the same number) are fine: they are judged by their own batch.
// Checked in every valid record (a narrow last run, e.g. --tag @TC-nn-nn, must not hide one) and in the sources of the
// spec files (ids written literally, also in tests no valid run executed).
const knownIds = allTestCaseIds();
const unknownTags = new Set();
for (const t of records.flatMap((r) => r.tests)) {
  if (!specSet.has(`tests/${t.file}`)) continue;
  for (const id of tcTags(t.tags)) if (!knownIds.has(id)) unknownTags.add(`${testKey(t)}: tag ${id} has no test case in docs/test-cases/`);
}
for (const file of specs) {
  for (const [id] of sources.get(file).matchAll(/\bTC-\d{2}-\d{2}\b/g)) if (!knownIds.has(id)) unknownTags.add(`${file}: ${id} has no test case in docs/test-cases/`);
}
for (const text of unknownTags) fail(text);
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
for (const verdict of runVerdicts([...batchTests.keys()], records, bugs.known)) {
  if (verdict.ok) console.log(`  ✔ ${verdict.text}`);
  else fail(verdict.text);
}

section('(5) Independent review');
const reviewPath = `docs/reviews/${basename(batchPath, '.md')}-tests.md`;
if (!existsSync(join(ROOT, reviewPath))) fail(`missing ${reviewPath} (test-reviewer's findings and how each was handled)`);
else if (!readFileSync(join(ROOT, reviewPath), 'utf8').includes(`Otisk vstupů: ${inputs.hash}`)) {
  fail(`${reviewPath} does not name the current batch inputs ("Otisk vstupů: ${inputs.hash}"): the review is older than the tests`);
} else console.log(`  ✔ ${reviewPath}`);

console.log(`\nInputs fingerprint of the batch (${Object.keys(inputs.files).length} files): ${inputs.hash}`);
for (const problem of problems) console.log(`FAIL ${problem}`);
console.log(problems.length === 0 ? 'RESULT: DONE' : `RESULT: NOT DONE (${problems.length} problems)`);
// The batch is closed by the gate, which only Tomáš runs; the agent passes this line on to him (Tomáš 2026-12-11).
if (problems.length === 0) console.log('NEXT: Dávka je hotová, teď Tomáš spustí `npm run gate` ve svém terminálu.');
process.exit(problems.length === 0 ? 0 : 1);
