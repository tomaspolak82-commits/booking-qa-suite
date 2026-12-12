// Test selection of the gate (docs/decisions.md, 2026-12-12: Zadání údržby soudců, zrychlení brány a pásmo serveru):
// part 4b repeats the tests that are new or changed since the last passed gate, picked from the list part 4 made once
// (lib/run-suite.mjs, runSuite().listed).
import { join } from 'node:path';
import { ROOT } from './config.mjs';
import { fileHash, listFiles } from './fingerprint.mjs';

export const REPEAT_EACH = 10;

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
