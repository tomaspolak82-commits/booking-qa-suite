// Unit tests of the batch done-check (procedure 2): run with `npm run test:scripts`.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bugTests, codeMask, honestProof, knownBugs, lintSpec, mutationProof, retargetedResults, runProblems, runVerdicts, stability, tcTags, testBlocks } from './batch.mjs';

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

test('mutation proof: only a kill by this test at the expected line on the current inputs counts', () => {
  const t = { file: 'us-05/a.spec.ts', title: 't' };
  const inputs = { 'tests/a': '1' };
  const result = (overrides = {}) => ({
    verdict: 'killed at the expected line',
    cleanPassed: true,
    mutant: { id: 'm', expectFail: { file: 'us-05/a.spec.ts', line: 10 } },
    failures: [{ test: 't', file: 'us-05/a.spec.ts', line: 10 }],
    ...overrides,
  });
  const entry = (r, mutantInputs = inputs, cleanInputs = inputs) => ({ result: r, mutantInputs, cleanInputs });
  assert.deepEqual(mutationProof(t, [entry(result())], inputs), { ok: true, mutant: 'm' });
  assert.equal(mutationProof(t, [entry(result(), { 'tests/a': 'old' })], inputs).ok, false, 'test changed since');
  assert.equal(mutationProof(t, [entry(result({ cleanPassed: false }))], inputs).ok, false, 'clean run failed');
  assert.equal(mutationProof(t, [entry(result({ failures: [{ test: 'other', file: 'us-05/a.spec.ts', line: 10 }] }))], inputs).ok, false, 'another test');
  assert.equal(mutationProof(t, [entry(result({ verdict: 'killed elsewhere' }))], inputs).ok, false);
  assert.equal(mutationProof(t, [entry(result(), null)], inputs).ok, false, 'mutant run record missing');
});

test('retargeted mutant: expectFail moved onto the line where an earlier attempt failed', () => {
  const mutant = (line, overrides = {}) => ({ id: 'm', file: 'src/a.ts', find: 'x', replace: 'y', expectFail: { file: 'us-07/c.spec.ts', line }, ...overrides });
  const result = (recordedAt, verdict, m, lines) => ({ recordedAt, verdict, mutant: m, failures: lines.map((line) => ({ file: 'us-07/c.spec.ts', line })) });
  const attempt = result('2026-12-10T20:55:49Z', 'killed elsewhere', mutant(113), [112]);
  const moved = result('2026-12-10T20:56:26Z', 'killed at the expected line', mutant(112), [112]);
  assert.deepEqual(retargetedResults([moved, attempt]), [{ result: moved, earlier: attempt }], 'the US-05 review case');
  const renamed = result('2026-12-10T20:57:00Z', 'killed at the expected line', mutant(112, { id: 'other' }), [112]);
  assert.equal(retargetedResults([attempt, renamed]).length, 1, 'same change under a new id');
  assert.deepEqual(retargetedResults([attempt, result('2026-12-10T20:57:00Z', 'killed at the expected line', mutant(113), [113])]), [], 'target kept');
  const elsewhere = result('2026-12-10T20:57:00Z', 'killed at the expected line', mutant(120), [120]);
  assert.deepEqual(retargetedResults([attempt, elsewhere]), [], 'moved to a line the attempt did not fail at');
  const otherChange = result('2026-12-10T20:57:00Z', 'killed at the expected line', mutant(112, { id: 'n', replace: 'z' }), [112]);
  assert.deepEqual(retargetedResults([attempt, otherChange]), [], 'a different mutation');
  const before = result('2026-12-10T20:50:00Z', 'killed at the expected line', mutant(112), [112]);
  assert.deepEqual(retargetedResults([attempt, before]), [], 'older than the failed attempt');
  const samePath = result('2026-12-10T20:57:00Z', 'killed at the expected line', mutant(112, { id: 'other', file: './src\\a.ts' }), [112]);
  assert.equal(retargetedResults([attempt, samePath]).length, 1, 'same app file written differently');
});

test('honest proof: a retargeted result alone does not prove a test, another honest mutant does', () => {
  const t = { file: 'us-07/c.spec.ts', title: 't' };
  const inputs = { 'tests/a': '1' };
  const mutant = (id, line, replace = 'y') => ({ id, file: 'src/a.ts', find: 'x', replace, expectFail: { file: 'us-07/c.spec.ts', line } });
  const entry = (recordedAt, verdict, m, line) => ({
    result: { recordedAt, verdict, cleanPassed: true, mutant: m, failures: [{ test: 't', file: 'us-07/c.spec.ts', line }] },
    mutantInputs: inputs,
    cleanInputs: inputs,
  });
  const attempt = entry('2026-12-10T20:55:49Z', 'killed elsewhere', mutant('m', 113), 112);
  const moved = entry('2026-12-10T20:56:26Z', 'killed at the expected line', mutant('m', 112), 112);
  assert.deepEqual(honestProof(t, [attempt, moved], inputs), { ok: false, retargetedOnly: true });
  const honest = entry('2026-12-10T21:11:37Z', 'killed at the expected line', mutant('n', 140, 'z'), 140);
  assert.deepEqual(honestProof(t, [attempt, moved, honest], inputs), { ok: true, mutant: 'n' });
  assert.deepEqual(honestProof(t, [attempt], inputs), { ok: false, retargetedOnly: false });
});

test('bug report test lines', () => {
  const text = '# BUG-001: x\n\n- **AK:** US-05/AK2\n- **Test:** us-05/a.spec.ts › address is not stored\n- **Test:** us-05/b.spec.ts›other\n';
  assert.deepEqual(bugTests(text), ['us-05/a.spec.ts › address is not stored', 'us-05/b.spec.ts › other']);
});

test('known bugs: only approved BUG-nnn reports in exactly this version count', () => {
  const hash = (text) => `h:${text.length}`;
  const ok = { file: 'docs/bugs/BUG-001-address.md', text: '- **Test:** us-05/a.spec.ts › t\n' };
  const edited = { file: 'docs/bugs/BUG-002-phone.md', text: '- **Test:** us-05/b.spec.ts › u\n' };
  const readme = { file: 'docs/bugs/README.md', text: '- **Test:** us-05/c.spec.ts › v\n' };
  const approvals = { [ok.file]: { sha256: hash(ok.text) }, [edited.file]: { sha256: 'h:0' }, [readme.file]: { sha256: hash(readme.text) } };
  const { known, unapproved } = knownBugs([ok, edited, readme], approvals, hash);
  assert.deepEqual([...known], [['us-05/a.spec.ts › t', ok.file]]);
  assert.deepEqual(unapproved, [{ file: edited.file, key: 'us-05/b.spec.ts › u' }]);
});

test('run verdicts (check:done and gate): failing three times passes only with an approved bug report', () => {
  const key = 'us-05/a.spec.ts › t';
  const failing = [record('1', 'failed'), record('2', 'failed'), record('3', 'failed')];
  const bug = new Map([[key, 'docs/bugs/BUG-001-address.md']]);
  assert.deepEqual(runVerdicts([key], failing, bug), [{ key, ok: true, text: `${key} fails on the known bug docs/bugs/BUG-001-address.md` }]);
  assert.equal(runVerdicts([key], failing, new Map())[0].ok, false);
  assert.match(runVerdicts([key], failing, new Map())[0].text, /no approved bug report lists it/);
  // A known bug does not excuse an unstable test or too few runs.
  const unstable = [record('1', 'failed'), record('2', 'passed'), record('3', 'failed')];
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
