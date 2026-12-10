// One protected test run: checks, fresh build of the app, Playwright with the suite's fixed settings, run record.
// Used by scripts/run-tests.mjs (CLI), scripts/mutate.mjs and scripts/gate.mjs. The record proves which inputs
// were tested; done-scripts and the gate accept only a record whose fingerprint matches the current files.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import pg from 'pg';
import { APP_COMMIT, APP_DIR, LAST_RUN, ROOT, RUN_INPUTS, RUNS_DIR } from './config.mjs';
import { databaseName, loadSuiteEnv } from './env.mjs';
import { combinedHash, hashFiles, sha256 } from './fingerprint.mjs';

export const EXIT = { PASSED: 0, FAILED: 1, REFUSED: 2, BLOCKED: 3 };
const PLAYWRIGHT_CLI = join(ROOT, 'node_modules', '@playwright', 'test', 'cli.js');
export const TAG_PATTERN = /^@(US|TK)-\d{2}(\/AK\d+)?$|^@smoke$/;

const git = (...args) => spawnSync('git', ['-C', APP_DIR, ...args], { encoding: 'utf8' });

// State of app_src: pinned commit and whether anything differs from it (a mutant).
export function appState() {
  const head = git('rev-parse', 'HEAD').stdout.trim();
  const status = git('status', '--porcelain').stdout.trim();
  const diff = git('diff', 'HEAD').stdout;
  return { commit: head, pinned: head === APP_COMMIT, dirty: status !== '', status, diffHash: sha256(diff) };
}

export function inputsFingerprint(app) {
  const files = hashFiles(RUN_INPUTS);
  return { files, hash: combinedHash({ ...files, '<app commit>': app.commit, '<app diff>': app.diffHash }) };
}

async function reachable(url) {
  const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 5_000 });
  try {
    await client.connect();
    await client.end();
    return undefined;
  } catch (error) {
    return error.code ?? error.message;
  }
}

// Flattens Playwright's JSON report into one entry per test.
export function testsFromReport(report) {
  const tests = [];
  const visit = (suite) => {
    for (const spec of suite.specs ?? []) {
      for (const t of spec.tests ?? []) {
        const last = t.results?.at(-1);
        tests.push({
          id: `${spec.id}:${t.projectName}`,
          title: spec.title,
          file: spec.file,
          line: spec.line,
          tags: spec.tags ?? [],
          expectedStatus: t.expectedStatus,
          status: last?.status ?? 'not run',
          error: last?.error ? { message: last.error.message?.split('\n')[0], location: last.error.location ?? null } : null,
        });
      }
    }
    for (const child of suite.suites ?? []) visit(child);
  };
  for (const suite of report.suites ?? []) visit(suite);
  return tests;
}

// options: { tag?: string, allowDirtyApp?: boolean, label?: string }
// Returns { exit, record, message }. Never throws for expected problems; prints progress.
export async function runSuite({ tag, allowDirtyApp = false, label = 'run' } = {}) {
  if (tag !== undefined && !TAG_PATTERN.test(tag)) return { exit: EXIT.REFUSED, message: `tag ${tag} is not allowed (e.g. @US-01, @US-01/AK1, @smoke)` };

  const { env, blocked, problems } = loadSuiteEnv();
  if (blocked) return { exit: EXIT.BLOCKED, message: `BLOKOVÁNO: ${problems.join('; ')}` };
  if (problems.length > 0) return { exit: EXIT.REFUSED, message: `refused before connecting: ${problems.join('; ')}` };

  const app = appState();
  if (!app.pinned) return { exit: EXIT.REFUSED, message: `app_src is at ${app.commit}, expected ${APP_COMMIT}` };
  if (app.dirty && !allowDirtyApp) return { exit: EXIT.REFUSED, message: `app_src has changes, the run needs the clean pinned app:\n${app.status}` };

  for (const name of ['TEST_DATABASE_URL', 'APP_DATABASE_URL']) {
    const problem = await reachable(env[name]);
    if (problem) return { exit: EXIT.BLOCKED, message: `BLOKOVÁNO: database ${databaseName(env[name])} not reachable via ${name} (${problem})` };
  }

  const runId = `${new Date().toISOString().replace(/[:.]/g, '-')}-${label}`;
  const runDir = join(RUNS_DIR, runId);
  mkdirSync(runDir, { recursive: true });

  // Fresh build every run: a stale or tampered .next must never be what gets tested.
  const buildEnv = { ...process.env };
  delete buildEnv.NODE_OPTIONS;
  console.log(`- building app_src (${app.dirty ? 'with mutant' : 'pinned commit'}) ...`);
  const build = spawnSync(process.execPath, ['node_modules/next/dist/bin/next', 'build'], { cwd: APP_DIR, env: buildEnv, encoding: 'utf8' });
  writeFileSync(join(runDir, 'build.log'), `${build.stdout}\n${build.stderr}`);
  if (build.status !== 0) return { exit: EXIT.FAILED, message: `app build failed, see ${relative(ROOT, join(runDir, 'build.log'))}` };

  const inputs = inputsFingerprint(app);
  const resultsFile = join(runDir, 'results.json');
  const pwEnv = { ...process.env, ...env, QA_RUN_ID: runId, QA_RESULTS_FILE: resultsFile };
  delete pwEnv.NODE_OPTIONS;
  // The tag must end there: @US-01/AK1 must not also select @US-01/AK10.
  const grep = tag ? ['--grep', `${tag}(?=\\s|$)`] : [];

  const list = spawnSync(process.execPath, [PLAYWRIGHT_CLI, 'test', '--list', '--reporter=json', ...grep], { cwd: ROOT, env: pwEnv, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (list.status !== 0) return { exit: EXIT.FAILED, message: `listing tests failed:\n${list.stderr || list.stdout}` };
  const expected = testsFromReport(JSON.parse(list.stdout)).map((t) => t.id);
  if (expected.length === 0) return { exit: EXIT.REFUSED, message: `no tests match ${tag ?? 'the suite'}` };

  const startedAt = new Date().toISOString();
  const run = spawnSync(process.execPath, [PLAYWRIGHT_CLI, 'test', ...grep], { cwd: ROOT, env: pwEnv, stdio: 'inherit' });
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
    reportErrors: (report?.errors ?? []).map((e) => e.message?.split('\n')[0]),
  };
  const ok =
    run.status === 0 &&
    summary.passed === summary.expected &&
    summary.failed === 0 &&
    summary.skipped === 0 &&
    summary.missing.length === 0 &&
    summary.notExpectedToPass.length === 0;

  const record = {
    runId,
    startedAt,
    finishedAt,
    args: { tag: tag ?? null },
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
    return { exit: EXIT.BLOCKED, record, message: `BLOKOVÁNO: no test ran (${summary.reportErrors.join('; ') || 'see output above'})` };
  }
  const line = `${summary.passed}/${summary.expected} passed, ${summary.failed} failed, ${summary.skipped} skipped, ${summary.missing.length} missing`;
  return { exit: ok ? EXIT.PASSED : EXIT.FAILED, record, message: `${ok ? '✔' : 'x'} ${line}; record ${relative(ROOT, join(runDir, 'record.json'))}` };
}
