// Open triage for the Stop hook stop-dod: failing tests of the last run without a complete bug report in docs/bugs/.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Fields of a complete report (docs/bugs/README.md); each needs content, not just the label or a placeholder.
const FIELDS = ['AK', 'Test', 'Závažnost', 'Kroky', 'Očekávání podle AK', 'Skutečnost', 'Důkaz'];
const PLACEHOLDER = /^(?:…|\.\.\.|TODO|TBD|\?|<[^>]*>)$/i;

// Problems of one report text: missing or empty fields. [] = complete.
export function reportProblems(text) {
  const lines = text.split(/\r?\n/);
  const problems = [];
  for (const field of FIELDS) {
    const label = `- **${field}:**`;
    const index = lines.findIndex((line) => line.startsWith(label));
    if (index === -1) {
      problems.push(`missing "${field}"`);
      continue;
    }
    let value = lines[index].slice(label.length).trim();
    // A list field (Kroky) has its content on the indented lines below.
    if (value === '') value = (lines.slice(index + 1).find((line) => /^\s+\S/.test(line)) ?? '').trim();
    if (value === '' || PLACEHOLDER.test(value.replace(/^\d+\.\s*/, ''))) problems.push(`empty "${field}"`);
  }
  const proof = lines.find((line) => line.startsWith('- **Důkaz:**')) ?? '';
  if (proof && !/reports\/runs\/|test-results\//.test(proof)) problems.push('"Důkaz" names no run record or trace');
  return problems;
}

// Failing tests of a run record on the clean app, as "file › title". A run on a mutated app fails on purpose.
export function failingTests(record) {
  if (!record || record.app?.dirty) return [];
  return (record.tests ?? []).filter((t) => t.status !== 'passed' && t.status !== 'skipped').map((t) => `${t.file} › ${t.title}`);
}

const testLine = (line) => /^- \*\*Test:\*\*\s*(.+?)\s*$/.exec(line)?.[1]?.replace(/\s*›\s*/, ' › ');

// Reports in a folder: test key -> problems of the best report that lists it ([] = complete).
export function reportsByTest(bugsDir) {
  const byTest = new Map();
  if (!existsSync(bugsDir)) return byTest;
  for (const name of readdirSync(bugsDir).filter((n) => /^BUG-\d{3}-.*\.md$/.test(n))) {
    const text = readFileSync(join(bugsDir, name), 'utf8');
    const problems = reportProblems(text).map((p) => `${name}: ${p}`);
    for (const key of text.split(/\r?\n/).map(testLine).filter(Boolean)) {
      if (!byTest.has(key) || problems.length === 0) byTest.set(key, problems);
    }
  }
  return byTest;
}

// Failing tests of the record that no complete report covers: [{ key, problems }].
export function openTriage(record, bugsDir) {
  const known = reportsByTest(bugsDir);
  return failingTests(record)
    .map((key) => ({ key, problems: known.get(key) ?? ['no report in docs/bugs/ lists this test'] }))
    .filter((entry) => entry.problems.length > 0);
}
