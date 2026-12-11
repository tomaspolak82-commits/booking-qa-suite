// PreToolUse hook protect-judges (plan, section 5): judge files (CLAUDE.md, .claude/, scripts/, package files,
// playwright.config.ts, docs/approvals.json, the judges manifest), app_src/ and the evidence the scripts write
// (reports/, test-results/) are not changed by agents. Judge files change only in a maintenance session Tomáš starts
// with QA_JUDGES_UNLOCK=1, and only in the main session, never in a subagent. Also stops commands that only Tomáš
// runs or that switch protections off. Exit 2 = blocked, stderr is the reason; exit 0 = no decision.
import {
  actorOf, block, commandProblem, forbiddenCommand, isUnlocked, readEvent, repoPath, SHELLS, writeProblem, writtenPaths,
} from './lib/guard.mjs';

const HOOK = 'protect-judges';
const event = readEvent();
const actor = actorOf(event);
const unlocked = isUnlocked();

if (SHELLS.has(event.tool_name)) {
  const command = event.tool_input?.command;
  const problem = forbiddenCommand(command, actor, unlocked) ?? commandProblem('judges', command, actor, unlocked);
  if (problem) block(HOOK, event, problem);
} else {
  for (const path of writtenPaths(event.tool_name, event.tool_input)) {
    const problem = writeProblem('judges', repoPath(path, event.cwd), actor, unlocked);
    if (problem) block(HOOK, event, problem);
  }
}
process.exit(0);
