// PreToolUse hook protect-secrets (plan, section 5): blocks any tool call that names a .env file
// (.env, .env.local, .env.prod, ...; .env.example is allowed) or loads one, in every tool including the terminal.
// The suite itself keeps no secrets in files (docs/decisions.md: Databáze bez uložených hesel); the hook guards
// against secrets files elsewhere, e.g. one left in app_src. It stops mistakes, not a determined bypass (no sandbox
// on Windows); the hard boundary is the gate.
// Exit 2 = blocked (stderr is the reason shown to Claude); exit 0 = no decision.
import { readFileSync } from 'node:fs';

// .env as a path token: start, separator or quote before it; end, separator or quote after it (with an optional suffix).
const ENV_FILE = /(^|[\s"'`=:(<>|;&,\\/])\.env(\.[A-Za-z0-9_-]+)*(?=$|[\s"'`)<>|;&,\\/*?.])/g;
const LOADERS = /\bloadEnvFile\b|\bdotenv\b|--env-file\b/;
const ALLOWED = /^\.env\.example$/;
const SUBSTITUTION = /\$\(|\$\{|`|<\(/;

// Only the message of `git commit` is masked: -m/--message "…", '…' or a PowerShell here-string, and a heredoc read by
// `git commit -F -`. Not lib/guard.mjs maskMessages: that also blanks heredocs and -m of any command, so
// `bash <<'EOF'` + `cat .env` would pass (critic finding 2026-12-12).
const QUOTED = String.raw`(?:"(?:[^"\\]|\\.)*"|'[^']*'|@'[\s\S]*?'@|@"[\s\S]*?"@)`;
const COMMIT_MESSAGE = new RegExp(String.raw`(\bgit\s+commit\b[^\n;&|]*?\s(?:-m|--message)[= ]?\s*)${QUOTED}`, 'g');
const COMMIT_HEREDOC = /(\bgit\s+commit\b[^\n;&|]*?\s-F\s*-[^\n;&|]*?<<-?\s*'?(\w+)'?)\n[\s\S]*?\n\2(?=\n|$)/g;
const maskCommitMessages =(command) => command
  .replace(COMMIT_HEREDOC, '$1')
  .replace(COMMIT_MESSAGE, (_, lead) => `${lead}""`);

// Which input fields carry paths or commands, per tool. Text content (Write content, Agent prompts) is not checked,
// so writing about .env in documentation stays possible.
const FIELDS = {
  Read: ['file_path'],
  Edit: ['file_path'],
  MultiEdit: ['file_path'],
  Write: ['file_path'],
  NotebookEdit: ['notebook_path'],
  Grep: ['path', 'glob', 'pattern'],
  Glob: ['path', 'pattern'],
  Bash: ['command'],
  PowerShell: ['command'],
  Monitor: ['command'],
};
const SHELLS = new Set(['Bash', 'PowerShell', 'Monitor']);

function problem(toolName, toolInput) {
  const input = toolInput ?? {};
  const fields = FIELDS[toolName] ?? Object.keys(input).filter((key) => /path|file|uri|dir/i.test(key));
  for (const field of fields) {
    const value = input[field];
    const raw = Array.isArray(value) ? value.filter((v) => typeof v === 'string') : typeof value === 'string' ? [value] : [];
    // A commit message is text, not a command, so it may mention the file name (maskCommitMessages). Not when the
    // command substitutes anything ($(…), ${…}, backticks, <(…)): a message built from a file's content reads the file.
    const texts = SHELLS.has(toolName) ? raw.map((t) => (SUBSTITUTION.test(t) ? t : maskCommitMessages(t))) : raw;
    for (const text of texts) {
      for (const match of text.matchAll(ENV_FILE)) {
        const name = match[0].slice(match[1].length);
        if (!ALLOWED.test(name)) return `${toolName} names the secrets file "${name}" (${field})`;
      }
      if (SHELLS.has(toolName) && LOADERS.test(text)) return `${toolName} command loads an env file (loadEnvFile / dotenv / --env-file)`;
    }
  }
  return undefined;
}

// Unreadable input is not "no decision": exit 1 makes onFailure: "block" stop the call.
const event = JSON.parse(readFileSync(0, 'utf8'));
const found = problem(event.tool_name, event.tool_input);
if (found) {
  process.stderr.write(
    `Blocked by protect-secrets: ${found}. The suite stores no secrets in files: test values are generated for each ` +
      'run (scripts/lib/test-db.mjs). Never read or create secrets files.\n',
  );
  process.exit(2);
}
process.exit(0);
