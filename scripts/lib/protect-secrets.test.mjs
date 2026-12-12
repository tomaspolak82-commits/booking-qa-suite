// Tests of the protect-secrets hook, run as Claude Code runs it: JSON on stdin, exit code 2 = blocked.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { test } from 'node:test';
import { ROOT } from './config.mjs';

const HOOK = join(ROOT, '.claude', 'hooks', 'protect-secrets.mjs');
const run = (tool_name, tool_input) => spawnSync(process.execPath, [HOOK], { input: JSON.stringify({ hook_event_name: 'PreToolUse', tool_name, tool_input }), encoding: 'utf8' });
const blocked = (tool, input) => assert.equal(run(tool, input).status, 2, `${tool} ${JSON.stringify(input)} should be blocked`);
const allowed = (tool, input) => assert.equal(run(tool, input).status, 0, `${tool} ${JSON.stringify(input)} should pass`);

test('file tools: .env and its variants are blocked, .env.example is not', () => {
  blocked('Read', { file_path: 'C:\\git\\projects\\booking-qa-suite\\.env' });
  blocked('Read', { file_path: '.env.local' });
  blocked('Read', { file_path: 'app_src/.env.production' });
  blocked('Edit', { file_path: '/c/git/projects/booking-qa-suite/.env', old_string: 'a', new_string: 'b' });
  blocked('Write', { file_path: '.env.test', content: 'X=1' });
  blocked('NotebookEdit', { notebook_path: '.env' });
  allowed('Read', { file_path: '.env.example' });
  allowed('Read', { file_path: 'scripts/lib/env.mjs' });
  allowed('Read', { file_path: 'docs/environment.md' });
});

test('search tools aimed at .env are blocked', () => {
  blocked('Grep', { pattern: 'DATABASE_URL', path: '.env' });
  blocked('Grep', { pattern: 'x', glob: '.env*' });
  blocked('Glob', { pattern: '**/.env.*' });
  allowed('Grep', { pattern: 'loadSuiteEnv', path: 'scripts' });
});

test('terminal commands naming or loading .env are blocked', () => {
  blocked('Bash', { command: 'cat .env' });
  blocked('Bash', { command: 'head -5 ./.env.local' });
  blocked('Bash', { command: 'grep URL .env*' });
  blocked('PowerShell', { command: 'Get-Content -Path .env' });
  blocked('PowerShell', { command: 'Get-Content "C:\\git\\projects\\booking-qa-suite\\.env"' });
  blocked('Bash', { command: 'node -e "process.loadEnvFile(); console.log(process.env)"' });
  blocked('Bash', { command: 'node --env-file=x.txt -e 1' });
  blocked('Bash', { command: 'cp .env /tmp/x' });
  allowed('Bash', { command: 'npm test -- --tag @US-01' });
  allowed('Bash', { command: 'git status --short' });
  allowed('Bash', { command: 'cat .env.example' });
  allowed('PowerShell', { command: 'Get-ChildItem scripts' });
});

test('text content about .env is not checked (documentation stays writable)', () => {
  allowed('Write', { file_path: 'docs/decisions.md', content: 'Tomáš fills .env himself.' });
  allowed('Agent', { prompt: 'never read .env', description: 'x' });
});

test('other tools: only path-like fields are checked', () => {
  blocked('mcp__filesystem__read_file', { path: '/c/git/projects/booking-qa-suite/.env' });
  allowed('mcp__context7__query-docs', { libraryId: '/x/y', query: 'how does dotenv load .env' });
});

test('commit messages and here-strings may name the file; a message built by substitution may not', () => {
  allowed('PowerShell', { command: 'git commit -m "Exclude .env files from the copy"' });
  allowed('Bash', { command: "git commit -q -m 'Ignore .env.local in the app copy'" });
  allowed('Bash', { command: "git commit -F - <<'EOF'\nKeep .env out of the gate copy\nEOF\ngit log -1" });
  allowed('PowerShell', { command: "git commit -m @'\nKeep .env out\n'@" });
  blocked('Bash', { command: 'git commit -m "$(cat .env)"' });
  blocked('PowerShell', { command: 'git commit -m "$(Get-Content .env)"' });
  blocked('Bash', { command: 'git commit -m "`cat .env`"' });
  blocked('Bash', { command: 'git commit -m "note" && cat .env' });
  blocked('Bash', { command: 'cat .env' });
  // Only git commit messages are masked: a heredoc or -m of any other command is still checked.
  blocked('Bash', { command: "bash <<'EOF'\ncat app_src/.env\nEOF" });
  blocked('Bash', { command: "node <<'EOF'\nprocess.stdout.write(require('fs').readFileSync('.env', 'utf8'))\nEOF" });
  blocked('PowerShell', { command: "powershell -Command @'\nGet-Content .env\n'@" });
  blocked('Bash', { command: "tar -czf x.tgz -m '.env'" });
  blocked('Bash', { command: "git commit -F - <<'EOF'\nmsg\nEOF\ncat .env" });
  blocked('Bash', { command: "git commit -m 'msg' <<'EOF'\ncat .env\nEOF" });
});

test('unreadable input fails (with onFailure: block the call is stopped)', () => {
  const result = spawnSync(process.execPath, [HOOK], { input: 'not json', encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.notEqual(result.status, 2);
});
