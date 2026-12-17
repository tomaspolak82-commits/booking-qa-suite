// Unit tests of the CI run state: run with `npm run test:scripts`.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { resultFile, runStatus } from './ci-result.mjs';
import { ROOT } from './config.mjs';
import { EXIT } from './run-suite.mjs';
import { adminEnv } from './test-db.mjs';

const failing = (title, line) => ({
  file: 'us-05/a.spec.ts',
  line: 10,
  title,
  status: 'failed',
  error: { message: 'boom', location: { file: join(ROOT, 'tests', 'us-05', 'a.spec.ts'), line } },
});
const passing = { file: 'us-05/a.spec.ts', line: 1, title: 'fine', status: 'passed', error: null };
const record = (tests, extra = {}) => ({
  startedAt: 's',
  finishedAt: 'f',
  tests,
  summary: { expected: tests.length, executed: tests.length, passed: 0, failed: 0, skipped: 0, missing: [], notExpectedToPass: [], extra: [], reportErrors: [], ...extra },
});
const known = new Map([['us-05/a.spec.ts › known', { file: 'docs/bugs/BUG-001-x.md', place: 'tests/us-05/a.spec.ts:37' }]]);
const failed = (tests, extra) => ({ exit: EXIT.FAILED, record: record(tests, extra), message: 'm' });

test('each result of the runner has its state', () => {
  assert.equal(runStatus({ exit: EXIT.PASSED }, known), 'ok');
  assert.equal(runStatus({ exit: EXIT.FAILED, stage: 'build' }, known), 'build_fail');
  assert.equal(runStatus({ exit: EXIT.BLOCKED }, known), 'infra_fail');
  assert.equal(runStatus({ exit: EXIT.REFUSED }, known), 'infra_fail');
  assert.equal(runStatus({ exit: EXIT.FAILED }, known), 'test_fail');
});

test('known_bug only when every failure is the approved one at its line and the run is complete', () => {
  assert.equal(runStatus(failed([passing, failing('known', 37)]), known), 'known_bug');
  assert.equal(runStatus(failed([failing('known', 38)]), known), 'test_fail');
  assert.equal(runStatus(failed([failing('known', 37), failing('other', 37)]), known), 'test_fail');
  assert.equal(runStatus(failed([{ ...failing('known', 37), status: 'timedOut' }]), known), 'test_fail');
  assert.equal(runStatus(failed([failing('known', 37)], { reportErrors: ['global'] }), known), 'test_fail');
  assert.equal(runStatus(failed([passing]), known), 'test_fail');
});

test('result.json lists the failing tests and names the known bug', () => {
  const json = resultFile({ result: failed([passing, failing('known', 37), failing('other', 5)]), known, tag: '@core', appCommit: 'abc' });
  assert.equal(json.status, 'test_fail');
  assert.deepEqual(json.failed.map((t) => [t.title, t.knownBug]), [['known', 'docs/bugs/BUG-001-x.md'], ['other', null]]);
  assert.equal(json.commit, null);
});

test('the administrator password reaches psql only outside Windows', () => {
  const env = { PGPASSWORD: 'x', PATH: 'p' };
  assert.deepEqual(adminEnv(env, 'win32'), { PATH: 'p', PGPASSWORD: '', PGPASSFILE: 'NUL' });
  assert.deepEqual(adminEnv(env, 'linux'), { PATH: 'p', PGPASSWORD: 'x', PGPASSFILE: '/dev/null' });
});
