// One run of the core tests for GitHub Actions (.github/workflows/e2e-core.yml): the same protected run as
// `npm test -- --tag @core`, plus reports/result.json with the state of the run (scripts/lib/ci-result.mjs).
// No retries: a failing test is the result.
// Exit codes: 0 ok or known_bug, 1 anything else.
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readKnownBugs } from './lib/batch.mjs';
import { PASSING, resultFile } from './lib/ci-result.mjs';
import { APP_COMMIT, ROOT } from './lib/config.mjs';
import { EXIT, runSuite } from './lib/run-suite.mjs';

const TAG = '@core';
const { GITHUB_SHA, GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_STEP_SUMMARY } = process.env;

let result;
try {
  result = await runSuite({ tag: TAG, label: '_core' });
} catch (error) {
  // runSuite throws only when the run could not be prepared (e.g. migrations): reported, never swallowed.
  console.error(error);
  result = { exit: EXIT.BLOCKED, message: `BLOKOVÁNO: ${error.message}` };
}

const json = resultFile({
  result,
  known: readKnownBugs().known,
  tag: TAG,
  commit: GITHUB_SHA,
  appCommit: APP_COMMIT,
  runUrl: GITHUB_RUN_ID ? `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}` : null,
});
mkdirSync(join(ROOT, 'reports'), { recursive: true });
writeFileSync(join(ROOT, 'reports', 'result.json'), `${JSON.stringify(json, null, 2)}\n`);
console.log(result.message);
console.log(`status: ${json.status}`);
if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `**${json.status}**: ${json.message.split('\n')[0]}\n`);
process.exit(PASSING.includes(json.status) ? 0 : 1);
