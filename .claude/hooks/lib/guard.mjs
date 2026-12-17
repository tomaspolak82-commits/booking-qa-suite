// Shared logic of the protective hooks (plan, section 5): who may write where, and which terminal commands pass.
// The hooks stop mistakes and shortcuts, not a determined bypass: Windows has no sandbox, so a script can still write
// anywhere. The hard boundary is the gate Tomáš runs (`npm run gate`).
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const LOG_FILE = join(ROOT, '.claude', 'logs', 'events.jsonl');

// Tomáš opens a maintenance session for changes of judge files with this variable set in his terminal
// (`$env:QA_JUDGES_UNLOCK = '1'; claude`). A hook inherits the environment of Claude Code, which an agent cannot change.
export const UNLOCK_VAR = 'QA_JUDGES_UNLOCK';
export const isUnlocked = (env = process.env) => env[UNLOCK_VAR] === '1';

// Areas of the repository, as paths relative to the root with forward slashes, compared without case (Windows).
const AREAS = {
  testCode: ['tests/', 'pages/', 'data/', 'support/'],
  judges: [
    'scripts/', '.claude/', '.codex/', '.github/', 'claude.md', 'package.json', 'package-lock.json', 'playwright.config.ts', 'tsconfig.json',
    'docs/approvals.json', 'docs/judges-manifest.json', 'node_modules/',
  ],
  app: ['app_src/'],
  evidence: ['reports/', 'test-results/', 'playwright-report/'],
};
const matches = (rel, entry) => (entry.endsWith('/') ? rel === entry.slice(0, -1) || rel.startsWith(entry) : rel === entry);
const inArea = (rel, area) => AREAS[area].some((entry) => matches(rel, entry));

// Repository-relative path in lower case, or null when the path is outside the repository.
export function repoPath(path, cwd = ROOT) {
  if (typeof path !== 'string' || path === '') return null;
  let p = path.trim().replace(/^["']|["']$/g, '');
  const drive = /^\/([a-zA-Z])\/(.*)$/.exec(p); // Git Bash form /c/git/...
  if (drive) p = `${drive[1]}:/${drive[2]}`;
  const absolute = isAbsolute(p) ? p : resolve(cwd, p);
  const rel = relative(ROOT, absolute).replaceAll('\\', '/');
  if (rel === '') return '';
  if (rel.startsWith('..') || isAbsolute(rel)) return null;
  return rel.toLowerCase();
}

export const areaOf = (rel) => (rel === null ? null : Object.keys(AREAS).find((area) => inArea(rel, area)) ?? 'other');

// Which agent acts: agent_type is set inside a subagent and in a session started with `claude --agent`.
export const actorOf = (event) => event.agent_type ?? null;
export const actorName = (actor) => actor ?? 'main session';

// Write rule of one hook for one path. Returns a reason when the write is not allowed, otherwise undefined.
// hook 'tests': test code only for test-builder, and the write scope of the project's subagents.
// hook 'judges': judge files, app_src and evidence.
export function writeProblem(hook, rel, actor, unlocked) {
  const area = areaOf(rel);
  if (area === null) return undefined; // outside the repository
  if (hook === 'tests') {
    if (area === 'testCode' && actor !== 'test-builder') {
      return `only the test-builder subagent writes tests/, pages/, data/ and support/ (${actorName(actor)} tried ${rel})`;
    }
    if (actor === 'test-builder' && area !== 'testCode') return `test-builder writes only tests/, pages/, data/ and support/, not ${rel}`;
    // Claude's approval of a test case batch (scripts/lib/test-cases.mjs) is written by the main session only, never
    // by the analyst who wrote the batch or another subagent.
    if (actor !== null && /^docs\/reviews\/[^/]+-tc\.md$/.test(rel)) return `only the main session writes the test case approval ${rel}`;
    if (actor === 'test-analyst' && !rel.startsWith('docs/')) return `test-analyst writes only docs/, not ${rel}`;
    return undefined;
  }
  if (area === 'app') return `app_src is read-only (${rel})`;
  if (area === 'evidence') return `run records and reports are written only by the suite's scripts (${rel})`;
  if (area === 'judges' && (actor !== null || !unlocked)) {
    return (
      `${rel} is a judge file: propose the change to Tomáš; it is made in a maintenance session (${UNLOCK_VAR}) ` +
      'and approved with `npm run approve -- --judges`'
    );
  }
  return undefined;
}

// Paths a tool call writes. Unknown tools (MCP) are judged by their path-like fields.
const WRITE_FIELDS = { Write: ['file_path'], Edit: ['file_path'], MultiEdit: ['file_path'], NotebookEdit: ['notebook_path'] };
const READ_ONLY = new Set([
  'Read', 'Grep', 'Glob', 'LS', 'WebFetch', 'WebSearch', 'TodoWrite', 'TaskCreate', 'TaskUpdate', 'TaskGet', 'TaskList',
  'ToolSearch', 'Skill', 'Agent', 'AskUserQuestion',
]);
export const SHELLS = new Set(['Bash', 'PowerShell', 'Monitor']);
// MCP servers that work on remote data only and write no local file: their "path" fields name remote objects (e.g.
// data/users/me/check of an artifact), not files of this repository. publish_files only reads the local files it sends.
const REMOTE_MCP = /^mcp__(?:claude-artifacts|claude_ai_[A-Za-z0-9_]+|context7)__/;

export function writtenPaths(toolName, toolInput) {
  const input = toolInput ?? {};
  if (READ_ONLY.has(toolName) || SHELLS.has(toolName) || REMOTE_MCP.test(toolName ?? '')) return [];
  const fields = WRITE_FIELDS[toolName] ?? Object.keys(input).filter((key) => /path|file|uri|dir/i.test(key));
  const paths = [];
  const collect = (value) => {
    if (typeof value === 'string') paths.push(value);
    else if (Array.isArray(value)) value.forEach(collect);
    else if (value && typeof value === 'object') Object.entries(value).forEach(([k, v]) => /path|file|uri|dir/i.test(k) && collect(v));
  };
  for (const field of fields) collect(input[field]);
  return paths;
}

// --- Terminal commands -------------------------------------------------------------------------------------------

// Mentions of an area in a command: the folder name after a separator, a quote, ./ or the repository folder.
const LEAD = String.raw`(?:^|[\s"'\x60=(,;|&<>]|\.[\\/]|booking-qa-suite[\\/])`;
const TAIL = String.raw`(?:[\\/]|(?=[\s"'\x60);|&<>,]|$))`;
// Names are plain text (dots are escaped here); SEP stands for a path separator inside a name.
const SEP = '[\\\\/]';
const pattern = (name) => name.replace(/[.]/g, '\\.').replaceAll('/', SEP);
const mention = (names) => new RegExp(`${LEAD}(?:${names.map(pattern).join('|')})${TAIL}`, 'i');
export const MENTIONS = {
  testCode: mention(['tests', 'pages', 'data', 'support']),
  judges: mention([
    'scripts', '.claude', '.codex', '.github', 'CLAUDE.md', 'package.json', 'package-lock.json', 'playwright.config.ts', 'tsconfig.json',
    'docs/approvals.json', 'docs/judges-manifest.json', 'node_modules',
  ]),
  app: mention(['app_src']),
  evidence: mention(['reports', 'test-results', 'playwright-report']),
};

// Text that is only a commit message, not a command. Masked before the checks, so a message that says "move tests" or
// names a secrets file is not taken for a command. Only messages of `git commit`: a heredoc or here-string given to
// any other command is code that runs (critic finding 2026-12-12, audit 2026-12-16). Double-quoted text that expands
// something ($(…), ${…}, backticks) runs as well and stays checked.
const COMMIT = String.raw`\bgit(?:\s+-[Cc]\s+\S+)*\s+commit\b(?:"[^"]*"|'[^']*'|[^\n;&|"'])*?`;
// A heredoc body that cannot run past its first closing line.
const body = (group) => {
  const delimiter = `\\${group}`; // backreference to the delimiter captured by that group
  return String.raw`\n(?:(?!${delimiter}(?:\n|$))[^\n]*\n)*${delimiter}`;
};
const MESSAGE_FLAG = String.raw`\s(?:-[a-z]*m|--message)[= ]?\s*`;
const CAT_HEREDOC = new RegExp(String.raw`(?<=${COMMIT}${MESSAGE_FLAG})"\$\(cat <<-?\s*'(\w+)'${body(1)}\n\s*\)"`, 'g');
const STDIN_HEREDOC = new RegExp(String.raw`(${COMMIT}\s-F\s*-[^\n;&|]*?<<-?\s*('?)(\w+)\2)${body(3)}(?=\n|$)`, 'g');
const MESSAGE = new RegExp(
  String.raw`(?<=${COMMIT}${MESSAGE_FLAG})(?:@'[\s\S]*?'@|@"[\s\S]*?"@|'[^']*'|"(?:[^"\\]|\\.)*")`,
  'g',
);
const EXPANDS = /\$\(|\$\{|`/;
// Quoting that Bash and PowerShell read differently: \" does not escape in PowerShell, and typographic quotes close a
// string there. The end of such a "message" is not certain, so it stays checked.
const AMBIGUOUS_QUOTE = /\\"|[\u2018-\u201E]/;
const maskMessage = (text) => {
  if (/^["']/.test(text) && AMBIGUOUS_QUOTE.test(text)) return text;
  return /^@?"/.test(text) && EXPANDS.test(text) ? text : '""';
};

export function maskMessages(command) {
  return command
    .replace(CAT_HEREDOC, '""')
    .replace(STDIN_HEREDOC, (all, lead, quote) => (quote || !EXPANDS.test(all) ? lead : all))
    .replace(MESSAGE, maskMessage);
}

// Operations that change files: redirection, shell and PowerShell commands, file APIs of scripts, Git commands that
// rewrite the working tree. A heuristic: it decides only together with a mention of a protected area.
const words = (list) => list.join('|');
const PS_WRITES = words([
  'Set-Content', 'Add-Content', 'Out-File', 'New-Item', 'Remove-Item', 'Move-Item', 'Copy-Item', 'Rename-Item',
  'Clear-Content', 'Set-ItemProperty', 'Expand-Archive', 'Invoke-WebRequest',
]);
const SHELL_WRITES = words([
  'sc', 'ac', 'ni', 'ri', 'rm', 'rmdir', 'rd', 'del', 'erase', 'mv', 'move', 'cp', 'copy', 'cpi', 'mi', 'ren', 'mkdir',
  'md', 'touch', 'tee', 'ln', 'chmod', 'truncate', 'dd', 'install', 'rsync', 'unzip', 'tar', 'xcopy', 'robocopy',
]);
const API_WRITES = words([
  'writeFile', 'writeFileSync', 'appendFile', 'appendFileSync', 'rmSync', 'rmdirSync', 'unlink', 'unlinkSync', 'rename',
  'renameSync', 'copyFile', 'copyFileSync', 'cpSync', 'mkdirSync', 'createWriteStream', 'truncateSync', 'symlinkSync',
  'linkSync', 'WriteAllText', 'WriteAllBytes', 'WriteAllLines', 'AppendAllText',
]);
const GIT_WRITES = words([
  'checkout', 'restore', 'stash', 'reset', 'clean', 'apply', 'mv', 'rm', 'am', 'cherry-pick', 'revert', 'merge', 'pull',
  'switch', 'read-tree', 'update-index', 'worktree',
]);
const WRITE_OPS = [
  /(?<![=\-2&])>>?(?!\s*(?:&|\$null\b|\/dev\/null\b|nul\b))/i, // redirection, not 2>&1, => or ->
  new RegExp(`\\b(?:${PS_WRITES})\\b`, 'i'),
  new RegExp(`(?:^|[\\s;|&(\`])(?:${SHELL_WRITES})(?=\\s)`, 'i'),
  /\b(?:sed|perl)\s+(?:-[a-z]*\s+)*-[a-z]*i/i,
  new RegExp(`\\b(?:${API_WRITES})\\b`),
  /\bopen\([^)]*['"][wax]\+?b?['"]/,
  new RegExp(`\\bgit\\s+(?:-C\\s+\\S+\\s+)?(?:${GIT_WRITES})\\b`, 'i'),
];
export const writesFiles = (command) => WRITE_OPS.some((op) => op.test(command));

const AREA_TEXT = {
  testCode: 'test code (only test-builder writes it)',
  judges: 'judge files (only Tomáš changes them, in a maintenance session)',
  app: 'app_src (read-only)',
  evidence: 'run records and reports (only the suite\'s scripts write them)',
};

// Areas a command would change, per hook ('tests' or 'judges').
export function commandProblem(hook, rawCommand, actor, unlocked) {
  if (typeof rawCommand !== 'string') return undefined;
  const command = maskMessages(rawCommand);
  if (!writesFiles(command)) return undefined;
  const areas = hook === 'tests' ? ['testCode'] : ['judges', 'app', 'evidence'];
  for (const area of areas) {
    if (!MENTIONS[area].test(command)) continue;
    if (area === 'testCode' && actor === 'test-builder') continue; // test-builder runs only allowlisted commands anyway
    if (area === 'judges' && actor === null && unlocked) continue;
    return `the command looks like it changes ${AREA_TEXT[area]}. If it only reads, run the reading without the writing part`;
  }
  return undefined;
}

// Subagents (and sessions started with --agent) may run only these commands (plan, section 5).
const SAFE_ARG = String.raw`[A-Za-z0-9._@/~^:,-]+`;
const GIT_READ = String.raw`^git (?:status|diff|log|show)(?: (?!--output|-o\b)${SAFE_ARG}| --format="[^"$\x60]*")*$`;
const SUBAGENT_COMMANDS = [
  /^npm test(?: -- --tag @(?:(?:US|TK)-\d{2}(?:\/AK\d+)?|TC-\d{2}-\d{2}|smoke|core))?$/,
  /^npm run (?:check:done|check:tc) -- docs[\\/]test-cases[\\/][A-Za-z0-9._-]+\.md$/,
  /^npm run (?:check:tc|check:stories|check:inventory|test:scripts)$/,
  new RegExp(GIT_READ),
];
// Subagents often prefix `cd "<project folder>" && `; only a cd into the project root itself is accepted.
const CD_PREFIX = /^cd\s+(?:"([^"]+)"|'([^']+)'|([^\s;&|]+))\s*&&\s*/;
function withoutCdToRoot(command, cwd) {
  const match = CD_PREFIX.exec(command);
  if (!match) return command;
  return repoPath(match[1] ?? match[2] ?? match[3], cwd) === '' ? command.slice(match[0].length) : command;
}
export const subagentCommandAllowed = (command, cwd = ROOT) => typeof command === 'string'
  && SUBAGENT_COMMANDS.some((re) => re.test(withoutCdToRoot(command.trim(), cwd)));

// Commands that only Tomáš runs, or that switch protections off, whoever asks.
const FORBIDDEN = [
  {
    re: /\bnpm\s+run\s+(?:approve|gate)\b|\bscripts[\\/](?:approve|gate)\.mjs\b/i,
    why: 'approvals and the gate are run only by Tomáš in his own terminal',
  },
  {
    re: /--dangerously-skip-permissions|\bbypassPermissions\b|\bdisableAllHooks\b/i,
    why: 'switching permissions or hooks off is not allowed',
  },
  { re: new RegExp(UNLOCK_VAR), why: `${UNLOCK_VAR} is set only by Tomáš when he starts a maintenance session` },
  {
    re: /\bnpm\s+(?:install|i|ci|uninstall|remove|rm|update|up|add|link)\b(?!-)/i,
    why: 'dependencies change only in a maintenance session (package.json and node_modules are judges)',
    unlockable: true,
  },
];
export function forbiddenCommand(rawCommand, actor, unlocked) {
  if (typeof rawCommand !== 'string') return undefined;
  const command = maskMessages(rawCommand);
  const hit = FORBIDDEN.find(({ re, unlockable }) => re.test(command) && !(unlockable && actor === null && unlocked));
  return hit?.why;
}

// --- Event log -----------------------------------------------------------------------------------------------------

export function summary(toolName, toolInput) {
  const input = toolInput ?? {};
  const text = SHELLS.has(toolName) ? input.command : (writtenPaths(toolName, input)[0] ?? input.file_path ?? input.path ?? input.pattern ?? input.subagent_type ?? input.skill ?? '');
  return typeof text === 'string' ? text.slice(0, 300) : '';
}

// One JSON line per event in .claude/logs/events.jsonl (outside Git). Logging never decides anything: errors are ignored
// only here, because a missing log line must not block the work (the decision was already made).
export function logEvent(entry) {
  try {
    mkdirSync(dirname(LOG_FILE), { recursive: true });
    appendFileSync(LOG_FILE, `${JSON.stringify({ at: new Date().toISOString(), ...entry })}\n`);
  } catch {
    // see above
  }
}

// Reads the hook event from stdin. Unreadable input throws: the hook exits 1 and onFailure: "block" stops the call.
export const readEvent = () => JSON.parse(readFileSync(0, 'utf8'));

// Blocks a PreToolUse call: exit 2, stderr is the reason Claude sees.
export function block(hook, event, reason) {
  logEvent({ event: 'blocked', hook, session: event.session_id, agent: actorName(actorOf(event)), tool: event.tool_name, target: summary(event.tool_name, event.tool_input), reason });
  process.stderr.write(`Blocked by ${hook}: ${reason}.\n`);
  process.exit(2);
}
