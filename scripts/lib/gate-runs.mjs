// Test selection of the gate (docs/decisions.md, 2026-12-12: Zadání údržby soudců, zrychlení brány a pásmo serveru):
// part 5 runs only the test that holds a mutant's expectFail line, part 4b repeats the tests that are new or changed
// since the last passed gate. Both pick from the list part 4 made once (lib/run-suite.mjs, runSuite().listed).
import { join } from 'node:path';
import { ROOT } from './config.mjs';
import { fileHash, listFiles } from './fingerprint.mjs';

export const REPEAT_EACH = 10;

// The listed test whose body holds `line` of `file` (relative to tests/): the test declared last at or before the line.
// A line in a helper outside any test may pick the wrong test; the mutant then survives and the gate fails, it never
// passes by it (the verdict still needs a failure at exactly expectFail's file and line). Returns { test, problem }.
export function testAtLine(listed, { file, line }, tag) {
  const candidates = listed.filter((t) => t.file === file && t.line <= line).sort((a, b) => b.line - a.line);
  if (candidates.length === 0) return { test: null, problem: `no listed test in tests/${file} starts at or before line ${line}` };
  const test = candidates[0];
  const plain = tag.replace(/^@/, '');
  if (!test.tags.some((t) => t.replace(/^@/, '') === plain)) {
    return { test: null, problem: `the test holding tests/${file}:${line} ("${test.title}", line ${test.line}) does not carry the mutant's tag ${tag}` };
  }
  return { test, problem: null };
}

// { "<file relative to tests/>": hash } of every spec file, kept in reports/gate-last.json by a passed gate.
export function specFingerprints() {
  const out = {};
  for (const file of listFiles(['tests']).filter((f) => /\.spec\.ts$/.test(f))) out[file.replace(/^tests\//, '')] = fileHash(join(ROOT, file));
  return out;
}

// Listed tests to repeat: those in a spec file that is new or changed since the last passed gate (previous = null or
// without specs: never repeated, so all are due), except tests part 4 judged as failing on an approved known bug (they
// fail every time by design; part 4 already required the same failure in all three runs).
export function testsToRepeat(listed, current, previous, knownBugKeys = new Set()) {
  const changed = new Set(Object.keys(current).filter((file) => !previous || previous[file] !== current[file]));
  return listed.filter((t) => changed.has(t.file) && !knownBugKeys.has(`${t.file} › ${t.title}`));
}

// Verdict of the repeat run: every selected test passed each repetition. Returns [text] of the problems.
export function repeatProblems(record, selected, repeatEach) {
  const problems = [];
  for (const t of selected) {
    const results = record.tests.filter((r) => r.id === t.id);
    const bad = results.filter((r) => r.status !== 'passed');
    if (results.length !== repeatEach) problems.push(`${t.file} › ${t.title}: ${results.length} of ${repeatEach} repetitions ran`);
    else if (bad.length > 0) {
      const places = bad.map((r) => `${r.status}${r.error?.location ? ` at line ${r.error.location.line}` : ''}`).join(', ');
      problems.push(`${t.file} › ${t.title}: unstable, ${bad.length} of ${repeatEach} repetitions did not pass (${places})`);
    }
  }
  return problems;
}
