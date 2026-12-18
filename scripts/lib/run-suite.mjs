// One protected test run: checks, fresh build of the app, Playwright with the suite's fixed settings, run record.
// Used by scripts/run-tests.mjs (CLI) and the gate. The record proves which inputs
// were tested; done-scripts and the gate accept only a record whose fingerprint matches the current files.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { APP_COMMIT, APP_DIR, LAST_RUN, ROOT, RUN_INPUTS, RUNS_DIR } from './config.mjs';
import { combinedHash, hashFiles, sha256 } from './fingerprint.mjs';
import { adminProblem, withTestDatabase } from './test-db.mjs';

export const EXIT = { PASSED: 0, FAILED: 1, REFUSED: 2, BLOCKED: 3 };
const PLAYWRIGHT_CLI = join(ROOT, 'node_modules', '@playwright', 'test', 'cli.js');
export const TAG_PATTERN = /^@(US|TK)-\d{2}(\/AK\d+)?$|^@TC-\d{2}-\d{2}$|^@smoke$|^@core$/;

const git = (...args) => spawnSync('git', ['-C', APP_DIR, ...args], { encoding: 'utf8' });

// State of app_src: pinned commit and whether anything differs from it.
export function appState() {
  const head = git('rev-parse', 'HEAD').stdout.trim();
  const status = git('status', '--porcelain').stdout.trim();
  const diff = git('diff', 'HEAD').stdout;
  return { commit: head, pinned: head === APP_COMMIT, dirty: status !== '', status, diffHash: sha256(diff) };
}

// Environment variable that lets GitHub Actions test a changed app_src (docs/decisions.md, 2026-12-18).
export const ALLOW_DIRTY_APP = 'QA_ALLOW_DIRTY_APP';

// Why the app must not be tested, or null. app: what appState returned; env: the environment of the process.
// The commit must always be the pinned one. Changes in the working copy are refused unless GITHUB_ACTIONS is 'true'
// and QA_ALLOW_DIRTY_APP is '1'. Untracked files are refused even then: git diff HEAD leaves them out, so diffHash in
// the record would not show them.
export function appProblem(app, env) {
  if (!app.pinned) return `app_src is at ${app.commit}, expected ${APP_COMMIT}`;
  if (!app.dirty) return null;
  if (env.GITHUB_ACTIONS !== 'true' || env[ALLOW_DIRTY_APP] !== '1') return `app_src has changes, the run needs the clean pinned app:\n${app.status}`;
  if (/^\?\? /m.test(app.status)) return `app_src has untracked files, which diffHash does not cover; add them with git add:\n${app.status}`;
  return null;
}

export function inputsFingerprint(app) {
  const files = hashFiles(RUN_INPUTS);
  return { files, hash: combinedHash({ ...files, '<app commit>': app.commit, '<app diff>': app.diffHash }) };
}

// Flattens Playwright's JSON report into one entry per test. titlePath: describe titles and the test title (no file).
export function testsFromReport(report) {
  const tests = [];
  const visit = (suite, describes = []) => {
    for (const spec of suite.specs ?? []) {
      for (const t of spec.tests ?? []) {
        const last = t.results?.at(-1);
        tests.push({
          id: `${spec.id}:${t.projectName}`,
          title: spec.title,
          titlePath: [...describes, spec.title],
          file: spec.file,
          line: spec.line,
          tags: spec.tags ?? [],
          expectedStatus: t.expectedStatus,
          status: last?.status ?? 'not run',
          error: last?.error ? { message: last.error.message?.split('\n')[0], location: last.error.location ?? null } : null,
        });
      }
    }
    for (const child of suite.suites ?? []) visit(child, [...describes, child.title]);
  };
  for (const suite of report.suites ?? []) visit(suite);
  return tests;
}

// Text of a Playwright test list (--test-list): one line per test, path relative to testDir › describes › title.
// Line numbers are ignored there, the title path selects the test.
export function testListText(tests) {
  return `${tests.map((t) => [t.file, ...(t.titlePath ?? [t.title])].join(' › ')).join('\n')}\n`;
}

// Problem with the gate's internal options, or null. gate: { listed, only?, repeatEach? } (lib/gate-runs.mjs):
// listed = the tests gate part 4 listed once on the same inputs (no new listing), only = entries of `listed` to run
// (by file:line), repeatEach = Playwright's --repeat-each for them.
// Only scripts/gate.mjs passes it; no CLI script has a switch for it (docs/decisions.md, 2026-12-12: zrychlení brány).
export function gateOptionsProblem(gate, tag) {
  if (gate === undefined) return null;
  if (!Array.isArray(gate.listed) || gate.listed.length === 0) return 'gate.listed must be the non-empty list of part 4';
  if (tag !== undefined && gate.only === undefined) return 'a tag cannot be combined with gate.listed without gate.only';
  if (gate.only !== undefined && (!Array.isArray(gate.only) || gate.only.length === 0 || !gate.only.every((t) => gate.listed.includes(t)))) return 'gate.only must be entries of gate.listed';
  if (gate.repeatEach !== undefined && !(Number.isInteger(gate.repeatEach) && gate.repeatEach >= 2)) return 'gate.repeatEach must be an integer of at least 2';
  return null;
}

// options: { tag?: string, label?: string, gate?: see gateOptionsProblem }
// Returns { exit, record, message, listed?, stage? }. stage 'build': the app did not build. listed: the listed tests ({ id, file, line, tags, title, titlePath }) when this run
// listed them. Never throws for expected problems; prints progress.
export async function runSuite({ tag, label = 'run', gate } = {}) {
  if (tag !== undefined && !TAG_PATTERN.test(tag)) return { exit: EXIT.REFUSED, message: `tag ${tag} is not allowed (e.g. @US-01, @US-01/AK1, @TC-05-01, @smoke, @core)` };
  const gateProblem = gateOptionsProblem(gate, tag);
  if (gateProblem) throw new TypeError(gateProblem);

  const app = appState();
  const refused = appProblem(app, process.env);
  if (refused) return { exit: EXIT.REFUSED, message: refused };
  if (app.dirty) console.log(`- ${ALLOW_DIRTY_APP}=1: testing app_src WITH CHANGES (diffHash ${app.diffHash}):\n${app.status}`);

  const problem = adminProblem();
  if (problem) return { exit: EXIT.BLOCKED, message: `BLOKOVÁNO: ${problem}` };

  const runId = `${new Date().toISOString().replace(/[:.]/g, '-')}-${label}`;
  const runDir = join(RUNS_DIR, runId);
  mkdirSync(runDir, { recursive: true });

  // Fresh build every run: a stale or tampered .next must never be what gets tested.
  const buildEnv = { ...process.env };
  delete buildEnv.NODE_OPTIONS;
  console.log(`- building app_src (pinned commit${app.dirty ? ' with changes' : ''}) ...`);
  const build = spawnSync(process.execPath, ['node_modules/next/dist/bin/next', 'build'], { cwd: APP_DIR, env: buildEnv, encoding: 'utf8' });
  writeFileSync(join(runDir, 'build.log'), `${build.stdout}\n${build.stderr}`);
  if (build.status !== 0) return { exit: EXIT.FAILED, stage: 'build', message:`app build failed, see ${relative(ROOT, join(runDir, 'build.log'))}` };

  const prepared = await withTestDatabase(({ urls, secrets }) => runPlaywright({ tag, gate, app, runId, runDir, urls, secrets }));
  if (prepared.blocked) return { exit: EXIT.BLOCKED, message: `BLOKOVÁNO: ${prepared.blocked}` };
  return prepared.value;
}

// Lists and runs the tests with this run's database addresses and values, writes the run record.
function runPlaywright({ tag, gate, app, runId, runDir, urls, secrets }) {
  const inputs = inputsFingerprint(app);
  const resultsFile = join(runDir, 'results.json');
  // This run's values go only to Playwright (and from its config to the app server); they end with the run.
  const pwEnv = {
    ...process.env,
    QA_RUN_ID: runId,
    QA_RESULTS_FILE: resultsFile,
    QA_TEST_DATABASE_URL: urls.test,
    QA_APP_DATABASE_URL: urls.app,
    // Side database (TK-06/AK17): owner address for the tests and scripts/run-services/side-db.mjs.
    QA_SIDE_DATABASE_URL: urls.side,
    QA_OWNER_PASSWORD: secrets.ownerPassword,
    QA_ALTCHA_HMAC_KEY: secrets.altchaKey,
  };
  delete pwEnv.NODE_OPTIONS;
  // The tag must end there: @US-01/AK1 must not also select @US-01/AK10.
  const grep = tag ? ['--grep', `${tag}(?=\\s|$)`] : [];
  // The gate selects tests through a test list file, not file:line arguments: Windows limits a command line to 32,767
  // characters and 780 tests in the repeat run of 2026-12-18 needed 33,763 (ENAMETOOLONG, nothing ran).
  // locations stay in the run record only.
  const locations = gate?.only ? gate.only.map((t) => `tests/${t.file}:${t.line}`) : [];
  const testList = [];
  if (gate?.only) {
    const listFile = join(runDir, 'test-list.txt');
    writeFileSync(listFile, testListText(gate.only));
    testList.push('--test-list', listFile);
  }
  const repeat = gate?.repeatEach ? ['--repeat-each', String(gate.repeatEach)] : [];

  let listed = null;
  let expected;
  if (gate) {
    // Listed once by gate part 4 on the same inputs; the gate checks the inputs fingerprint of every run against it.
    expected = (gate.only ?? gate.listed).flatMap((t) => Array(gate.repeatEach ?? 1).fill(t.id));
  } else {
    const list = spawnSync(process.execPath, [PLAYWRIGHT_CLI, 'test', '--list', '--reporter=json', ...grep], { cwd: ROOT, env: pwEnv, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    if (list.status !== 0) return { exit: EXIT.FAILED, message: `listing tests failed:\n${list.stderr || list.stdout}` };
    listed = testsFromReport(JSON.parse(list.stdout)).map(({ id, file, line, tags, title, titlePath }) => ({ id, file, line, tags, title, titlePath }));
    expected = listed.map((t) => t.id);
  }
  if (expected.length === 0) return { exit: EXIT.REFUSED, message: `no tests match ${tag ?? 'the suite'}` };

  const startedAt = new Date().toISOString();
  const run = spawnSync(process.execPath, [PLAYWRIGHT_CLI, 'test', ...grep, ...repeat, ...testList], { cwd: ROOT, env: pwEnv, stdio: 'inherit' });
  // Playwright that never started prints nothing; say why.
  if (run.error) console.error(`Playwright did not start: ${run.error.code ?? ''} ${run.error.message}`);
  const finishedAt = new Date().toISOString();

  const report = existsSync(resultsFile) ? JSON.parse(readFileSync(resultsFile, 'utf8')) : null;
  const tests = report ? testsFromReport(report) : [];
  const executed = tests.filter((t) => t.status !== 'skipped' && t.status !== 'not run');
  const summary = {
    expected: expected.length,
    executed: executed.length,
    passed: tests.filter((t) => t.status === 'passed' && t.expectedStatus === 'passed').length,
    failed: tests.filter((t) => ['failed', 'timedOut', 'interrupted'].includes(t.status)).length,
    skipped: tests.filter((t) => t.status === 'skipped').length,
    notExpectedToPass: tests.filter((t) => t.expectedStatus !== 'passed').map((t) => t.id),
    missing: expected.filter((id) => !executed.some((t) => t.id === id)),
    // Tests that ran without being expected (a test list matching more than the gate meant).
    extra: [...new Set(executed.filter((t) => !expected.includes(t.id)).map((t) => t.id))],
    reportErrors: [
      ...(run.error ? [`Playwright did not start: ${run.error.code ?? run.error.message}`] : []),
      ...(report?.errors ?? []).map((e) => e.message?.split('\n')[0]),
    ],
  };
  const ok =
    run.status === 0 &&
    summary.passed === summary.expected &&
    summary.failed === 0 &&
    summary.skipped === 0 &&
    summary.missing.length === 0 &&
    summary.extra.length === 0 &&
    summary.notExpectedToPass.length === 0;

  const record = {
    runId,
    startedAt,
    finishedAt,
    args: {
      tag: tag ?? null,
      ...(gate ? { gate: { listedOnce: true, only: locations, repeatEach: gate.repeatEach ?? 1 } } : {}),
    },
    app: { commit: app.commit, dirty: app.dirty, diffHash: app.diffHash },
    inputsHash: inputs.hash,
    inputs: inputs.files,
    expected,
    tests,
    summary,
    ok,
  };
  writeFileSync(join(runDir, 'record.json'), `${JSON.stringify(record, null, 2)}\n`);
  copyFileSync(join(runDir, 'record.json'), LAST_RUN);

  // Nothing ran at all (server did not start, global error): an environment problem, not a test verdict.
  if (executed.length === 0) {
    return { exit: EXIT.BLOCKED, record, listed, message: `BLOKOVÁNO: no test ran (${summary.reportErrors.join('; ') || 'see output above'})` };
  }
  const line = `${summary.passed}/${summary.expected} passed, ${summary.failed} failed, ${summary.skipped} skipped, ${summary.missing.length} missing`;
  return { exit: ok ? EXIT.PASSED : EXIT.FAILED, record, listed, message: `${ok ? '✔' : 'x'} ${line}; record ${relative(ROOT, join(runDir, 'record.json'))}` };
}
