// Stop hook stop-dod (plan, section 5 and procedure 3): when the last test run has a failing test, the agent may not
// finish until a complete bug report in docs/bugs/ lists that test, whether or not it used a skill. The hook reads the
// run record only; it never runs tests. A run on a mutated app (npm run mutate) fails on purpose and is ignored.
// Loop guard: when Claude already continues because of this hook (stop_hook_active), it may stop, and Tomáš sees a
// warning instead. onFailure has no effect on Stop hooks, so a crash here lets the agent stop (documented limitation).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { logEvent, readEvent, ROOT } from './lib/guard.mjs';
import { openTriage } from './lib/triage.mjs';

const LAST_RUN = join(ROOT, 'reports', 'last-run.json');
const event = readEvent();
const record = existsSync(LAST_RUN) ? JSON.parse(readFileSync(LAST_RUN, 'utf8')) : null;
const open = openTriage(record, join(ROOT, 'docs', 'bugs'));
if (open.length === 0) process.exit(0);

const list = open.map((e) => `- ${e.key}: ${e.problems.join('; ')}`).join('\n');
logEvent({
  event: 'stop-blocked', hook: 'stop-dod', session: event.session_id, active: Boolean(event.stop_hook_active), open: open.map((e) => e.key),
});

if (event.stop_hook_active) {
  // Second stop in a row: let the agent stop, but make it visible to Tomáš.
  process.stdout.write(JSON.stringify({ systemMessage: `stop-dod: triage of run ${record.runId} is still open:\n${list}` }));
  process.exit(0);
}
process.stderr.write(
  `Triage is not finished: the last run (${record.runId}) has failing tests without a complete bug report.\n${list}\n` +
    'Decide for each test whether the app, the test or the environment is at fault (skill playwright-test-writer). ' +
    'App bug: write docs/bugs/BUG-nnn-*.md with every field (docs/bugs/README.md), keep the test unchanged and stop. ' +
    'Test bug: have test-builder fix it and run the tests again. Environment: report BLOKOVÁNO with the reason.\n',
);
process.exit(2);
