// PreToolUse hook protect-secrets (plan, section 5): blocks any tool call that names a .env file
// (.env, .env.local, .env.prod, ...; .env.example is allowed) or loads one, in every tool including the terminal.
// The suite itself keeps no secrets in files (docs/decisions.md: Databáze bez uložených hesel); the hook guards
// against secrets files elsewhere, e.g. one left in app_src. It stops mistakes, not a determined bypass (no sandbox
// on Windows); the hard boundary is the gate.
// Exit 2 = blocked (stderr is the reason shown to Claude); exit 0 = no decision.
import { readFileSync } from 'node:fs';
import { maskMessages } from './lib/guard.mjs';

// .env as a path token: start, separator or quote before it; end, separator or quote after it (with an optional suffix).
const ENV_FILE = /(^|[\s"'`=:(<>|;&,\\/])\.env(\.[A-Za-z0-9_-]+)*(?=$|[\s"'`)<>|;&,\\/*?.])/g;
const LOADERS = /\bloadEnvFile\b|\bdotenv\b|--env-file\b/;
const ALLOWED = /^\.env\.example$/;
const SUBSTITUTION = /\$\(|\$\{|`|<\(/;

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
    // Commit messages and here-strings are text, not commands: masked like protect-tests and protect-judges do
    // (lib/guard.mjs maskMessages), so a message may mention the file name. Not when the command substitutes anything
    // ($(…), ${…}, backticks, <(…)): a message built from a file's content would read the file.
    const texts = SHELLS.has(toolName) ? raw.map((t) => (SUBSTITUTION.test(t) ? t : maskMessages(t))) : raw;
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
