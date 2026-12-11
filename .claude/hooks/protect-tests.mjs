// PreToolUse hook protect-tests (plan, section 5): tests/, pages/, data/, support/ and mutants/ are written only by the
// test-builder subagent (agent_type in the hook input). Also keeps each project subagent in its write scope:
// test-builder only test code, test-analyst only docs/. File tools and MCP tools by their paths, terminal commands
// by a heuristic (lib/guard.mjs). Exit 2 = blocked, stderr is the reason; exit 0 = no decision.
import { actorOf, block, commandProblem, isUnlocked, readEvent, repoPath, SHELLS, writeProblem, writtenPaths } from './lib/guard.mjs';

const HOOK = 'protect-tests';
const event = readEvent();
const actor = actorOf(event);
const unlocked = isUnlocked();

if (SHELLS.has(event.tool_name)) {
  const problem = commandProblem('tests', event.tool_input?.command, actor, unlocked);
  if (problem) block(HOOK, event, problem);
} else {
  for (const path of writtenPaths(event.tool_name, event.tool_input)) {
    const problem = writeProblem('tests', repoPath(path, event.cwd), actor, unlocked);
    if (problem) block(HOOK, event, problem);
  }
}
process.exit(0);
