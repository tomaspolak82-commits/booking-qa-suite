// PostToolUse and PostToolUseFailure hook event-log (plan, section 5): one line per tool call in
// .claude/logs/events.jsonl (outside Git): time, session, agent, tool, target (file or command) and whether the tool
// failed. The protective hooks add their blocks to the same file. The log helps to check the verification of the
// hooks and what an agent did; it decides nothing.
import { actorName, actorOf, logEvent, readEvent, summary } from './lib/guard.mjs';

const event = readEvent();
logEvent({
  event: event.hook_event_name === 'PostToolUseFailure' ? 'tool-failed' : 'tool',
  session: event.session_id,
  agent: actorName(actorOf(event)),
  tool: event.tool_name,
  target: summary(event.tool_name, event.tool_input),
});
process.exit(0);
