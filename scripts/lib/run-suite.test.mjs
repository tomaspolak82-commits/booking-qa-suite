// Unit tests of the check of app_src before a run: run with `npm run test:scripts`. No database.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { APP_COMMIT } from './config.mjs';
import { ALLOW_DIRTY_APP, appProblem } from './run-suite.mjs';

const CLEAN = { commit: APP_COMMIT, pinned: true, dirty: false, status: '' };
const CHANGED = { ...CLEAN, dirty: true, status: 'M src/lib/a.ts' };
const ALLOWED = { GITHUB_ACTIONS: 'true', [ALLOW_DIRTY_APP]: '1' };

test('app check: the clean pinned app is accepted with and without the permission', () => {
  assert.equal(appProblem(CLEAN, {}), null);
  assert.equal(appProblem(CLEAN, ALLOWED), null);
});

test('app check: a changed app is refused unless both GITHUB_ACTIONS=true and the permission are set', () => {
  const refused = [
    {},
    { GITHUB_ACTIONS: 'true' },
    { [ALLOW_DIRTY_APP]: '1' },
    { ...ALLOWED, GITHUB_ACTIONS: '1' },
    { ...ALLOWED, [ALLOW_DIRTY_APP]: '' },
    { ...ALLOWED, [ALLOW_DIRTY_APP]: 'true' },
  ];
  for (const env of refused) assert.match(appProblem(CHANGED, env), /app_src has changes/, JSON.stringify(env));
  assert.equal(appProblem(CHANGED, ALLOWED), null);
});

test('app check: the permission never covers another commit', () => {
  assert.match(appProblem({ ...CLEAN, commit: 'abc', pinned: false }, ALLOWED), /app_src is at abc/);
  assert.match(appProblem({ ...CHANGED, commit: 'abc', pinned: false }, ALLOWED), /app_src is at abc/);
});

test('app check: untracked files are refused even with the permission, diffHash does not cover them', () => {
  assert.match(appProblem({ ...CHANGED, status: '?? src/new.ts' }, ALLOWED), /untracked/);
  assert.match(appProblem({ ...CHANGED, status: 'M src/lib/a.ts\n?? src/new.ts' }, ALLOWED), /untracked/);
  assert.equal(appProblem({ ...CHANGED, status: 'A  src/new.ts' }, ALLOWED), null);
});
