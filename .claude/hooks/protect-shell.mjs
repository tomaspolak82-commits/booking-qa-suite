// PreToolUse hook protect-shell (plan, section 5): a subagent (or a session started with --agent) may run only the
// exact commands of the suite (npm test, npm run mutate, the done-checks, read-only git). The main session is checked
// by the heuristics of protect-tests and protect-judges instead. Exit 2 = blocked, stderr is the reason.
import { actorOf, block, readEvent, SHELLS, subagentCommandAllowed } from './lib/guard.mjs';

const HOOK = 'protect-shell';
const event = readEvent();
const actor = actorOf(event);

if (actor !== null && SHELLS.has(event.tool_name) && !subagentCommandAllowed(event.tool_input?.command, event.cwd)) {
  block(
    HOOK,
    event,
    `subagent ${actor} may run only: npm test [-- --tag @US-nn/AKn], npm run mutate -- mutants/<id>.json, ` +
      'npm run check:done|check:tc -- docs/test-cases/<batch>.md, npm run check:stories|test:scripts, ' +
      'git status|diff|log|show. Use Read, Grep and Glob to look at files',
  );
}
process.exit(0);
