// ConfigChange hook config-guard (plan, section 5): blocks the reload of a changed setting that could switch the
// protections off. Project and local settings of this repository and its skills reload only in a maintenance session
// (QA_JUDGES_UNLOCK=1). A change of the user settings is blocked when it disables hooks, bypasses permissions or sets
// the unlock variable. Blocking keeps the running session on the old settings; the file stays changed on disk and a
// new session would load it (documented limitation, the gate is the hard boundary).
// Exit 2 = reload blocked.
import { existsSync, readFileSync } from 'node:fs';
import { isUnlocked, logEvent, readEvent, repoPath, UNLOCK_VAR } from './lib/guard.mjs';

// What in user settings would switch the protections off. Unreadable settings count too: they cannot be checked.
function userSettingsProblem(path) {
  if (!path || !existsSync(path)) return undefined;
  let settings;
  try {
    settings = JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return 'user settings are not valid JSON and cannot be checked';
  }
  if (settings.disableAllHooks === true) return 'user settings now disable all hooks';
  if (settings.permissions?.defaultMode === 'bypassPermissions') return 'user settings now bypass permissions';
  if (settings.env && UNLOCK_VAR in settings.env) return `user settings now set ${UNLOCK_VAR}`;
  return undefined;
}

const event = readEvent();
const source = event.source;
const path = event.file_path;
let reason;
if (source === 'project_settings' || source === 'local_settings') {
  if (!isUnlocked()) reason = `${source} of the suite changed outside a maintenance session`;
} else if (source === 'skills') {
  if (!isUnlocked() && repoPath(path) !== null) reason = 'a skill of the suite changed outside a maintenance session';
} else if (source === 'user_settings') {
  reason = userSettingsProblem(path);
}

if (!reason) process.exit(0);
logEvent({ event: 'config-blocked', hook: 'config-guard', session: event.session_id, source, file: path, reason });
process.stderr.write(`Blocked by config-guard: ${reason}. The session keeps the previous settings.\n`);
process.exit(2);
