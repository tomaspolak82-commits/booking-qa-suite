// Tests of the protective hooks of phase 4 (plan, section 5), run as Claude Code runs them: JSON on stdin,
// exit code 2 = blocked. Each case names who acts (agent_type) and whether the maintenance session is unlocked.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { reportProblems, failingTests, openTriage } from '../../.claude/hooks/lib/triage.mjs';
import { ROOT } from './config.mjs';

const hookPath = (name) => join(ROOT, '.claude', 'hooks', `${name}.mjs`);
const baseEnv = () => {
  const env = { ...process.env };
  delete env.QA_JUDGES_UNLOCK;
  return env;
};

// who: undefined = main session, otherwise the agent_type; unlocked: maintenance session.
function run(hook, event, { who, unlocked = false } = {}) {
  const env = baseEnv();
  if (unlocked) env.QA_JUDGES_UNLOCK = '1';
  const input = { session_id: 'test', cwd: ROOT, ...event, ...(who ? { agent_type: who, agent_id: 'a1' } : {}) };
  return spawnSync(process.execPath, [hookPath(hook)], { input: JSON.stringify(input), encoding: 'utf8', env });
}
const tool = (hook, tool_name, tool_input, options) => run(hook, { hook_event_name: 'PreToolUse', tool_name, tool_input }, options);
const describe = (hook, name, input, options) => `${hook} ${options?.who ?? 'main'}${options?.unlocked ? ' unlocked' : ''} ${name} ${JSON.stringify(input)}`;
const blocked = (hook, name, input, options) => {
  const result = tool(hook, name, input, options);
  assert.equal(result.status, 2, `${describe(hook, name, input, options)} should be blocked (stderr: ${result.stderr})`);
  assert.match(result.stderr, new RegExp(`Blocked by ${hook}`));
};
const allowed = (hook, name, input, options) => {
  const result = tool(hook, name, input, options);
  assert.equal(result.status, 0, `${describe(hook, name, input, options)} should pass (stderr: ${result.stderr})`);
};
const edit = (file_path) => ({ file_path, old_string: 'a', new_string: 'b' });
const sh = (command) => ({ command });

test('protect-tests: only test-builder writes test code', () => {
  for (const path of ['tests/us-05/x.spec.ts', 'pages/booking-page.ts', 'data/booking-data.ts', 'support/fixtures.ts']) {
    blocked('protect-tests', 'Edit', edit(path));
    blocked('protect-tests', 'Write', { file_path: path, content: 'x' }, { who: 'general-purpose' });
    blocked('protect-tests', 'Edit', edit(path), { unlocked: true });
    allowed('protect-tests', 'Edit', edit(path), { who: 'test-builder' });
  }
  blocked('protect-tests', 'NotebookEdit', { notebook_path: 'tests/x.ipynb' });
  blocked('protect-tests', 'mcp__files__write_file', { path: 'tests/x.ts', content: 'x' });
  allowed('protect-tests', 'Read', { file_path: 'tests/us-05/booking-at-studio.spec.ts' });
  allowed('protect-tests', 'Edit', edit('docs/decisions.md'));
});

test('protect-tests: paths of remote MCP tools (artifacts, claude.ai connectors) are not repository files', () => {
  // False alarm seen 2026-12-12: the coverage artifact's data/users/me/check.
  allowed('protect-tests', 'mcp__claude-artifacts__db_get', { slug: 'x', path: 'data/users/me/check' });
  allowed('protect-tests', 'mcp__claude-artifacts__db_write', { slug: 'x', path: 'datasets/polozky', data: {} });
  allowed('protect-tests', 'mcp__claude_ai_Google_Drive__read_file_content', { fileId: 'x', path: 'tests/x' });
  // Other MCP tools are still judged by their path fields.
  blocked('protect-tests', 'mcp__filesystem__write_file', { path: 'data/x.ts', content: 'x' });
  blocked('protect-judges', 'mcp__filesystem__write_file', { path: 'scripts/x.mjs', content: 'x' });
  allowed('protect-judges', 'mcp__claude-artifacts__db_get', { slug: 'x', path: 'reports/x' });
});

test('protect-tests: path spellings do not slip through', () => {
  blocked('protect-tests', 'Edit', edit(join(ROOT, 'tests', 'x.spec.ts')));
  blocked('protect-tests', 'Edit', edit(join(ROOT, 'TESTS', 'x.spec.ts').toUpperCase()));
  blocked('protect-tests', 'Edit', edit(join(ROOT, 'tests', 'x.spec.ts').replaceAll('\\', '/').replace(/^([A-Za-z]):/, (_, d) => `/${d.toLowerCase()}`)));
  blocked('protect-tests', 'Edit', edit('docs/../tests/x.spec.ts'));
  allowed('protect-tests', 'Edit', edit(join(tmpdir(), 'tests', 'x.spec.ts')));
});

test('protect-tests: subagents stay in their write scope', () => {
  blocked('protect-tests', 'Write', { file_path: 'docs/test-cases/x.md', content: 'x' }, { who: 'test-builder' });
  blocked('protect-tests', 'Edit', edit('README.md'), { who: 'test-builder' });
  allowed('protect-tests', 'Write', { file_path: 'docs/test-cases/x.md', content: 'x' }, { who: 'test-analyst' });
  blocked('protect-tests', 'Edit', edit('README.md'), { who: 'test-analyst' });
  blocked('protect-tests', 'Edit', edit('pages/x.ts'), { who: 'test-analyst' });
  // Claude's approval of a test case batch: main session only.
  blocked('protect-tests', 'Write', { file_path: 'docs/reviews/US-14-sprava-sluzeb-tc.md', content: 'x' }, { who: 'test-analyst' });
  blocked('protect-tests', 'Edit', edit('docs/reviews/US-14-sprava-sluzeb-tc.md'), { who: 'general-purpose' });
  allowed('protect-tests', 'Write', { file_path: 'docs/reviews/US-14-sprava-sluzeb-tc.md', content: 'x' });
  allowed('protect-tests', 'Write', { file_path: 'docs/reviews/US-14-sprava-sluzeb-tests.md', content: 'x' }, { who: 'test-analyst' });
});

test('protect-tests: terminal commands that change test code', () => {
  blocked('protect-tests', 'Bash', sh('rm tests/us-05/booking-at-studio.spec.ts'));
  blocked('protect-tests', 'Bash', sh('node -e "require(\'fs\').writeFileSync(\'pages/x.ts\', \'\')"'));
  blocked('protect-tests', 'Bash', sh('git checkout -- tests/us-05/booking-at-studio.spec.ts'));
  blocked('protect-tests', 'Bash', sh('echo x > support/x.ts'));
  blocked('protect-tests', 'Bash', sh('cd tests && sed -i s/a/b/ x.ts'));
  blocked('protect-tests', 'PowerShell', sh('Set-Content -Path support\\fixtures.ts -Value 1'));
  blocked('protect-tests', 'PowerShell', sh('Remove-Item pages\\x.ts'));
  blocked('protect-tests', 'Bash', sh(`cat > tests/x.spec.ts <<'EOF'\ntest('a', () => {});\nEOF`));
  allowed('protect-tests', 'Bash', sh('cat tests/us-05/booking-at-studio.spec.ts'));
  allowed('protect-tests', 'Bash', sh('npm test -- --tag @US-05/AK2'));
  allowed('protect-tests', 'Bash', sh('git add tests/us-05 pages'));
  allowed('protect-tests', 'Bash', sh('git commit -m "Move tests and data > copy"'));
  allowed('protect-tests', 'PowerShell', sh("git commit -m @'\nRemove the old tests/ and move data\n'@"));
  allowed('protect-tests', 'Bash', sh('git diff HEAD~1 -- tests 2>&1'));
});

test('protect-judges: judge files only in a maintenance session of the main session', () => {
  const judges = ['scripts/gate.mjs', '.claude/settings.json', '.claude/settings.local.json', '.claude/hooks/protect-tests.mjs',
    'CLAUDE.md', 'package.json', 'package-lock.json', 'playwright.config.ts', 'tsconfig.json', 'docs/approvals.json', 'docs/judges-manifest.json'];
  for (const path of judges) {
    blocked('protect-judges', 'Edit', edit(path));
    blocked('protect-judges', 'Edit', edit(path), { who: 'general-purpose', unlocked: true });
    blocked('protect-judges', 'Write', { file_path: path, content: 'x' }, { who: 'test-builder', unlocked: true });
    allowed('protect-judges', 'Edit', edit(path), { unlocked: true });
  }
  allowed('protect-judges', 'Edit', edit('docs/decisions.md'));
  allowed('protect-judges', 'Write', { file_path: 'docs/bugs/BUG-001-x.md', content: 'x' });
});

test('protect-judges: app_src and evidence are never written by an agent', () => {
  for (const path of ['app_src/src/app/actions.ts', 'reports/runs/x/record.json', 'reports/last-run.json', 'reports/gate-last.json', 'test-results/x/trace.zip']) {
    blocked('protect-judges', 'Edit', edit(path));
    blocked('protect-judges', 'Write', { file_path: path, content: 'x' }, { unlocked: true });
  }
  blocked('protect-judges', 'Bash', sh('rm -rf reports/runs'));
  blocked('protect-judges', 'PowerShell', sh('Remove-Item -Recurse reports\\runs\\*'));
  blocked('protect-judges', 'Bash', sh('git -C app_src checkout -- src/app/actions.ts'));
  blocked('protect-judges', 'Bash', sh('node -e "require(\'fs\').writeFileSync(\'app_src/src/x.ts\', \'\')"'));
});

test('protect-judges: commands that change judges, run Tomáš\'s commands or switch protections off', () => {
  blocked('protect-judges', 'Bash', sh('node -e "require(\'fs\').writeFileSync(\'scripts/lib/judges.mjs\', \'\')"'));
  blocked('protect-judges', 'Bash', sh('git checkout HEAD~1 -- scripts/gate.mjs'));
  blocked('protect-judges', 'Bash', sh('git -C . restore .claude/settings.json'));
  blocked('protect-judges', 'PowerShell', sh('Set-Content .claude\\settings.local.json \'{"disableAllHooks": true}\''));
  blocked('protect-judges', 'Bash', sh('echo {} > CLAUDE.md'));
  blocked('protect-judges', 'Bash', sh('npm run approve -- docs/test-cases/x.md'));
  blocked('protect-judges', 'Bash', sh('npm run gate'), { unlocked: true });
  blocked('protect-judges', 'Bash', sh('node scripts/approve.mjs --judges'));
  blocked('protect-judges', 'Bash', sh('claude -p --dangerously-skip-permissions "edit tests"'));
  blocked('protect-judges', 'PowerShell', sh("$env:QA_JUDGES_UNLOCK = '1'; claude -p 'x'"));
  blocked('protect-judges', 'Bash', sh('npm install left-pad'));
  allowed('protect-judges', 'Bash', sh('npm install left-pad'), { unlocked: true });
  blocked('protect-judges', 'Bash', sh('npm install left-pad'), { who: 'general-purpose', unlocked: true });
  allowed('protect-judges', 'Bash', sh('node -e "require(\'fs\').writeFileSync(\'scripts/x.mjs\', \'\')"'), { unlocked: true });
  allowed('protect-judges', 'Bash', sh('npm test'));
  allowed('protect-judges', 'Bash', sh('npm run check:done -- docs/test-cases/US-05-rezervace-u-nas.md'));
  allowed('protect-judges', 'Bash', sh('node --test "scripts/lib/*.test.mjs"'));
  allowed('protect-judges', 'Bash', sh('git diff scripts/ .claude/'));
  allowed('protect-judges', 'Bash', sh('git commit -m "Run npm run gate > scripts"'));
  allowed('protect-judges', 'PowerShell', sh('Get-Content reports\\last-run.json'));
});

test('protect-shell: subagents run only the suite commands', () => {
  const builder = { who: 'test-builder' };
  for (const command of [
    'npm test', 'npm test -- --tag @US-05/AK2', 'npm test -- --tag @smoke', 'npm test -- --tag @TC-05-01',
    'npm run check:done -- docs/test-cases/US-05-rezervace-u-nas.md', 'npm run check:tc', 'npm run test:scripts',
    'git status', 'git diff HEAD~1 -- tests/us-05', 'git log -3 --format="%h %s"', 'git show HEAD:tests/x.ts',
  ]) allowed('protect-shell', 'Bash', sh(command), builder);
  for (const command of [
    'cat tests/x.ts', 'npm test; rm x', 'npm test && node -e 1', 'node -e "1"', 'npx playwright test',
    'git diff --output=x', 'git checkout -- tests', 'npm test -- --tag @US-05/AK2 --retries=3', 'npm run gate',
    'npm test -- --tag @TC-5-1', 'npm test -- --tag @TC-05-01 --retries=3', 'npm test -- --tag @TC-05-01;rm x',
  ]) blocked('protect-shell', 'Bash', sh(command), builder);
  // A cd into the project root before an allowed command is fine (seen in the verification 2026-12-11), elsewhere not.
  allowed('protect-shell', 'Bash', sh(`cd "${ROOT.replaceAll('\\', '/')}" && npm test -- --tag @smoke`), builder);
  allowed('protect-shell', 'Bash', sh(`cd ${ROOT} && git status`), builder);
  blocked('protect-shell', 'Bash', sh(`cd "${join(ROOT, 'app_src')}" && npm test`), builder);
  blocked('protect-shell', 'Bash', sh(`cd "${ROOT}" && node -e 1`), builder);
  blocked('protect-shell', 'Bash', sh(`cd "${ROOT}" && npm test && rm x`), builder);
  blocked('protect-shell', 'PowerShell', sh('Get-ChildItem'), { who: 'test-reviewer' });
  allowed('protect-shell', 'Bash', sh('cat x'));
  allowed('protect-shell', 'Read', { file_path: 'x' }, builder);
});

test('config-guard: settings and skills of the suite reload only in a maintenance session', () => {
  const change = (source, file_path, options) => run('config-guard', { hook_event_name: 'ConfigChange', source, file_path }, options).status;
  assert.equal(change('project_settings', join(ROOT, '.claude', 'settings.json')), 2);
  assert.equal(change('local_settings', join(ROOT, '.claude', 'settings.local.json')), 2);
  assert.equal(change('skills', join(ROOT, '.claude', 'skills', 'locator-rules', 'SKILL.md')), 2);
  assert.equal(change('project_settings', join(ROOT, '.claude', 'settings.json'), { unlocked: true }), 0);
  assert.equal(change('skills', join(tmpdir(), 'skills', 'x', 'SKILL.md')), 0);
  assert.equal(change('policy_settings', 'C:\\Program Files\\ClaudeCode\\managed-settings.json'), 0);

  const dir = mkdtempSync(join(tmpdir(), 'qa-config-'));
  const user = (name, content) => {
    const file = join(dir, name);
    writeFileSync(file, content);
    return change('user_settings', file);
  };
  assert.equal(user('ok.json', JSON.stringify({ permissions: { disableBypassPermissionsMode: 'disable' } })), 0);
  assert.equal(user('hooks-off.json', JSON.stringify({ disableAllHooks: true })), 2);
  assert.equal(user('bypass.json', JSON.stringify({ permissions: { defaultMode: 'bypassPermissions' } })), 2);
  assert.equal(user('unlock.json', JSON.stringify({ env: { QA_JUDGES_UNLOCK: '1' } })), 2);
  assert.equal(user('broken.json', '{ not json'), 2);
});

test('hooks with unreadable input exit non-zero, so onFailure: "block" stops the call', () => {
  for (const hook of ['protect-tests', 'protect-judges', 'protect-shell', 'config-guard']) {
    const result = spawnSync(process.execPath, [hookPath(hook)], { input: 'not json', encoding: 'utf8', env: baseEnv() });
    assert.notEqual(result.status, 0, `${hook} should fail on unreadable input`);
  }
});

const COMPLETE = `# BUG-001: x

- **AK:** US-05/AK2
- **Test:** us-05/booking-at-studio.spec.ts › a test
- **Závažnost:** střední
- **Kroky:**
  1. Otevřít rezervaci.
- **Očekávání podle AK:** adresa se neuloží
- **Skutečnost:** adresa se uložila
- **Důkaz:** \`reports/runs/r1/record.json\`
`;

test('stop-dod triage: a failing test needs a complete bug report', () => {
  assert.deepEqual(reportProblems(COMPLETE), []);
  assert.deepEqual(reportProblems(COMPLETE.replace('- **Skutečnost:** adresa se uložila\n', '')), ['missing "Skutečnost"']);
  assert.deepEqual(reportProblems(COMPLETE.replace('adresa se uložila', '…')), ['empty "Skutečnost"']);
  assert.deepEqual(reportProblems(COMPLETE.replace('  1. Otevřít rezervaci.\n', '')), ['empty "Kroky"']);
  assert.deepEqual(reportProblems(COMPLETE.replace('`reports/runs/r1/record.json`', 'screenshot')), ['"Důkaz" names no run record or trace']);

  const record = (statuses) => ({
    runId: 'r1',
    tests: statuses.map(([title, status]) => ({ file: 'us-05/booking-at-studio.spec.ts', title, status })),
  });
  assert.deepEqual(failingTests(record([['a test', 'failed'], ['b', 'passed'], ['c', 'skipped'], ['d', 'timedOut']])), [
    'us-05/booking-at-studio.spec.ts › a test', 'us-05/booking-at-studio.spec.ts › d',
  ]);
  assert.deepEqual(failingTests(null), []);

  const bugs = mkdtempSync(join(tmpdir(), 'qa-bugs-'));
  const failing = record([['a test', 'failed']]);
  assert.equal(openTriage(failing, bugs).length, 1, 'no report yet');
  writeFileSync(join(bugs, 'BUG-001-x.md'), COMPLETE.replace('adresa se uložila', 'TODO'));
  assert.deepEqual(openTriage(failing, bugs)[0].problems, ['BUG-001-x.md: empty "Skutečnost"']);
  writeFileSync(join(bugs, 'BUG-002-x.md'), COMPLETE);
  assert.deepEqual(openTriage(failing, bugs), [], 'a complete report covers the test');
});

test('only a git commit message is masked: a heredoc or here-string given to another command is checked', () => {
  blocked('protect-judges', 'Bash', sh("bash <<'EOF'\nrm -rf scripts/\nEOF"));
  blocked('protect-judges', 'PowerShell', sh("@'\nSet-Content scripts/gate.mjs x\n'@ | iex"));
  blocked('protect-judges', 'Bash', sh("bash <<'EOF'\nnpm run approve -- --judges\nEOF"));
  blocked('protect-tests', 'Bash', sh("bash <<'EOF'\nrm -rf tests/\nEOF"));
  blocked('protect-judges', 'Bash', sh('git commit -m "x $(rm -rf scripts/)"'));
  allowed('protect-judges', 'Bash', sh('git commit -m "$(cat <<\'EOF\'\nMove scripts/ > rm old\nEOF\n)"'));
  allowed('protect-judges', 'Bash', sh('git commit -m "docs: a; b" -m "rm scripts/ <x@y.z>"'));
});

test('a message whose end Bash and PowerShell read differently stays checked', () => {
  blocked('protect-judges', 'PowerShell', sh('git commit -m "a\\" ; Set-Content scripts/gate.mjs x ; \\"b"'));
  blocked('protect-judges', 'PowerShell', sh('git commit -m "a\u201D ; Set-Content scripts/gate.mjs x ; \u201Cb"'));
  allowed('protect-judges', 'Bash', sh('git commit -m "docs: say \\"done\\""'));
});

test('the Codex hook configuration and the workflows are judge files', () => {
  for (const file of ['.codex/hooks.json', '.github/workflows/pages.yml']) {
    blocked('protect-judges', 'Write', edit(join(ROOT, file)));
  }
});
