// Unit tests of the batch done-check (procedure 2): run with `npm run test:scripts`.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  bugEntries, bugSpecFiles, codeMask, failurePlace, knownBugs, lintSpec, runProblems, runVerdicts, stability, tcTags,
  testBlocks,
} from './batch.mjs';
import { ROOT } from './config.mjs';

const rules = (source) => lintSpec('tests/x.spec.ts', source).map((f) => `${f.line}:${f.rule}`);

test('code mask keeps length and lines, blanks comments and strings', () => {
  const source = "const a = 'x(y'; // test(\n/* expect( */ b();";
  const masked = codeMask(source);
  assert.equal(masked.length, source.length);
  assert.equal(masked.split('\n').length, 2);
  assert.ok(!masked.includes('x(y') && !masked.includes('test(') && !masked.includes('expect('));
});

test('test blocks: titles, lines and bodies, nested parentheses and strings', () => {
  const source = [
    "import { test } from '../../support/fixtures';",
    "test('first (with brackets)', { tag: ['@TC-05-01'] }, async ({ page }) => {",
    "  await home.open(')');",
    '  await expect(home.title).toHaveText(`a`);',
    '});',
    'test("second", async () => {',
    '  await home.open();',
    '});',
    "test.describe('group', () => {});",
  ].join('\n');
  const blocks = testBlocks(source);
  assert.deepEqual(blocks.map((b) => [b.title, b.line]), [['first (with brackets)', 2], ['second', 6]]);
  assert.match(blocks[0].body, /expect\(/);
});

test('planted test without assertion and locator in a test are found', () => {
  const source = [
    "test('no check', async ({ page }) => {",
    "  await page.getByRole('button', { name: 'Odeslat' }).click();",
    "  await page.locator('#x').fill('a');",
    '});',
  ].join('\n');
  assert.deepEqual(rules(source), ['2:locator-in-test', '3:locator-in-test', '1:no-assertion']);
});

test('test through page objects with an assertion passes; text in strings and comments is ignored', () => {
  const source = [
    "// page.getByRole('x') would be wrong here",
    "test('ok', async ({ page }) => {",
    "  await booking.submit('page.locator(x)');",
    '  await expect(booking.confirmation).toContainText(service.name);',
    '  await expect.poll(async () => rows()).toBe(1);',
    '});',
  ].join('\n');
  assert.deepEqual(rules(source), []);
});

test('test case tags are read with or without @', () => {
  assert.deepEqual(tcTags(['US-05', '@TC-05-01', 'TC-05-02', 'TC-5-1']), ['TC-05-01', 'TC-05-02']);
});

const record = (runId, status, key = { file: 'us-05/a.spec.ts', title: 't' }) => ({ runId, tests: [{ ...key, status }] });

test('stability: three passed, three failed, unstable, too few, skipped runs ignored', () => {
  const key = 'us-05/a.spec.ts › t';
  assert.equal(stability(key, [record('1', 'failed'), record('2', 'passed'), record('3', 'passed'), record('4', 'passed')]).status, 'passed');
  assert.equal(stability(key, [record('1', 'failed'), record('2', 'failed'), record('3', 'timedOut')]).status, 'failing');
  assert.equal(stability(key, [record('1', 'passed'), record('2', 'failed'), record('3', 'passed')]).status, 'unstable');
  assert.equal(stability(key, [record('1', 'passed'), record('2', 'skipped'), record('3', 'passed')]).status, 'too-few');
  assert.equal(stability(key, [record('1', 'passed'), { runId: '2', tests: [] }, record('3', 'passed')]).status, 'too-few');
});

test('bug report test lines with their failure lines', () => {
  const text = [
    '# BUG-001: x',
    '',
    '- **AK:** US-05/AK2',
    '- **Test:** us-05/a.spec.ts › address is not stored',
    '  - **Pád:** řádek 101',
    '- **Test:** us-05/b.spec.ts›other',
    '- **Závažnost:** nízká',
    '  - **Pád:** řádek 7',
    '- **Test:** us-05/c.spec.ts › third',
    '  - **Pád:** 12',
  ].join('\r\n');
  assert.deepEqual(bugEntries(text), [
    { key: 'us-05/a.spec.ts › address is not stored', place: 'tests/us-05/a.spec.ts:101' },
    { key: 'us-05/b.spec.ts › other', place: null }, // the Pád line must follow its Test line directly
    { key: 'us-05/c.spec.ts › third', place: null }, // "řádek <n>", not a bare number
  ]);
  assert.deepEqual(bugSpecFiles(text), ['tests/us-05/a.spec.ts', 'tests/us-05/b.spec.ts', 'tests/us-05/c.spec.ts']);
});

test('failure place: Playwright absolute path becomes tests/<file>:<line>', () => {
  assert.equal(failurePlace({ file: join(ROOT, 'tests', 'us-05', 'a.spec.ts'), line: 37, column: 4 }), 'tests/us-05/a.spec.ts:37');
  assert.equal(failurePlace({ file: join(ROOT, 'pages', 'home.ts'), line: 9 }), 'pages/home.ts:9');
  assert.equal(failurePlace(null), null);
  assert.equal(failurePlace({ file: join(ROOT, 'tests', 'a.spec.ts') }), null);
});

test('known bugs: approved BUG-nnn reports in exactly this version, with failure lines, on the approved test files', () => {
  const hash = (text) => `h:${text.length}`;
  const specs = { 'tests/us-05/a.spec.ts': 'A1', 'tests/us-05/b.spec.ts': 'B1', 'tests/us-05/c.spec.ts': 'C1', 'tests/us-05/d.spec.ts': 'D2' };
  const specHash = (spec) => specs[spec] ?? null;
  const report = (file, spec, title, withLine = true) => ({
    file,
    text: `- **Test:** us-05/${spec} › ${title}\n${withLine ? '  - **Pád:** řádek 5\n' : ''}`,
  });
  const ok = report('docs/bugs/BUG-001-address.md', 'a.spec.ts', 't');
  const edited = report('docs/bugs/BUG-002-phone.md', 'b.spec.ts', 'u');
  const readme = report('docs/bugs/README.md', 'c.spec.ts', 'v');
  const noLine = report('docs/bugs/BUG-003-no-line.md', 'c.spec.ts', 'w', false);
  const testChanged = report('docs/bugs/BUG-004-test-changed.md', 'd.spec.ts', 'x');
  const oldApproval = report('docs/bugs/BUG-005-old-approval.md', 'a.spec.ts', 'y');
  const approvals = {
    [ok.file]: { sha256: hash(ok.text), tests: { 'tests/us-05/a.spec.ts': 'A1' } },
    [edited.file]: { sha256: 'h:0', tests: { 'tests/us-05/b.spec.ts': 'B1' } },
    [readme.file]: { sha256: hash(readme.text), tests: { 'tests/us-05/c.spec.ts': 'C1' } },
    [noLine.file]: { sha256: hash(noLine.text), tests: { 'tests/us-05/c.spec.ts': 'C1' } },
    [testChanged.file]: { sha256: hash(testChanged.text), tests: { 'tests/us-05/d.spec.ts': 'D1' } },
    [oldApproval.file]: { sha256: hash(oldApproval.text) }, // approved before approvals bound test files
  };
  const { known, unapproved } = knownBugs([ok, edited, readme, noLine, testChanged, oldApproval], approvals, hash, specHash);
  assert.deepEqual([...known], [['us-05/a.spec.ts › t', { file: ok.file, place: 'tests/us-05/a.spec.ts:5' }]]);
  assert.deepEqual(
    unapproved.map((u) => [u.file, u.key]),
    [
      [edited.file, 'us-05/b.spec.ts › u'],
      [noLine.file, 'us-05/c.spec.ts › w'],
      [testChanged.file, 'us-05/d.spec.ts › x'],
      [oldApproval.file, 'us-05/a.spec.ts › y'],
    ],
  );
  assert.match(unapproved[0].why, /not approved in this version/);
  assert.match(unapproved[1].why, /no failure line/);
  assert.match(unapproved[2].why, /tests\/us-05\/d\.spec\.ts.*approve the report again/);
  assert.match(unapproved[3].why, /approve the report again/);
});

test('run verdicts (check:done and gate): a known bug excuses only "failed" at its line in all three runs', () => {
  const key = 'us-05/a.spec.ts › t';
  const at = (line) => ({ file: join(ROOT, 'tests', 'us-05', 'a.spec.ts'), line });
  const run = (runId, status, line = 37) => ({ runId, tests: [{ file: 'us-05/a.spec.ts', title: 't', status, error: line ? { location: at(line) } : null }] });
  const failing = [run('1', 'failed'), run('2', 'failed'), run('3', 'failed')];
  const bug = new Map([[key, { file: 'docs/bugs/BUG-001-address.md', place: 'tests/us-05/a.spec.ts:37' }]]);
  assert.deepEqual(runVerdicts([key], failing, bug), [
    { key, ok: true, knownBug: 'docs/bugs/BUG-001-address.md', text: `${key} fails on the known bug docs/bugs/BUG-001-address.md at tests/us-05/a.spec.ts:37` },
  ]);
  assert.equal(runVerdicts([key], failing, new Map())[0].ok, false);
  assert.match(runVerdicts([key], failing, new Map())[0].text, /no approved bug report lists it/);
  // Another failure of the same test is not the known bug: other line, timedOut, a failure inside a page object.
  const otherLine = [run('1', 'failed'), run('2', 'failed', 90), run('3', 'failed')];
  assert.deepEqual(runVerdicts([key], otherLine, bug).map((v) => v.ok), [false]);
  assert.match(runVerdicts([key], otherLine, bug)[0].text, /expects "failed" at tests\/us-05\/a\.spec\.ts:37.*2:failed at tests\/us-05\/a\.spec\.ts:90/);
  assert.deepEqual(runVerdicts([key], [run('1', 'failed'), run('2', 'timedOut'), run('3', 'failed')], bug).map((v) => v.ok), [false]);
  const inPage = { runId: '2', tests: [{ file: 'us-05/a.spec.ts', title: 't', status: 'failed', error: { location: { file: join(ROOT, 'pages', 'p.ts'), line: 37 } } }] };
  assert.deepEqual(runVerdicts([key], [run('1', 'failed'), inPage, run('3', 'failed')], bug).map((v) => v.ok), [false]);
  assert.deepEqual(runVerdicts([key], [run('1', 'failed'), run('2', 'failed', null), run('3', 'failed')], bug).map((v) => v.ok), [false], 'no location');
  // A known bug does not excuse an unstable test or too few runs.
  const unstable = [run('1', 'failed'), run('2', 'passed', null), run('3', 'failed')];
  assert.deepEqual(runVerdicts([key], unstable, bug).map((v) => v.ok), [false]);
  assert.deepEqual(runVerdicts([key], failing.slice(1), bug).map((v) => v.ok), [false]);
  assert.deepEqual(runVerdicts([key], [record('1', 'passed'), record('2', 'passed'), record('3', 'passed')], new Map()), [{ key, ok: true, text: key }]);
});

test('run problems: skipped, missing, not executed, expected-to-fail and global errors make a run unusable', () => {
  const summary = { expected: 3, executed: 3, skipped: 0, missing: [], notExpectedToPass: [], reportErrors: [] };
  assert.deepEqual(runProblems({ summary }), []);
  // Failed tests alone are no run problem: runVerdicts judges them.
  assert.deepEqual(runProblems({ summary: { ...summary, failed: 1 } }), []);
  assert.equal(runProblems({ summary: { ...summary, executed: 2, missing: ['x'] } }).length, 2);
  assert.equal(runProblems({ summary: { ...summary, skipped: 1 } }).length, 1);
  assert.equal(runProblems({ summary: { ...summary, notExpectedToPass: ['x'] } }).length, 1);
  assert.equal(runProblems({ summary: { ...summary, reportErrors: ['boom'] } }).length, 1);
});
