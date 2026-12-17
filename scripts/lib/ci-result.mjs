// State of one CI run for whoever reads result.json (docs/plan.md, section 0): decided from what the runner returned
// and from the run record, never from log text.
//   ok          every test passed
//   known_bug   the only failures are tests of an approved bug report, at the line it gives
//   test_fail   any other failure of the tests
//   build_fail  the app did not build
//   infra_fail  nothing could be judged: database, server, runner or setup
import { failurePlace, runProblems, testKey } from './batch.mjs';
import { EXIT } from './run-suite.mjs';

export const PASSING = ['ok', 'known_bug'];
const FAILED_STATUSES = ['failed', 'timedOut', 'interrupted'];

const isKnownFailure = (t, known) => t.status === 'failed' && known.get(testKey(t))?.place === failurePlace(t.error?.location);

// result: what runSuite returned; known: Map of lib/batch.mjs knownBugs.
export function runStatus(result, known) {
  if (result.stage === 'build') return 'build_fail';
  if (result.exit === EXIT.PASSED) return 'ok';
  if (result.exit !== EXIT.FAILED) return 'infra_fail';
  const record = result.record;
  if (!record || runProblems(record).length > 0) return 'test_fail';
  const failed = record.tests.filter((t) => FAILED_STATUSES.includes(t.status));
  return failed.length > 0 && failed.every((t) => isKnownFailure(t, known)) ? 'known_bug' : 'test_fail';
}

// Content of result.json.
export function resultFile({ result, known, tag, commit, appCommit, runUrl }) {
  const record = result.record;
  return {
    status: runStatus(result, known),
    tag,
    commit: commit ?? null,
    appCommit,
    runUrl: runUrl ?? null,
    startedAt: record?.startedAt ?? null,
    finishedAt: record?.finishedAt ?? null,
    message: result.message,
    summary: record
      ? { expected: record.summary.expected, passed: record.summary.passed, failed: record.summary.failed, skipped: record.summary.skipped, missing: record.summary.missing.length }
      : null,
    failed: (record?.tests ?? [])
      .filter((t) => FAILED_STATUSES.includes(t.status))
      .map((t) => ({ file: t.file, line: t.line, title: t.title, status: t.status, error: t.error?.message ?? null, knownBug: isKnownFailure(t, known) ? known.get(testKey(t)).file : null })),
  };
}
