// Gate that closes a batch (plan, section 3). Run by Tomáš in his own terminal, never by an agent.
// Parts: (1) judge files match the approved manifest, (2) lint of test code, (3) app_src clean at the pinned commit,
// (4) the whole suite 3× with fixed settings, every listed test executed, nothing skipped, same inputs each time.
// Prints approvals recorded since the last passed gate, so an approval Tomáš did not make stands out.
// Exit codes: 0 passed, 1 failed, 3 BLOKOVÁNO (environment missing; parts 1–3 still reported).
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { APP_COMMIT, APP_DIR, ROOT } from './lib/config.mjs';
import { compareJudges, currentJudges, readManifest } from './lib/judges.mjs';
import { lintTestCode } from './lib/lint-tests.mjs';
import { appState, EXIT, runSuite } from './lib/run-suite.mjs';

const LAST_GATE = join(ROOT, 'reports', 'gate-last.json');
const RUNS = 3;
let failed = false;
const fail = (message) => {
  failed = true;
  console.log(`  x ${message}`);
};

console.log('Gate');

// New approvals since the last passed gate.
const lastGate = existsSync(LAST_GATE) ? JSON.parse(readFileSync(LAST_GATE, 'utf8')).passedAt : null;
const approvals = existsSync(join(ROOT, 'docs', 'approvals.json')) ? JSON.parse(readFileSync(join(ROOT, 'docs', 'approvals.json'), 'utf8')) : {};
const manifest = readManifest();
const recent = Object.entries(approvals).filter(([, a]) => !lastGate || a.approvedAt > lastGate);
if (manifest && (!lastGate || manifest.approvedAt > lastGate)) recent.push(['judge files (manifest)', { approvedAt: manifest.approvedAt }]);
console.log(`\nApprovals since the last passed gate (${lastGate ?? 'never'}): ${recent.length}`);
for (const [file, a] of recent) console.log(`  - ${a.approvedAt} ${file}`);
if (recent.length > 0) console.log('  Check that you made each of them yourself.');

console.log('\n(1) Judge files against the approved manifest');
if (!manifest) fail('no manifest: run `npm run approve -- --judges` in your terminal');
else {
  const diff = compareJudges(manifest.files, currentJudges());
  for (const file of diff.changed) fail(`changed: ${file}`);
  for (const file of diff.added) fail(`new, not approved: ${file}`);
  for (const file of diff.removed) fail(`missing: ${file}`);
  if (diff.changed.length + diff.added.length + diff.removed.length === 0) console.log(`  ✔ ${Object.keys(manifest.files).length} files match (approved ${manifest.approvedAt})`);
}

console.log('\n(2) Lint of tests/, pages/, data/, support/');
const findings = lintTestCode();
for (const f of findings) fail(`${f.file}:${f.line} [${f.rule}] ${f.text}  (${f.why})`);
if (findings.length === 0) console.log('  ✔ no forbidden constructs');

console.log('\n(3) app_src');
const app = appState();
if (!app.pinned) fail(`app_src is at ${app.commit}, expected ${APP_COMMIT}`);
if (app.dirty) fail(`app_src has changes:\n${app.status}`);
const appEnv = readdirSync(APP_DIR).filter((entry) => entry.startsWith('.env'));
if (appEnv.length > 0) fail(`app_src contains ${appEnv.join(', ')}`);
if (app.pinned && !app.dirty && appEnv.length === 0) console.log(`  ✔ clean at ${APP_COMMIT.slice(0, 7)}`);

console.log(`\n(4) Whole suite ${RUNS}×`);
let blocked = false;
if (failed) console.log('  - not run: parts 1–3 must pass first');
else {
  const hashes = new Set();
  for (let i = 1; i <= RUNS; i++) {
    console.log(`  run ${i}/${RUNS}`);
    const result = await runSuite({ label: `gate-${i}` });
    console.log(`  ${result.message}`);
    if (result.exit === EXIT.BLOCKED || result.exit === EXIT.REFUSED) {
      blocked = result.exit === EXIT.BLOCKED;
      if (!blocked) fail(result.message);
      break;
    }
    if (result.exit !== EXIT.PASSED) fail(`run ${i} did not pass`);
    if (result.record) hashes.add(result.record.inputsHash);
  }
  if (hashes.size > 1) fail('test inputs changed between the runs');
}

if (failed) {
  console.log('\nGATE FAILED');
  process.exit(EXIT.FAILED);
}
if (blocked) {
  console.log('\nGATE BLOKOVÁNO: parts 1–3 passed, the suite could not run');
  process.exit(EXIT.BLOCKED);
}
writeFileSync(LAST_GATE, `${JSON.stringify({ passedAt: new Date().toISOString() }, null, 2)}\n`);
console.log('\nGATE PASSED');
