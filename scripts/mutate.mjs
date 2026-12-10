// Seen-to-fail proof of a test (plan, section 3): applies one described change (mutant) to one file in app_src,
// runs the tests of one criterion, restores the file and checks the clean app passes again.
// The only allowed way to change app_src. The mutant is restored also on error or Ctrl+C.
//
// Usage: npm run mutate -- mutants/<id>.json
// Mutant file: { "id", "ak", "tag", "description", "file" (relative to app_src), "find", "replace",
//                "expectFail": { "file" (relative to tests/), "line" } }
// Exit codes: 0 killed at the expected line, 1 survived / killed elsewhere / not restored, 2 refused, 3 BLOKOVÁNO.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, normalize, relative } from 'node:path';
import { APP_DIR, ROOT } from './lib/config.mjs';
import { loadSuiteEnv } from './lib/env.mjs';
import { appState, EXIT, runSuite, TAG_PATTERN } from './lib/run-suite.mjs';

const RESULTS_DIR = join(ROOT, 'reports', 'mutations');

function refuse(message) {
  console.error(`x ${message}`);
  process.exit(EXIT.REFUSED);
}

const [mutantPath, ...rest] = process.argv.slice(2);
if (!mutantPath || rest.length > 0) refuse('Usage: npm run mutate -- mutants/<id>.json');
const mutant = JSON.parse(readFileSync(mutantPath, 'utf8'));
for (const field of ['id', 'ak', 'tag', 'description', 'file', 'find', 'replace']) {
  if (typeof mutant[field] !== 'string' || mutant[field] === '') refuse(`mutant field "${field}" must be a non-empty string`);
}
if (typeof mutant.expectFail?.file !== 'string' || !Number.isInteger(mutant.expectFail?.line)) refuse('mutant needs expectFail: { file, line }');
if (!TAG_PATTERN.test(mutant.tag)) refuse(`tag ${mutant.tag} is not allowed`);
if (mutant.find === mutant.replace) refuse('find and replace are the same');

const target = normalize(mutant.file);
if (isAbsolute(target) || target.startsWith('..') || /^(tests|\.github|node_modules|\.next)[\\/]/.test(target)) refuse(`file ${mutant.file} is outside the app source`);
const targetPath = join(APP_DIR, target);

// A missing environment is reported before app_src is touched.
const { blocked, problems } = loadSuiteEnv();
if (blocked) {
  console.error(`BLOKOVÁNO: ${problems.join('; ')}`);
  process.exit(EXIT.BLOCKED);
}

const before = appState();
if (!before.pinned || before.dirty) refuse(`app_src must be clean at the pinned commit before a mutant:\n${before.status}`);
const original = readFileSync(targetPath, 'utf8');
const occurrences = original.split(mutant.find).length - 1;
if (occurrences !== 1) refuse(`"find" occurs ${occurrences}× in ${mutant.file}, it must occur exactly once`);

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
  mutated = await runSuite({ tag: mutant.tag, allowDirtyApp: true, label: `mutant-${mutant.id}` });
} finally {
  restore();
}
const after = appState();
if (!after.pinned || after.dirty) {
  console.error(`x app_src NOT clean after restoring ${mutant.file}:\n${after.status}`);
  process.exit(EXIT.FAILED);
}
console.log(`✔ ${mutant.file} restored, app_src clean`);

if (mutated.exit === EXIT.BLOCKED || mutated.exit === EXIT.REFUSED) {
  console.error(mutated.message);
  process.exit(mutated.exit);
}

// Where did the tests fail on the mutant?
const failures = (mutated.record?.tests ?? [])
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
const allFailed = mutated.record && failures.length === mutated.record.summary.expected && failures.every((f) => f.line === null);

let verdict;
if (!mutated.record) verdict = 'invalid mutant (app did not build)';
else if (allFailed) verdict = 'BLOKOVÁNO (every test failed without an assertion location: app not running?)';
else if (failures.length === 0) verdict = 'survived';
else if (expectedHit) verdict = 'killed at the expected line';
else verdict = 'killed elsewhere';

console.log('- clean app again, the same tests must pass ...');
const clean = await runSuite({ tag: mutant.tag, label: `after-${mutant.id}` });

const result = {
  mutant,
  verdict,
  failures,
  mutantRun: mutated.record?.runId ?? null,
  cleanRun: clean.record?.runId ?? null,
  cleanPassed: clean.exit === EXIT.PASSED,
  testInputsHash: mutated.record?.inputsHash ?? null,
  recordedAt: new Date().toISOString(),
};
mkdirSync(RESULTS_DIR, { recursive: true });
const resultFile = join(RESULTS_DIR, `${mutant.id}-${result.recordedAt.replace(/[:.]/g, '-')}.json`);
writeFileSync(resultFile, `${JSON.stringify(result, null, 2)}\n`);

console.log(`${verdict === 'killed at the expected line' && result.cleanPassed ? '✔' : 'x'} ${mutant.id}: ${verdict}; clean run ${result.cleanPassed ? 'passed' : 'FAILED'}`);
for (const f of failures) console.log(`  failed: ${f.file}:${f.line} ${f.message ?? ''}`);
console.log(`  result: ${relative(ROOT, resultFile)}`);
if (verdict.startsWith('BLOKOVÁNO')) process.exit(EXIT.BLOCKED);
process.exit(verdict === 'killed at the expected line' && result.cleanPassed ? EXIT.PASSED : EXIT.FAILED);
