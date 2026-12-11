// Checks for closing a batch (procedure 2, plan section 6), used by scripts/check-batch-done.mjs and, for the verdict
// over three runs and known bugs, by scripts/gate.mjs. Pure functions, except readKnownBugs, which reads docs/bugs/.
import { existsSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { ROOT } from './config.mjs';
import { listFiles } from './fingerprint.mjs';
import { approvalHash } from './test-cases.mjs';

// Test sources are scanned without a TypeScript parser: comments and string contents are blanked first, so a rule never
// fires on text and never misses code because a string contains a bracket.

// Same length and line breaks as the source; comments and the contents of string literals become spaces.
// Template literal placeholders count as string content (test code does not build locators inside them).
export function codeMask(source) {
  let out = '';
  let mode = 'code';
  let quote = '';
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    const next = source[i + 1];
    const blank = c === '\n' ? '\n' : ' ';
    if (mode === 'code') {
      if (c === '/' && next === '/') { mode = 'line'; out += ' '; continue; }
      if (c === '/' && next === '*') { mode = 'block'; out += ' '; continue; }
      if (c === '"' || c === "'" || c === '`') { mode = 'string'; quote = c; }
      out += c;
    } else if (mode === 'string') {
      if (c === '\\') { out += ' ' + (next === '\n' ? '\n' : ' '); i += 1; continue; }
      if (c === quote) { mode = 'code'; out += c; continue; }
      out += blank;
    } else if (mode === 'line') {
      if (c === '\n') mode = 'code';
      out += blank;
    } else {
      if (c === '*' && next === '/') { mode = 'code'; out += '  '; i += 1; continue; }
      out += blank;
    }
  }
  return out;
}

const lineOf = (text, index) => text.slice(0, index).split('\n').length;

// Top-level calls test('title', …) with their line and body (text between the parentheses, masked).
export function testBlocks(source) {
  const masked = codeMask(source);
  const blocks = [];
  const re = /(^|[^.\w$])test\s*\(/g;
  let match;
  while ((match = re.exec(masked)) !== null) {
    const open = match.index + match[0].length - 1;
    let depth = 0;
    let close = -1;
    for (let i = open; i < masked.length; i++) {
      if (masked[i] === '(') depth += 1;
      else if (masked[i] === ')') {
        depth -= 1;
        if (depth === 0) { close = i; break; }
      }
    }
    const titleMatch = /^\(\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/.exec(source.slice(open));
    blocks.push({
      title: titleMatch ? titleMatch[2] : null,
      line: lineOf(source, open),
      body: close === -1 ? masked.slice(open) : masked.slice(open, close + 1),
    });
    if (close !== -1) re.lastIndex = close;
  }
  return blocks;
}

const LOCATOR_CALL = /\.\s*(getBy[A-Z]\w*|locator|\$\$?)\s*\(/;
const ASSERTION = /\bexpect\s*(\.\s*\w+\s*)?\(/;

// Findings for one spec file: locators outside page objects and tests that end without an assertion.
export function lintSpec(file, source) {
  const findings = [];
  codeMask(source).split('\n').forEach((text, index) => {
    if (LOCATOR_CALL.test(text)) findings.push({ file, line: index + 1, rule: 'locator-in-test', why: 'locators belong to page objects in pages/' });
  });
  for (const block of testBlocks(source)) {
    if (block.title === null) findings.push({ file, line: block.line, rule: 'test-title', why: 'test title must be a plain string literal' });
    if (!ASSERTION.test(block.body)) findings.push({ file, line: block.line, rule: 'no-assertion', why: `test "${block.title}" has no expect(...)` });
  }
  return findings;
}

export const testKey = (t) => `${t.file} › ${t.title}`;
// Test case ids among a test's tags; Playwright's JSON report lists tags without the leading "@".
export const tcTags = (tags) => tags.map((tag) => tag.replace(/^@/, '')).filter((tag) => /^TC-\d{2}-\d{2}$/.test(tag));

// Stability of one test (plan, section 6, procedure 2): its last three results in valid runs (current inputs, clean app).
// records: valid run records sorted by start time, oldest first. Returns { status: 'passed'|'failing'|'unstable'|'too-few', runs }.
export function stability(key, records) {
  const results = records
    .map((record) => ({ runId: record.runId, test: record.tests.find((t) => testKey(t) === key) }))
    .filter((r) => r.test && r.test.status !== 'skipped' && r.test.status !== 'not run');
  const last = results.slice(-3);
  const runs = last.map((r) => ({ runId: r.runId, status: r.test.status }));
  if (last.length < 3) return { status: 'too-few', runs };
  if (last.every((r) => r.test.status === 'passed')) return { status: 'passed', runs };
  if (last.every((r) => r.test.status !== 'passed')) return { status: 'failing', runs };
  return { status: 'unstable', runs };
}

// Seen-to-fail proof of one test: a mutation result killed at the expected line by THIS test, the clean run after it
// passed, and both runs used the current test inputs. results: [{ result, mutantInputs, cleanInputs }].
export function mutationProof(test, results, currentInputs) {
  const same = (inputs) => inputs !== null && JSON.stringify(inputs) === JSON.stringify(currentInputs);
  for (const { result, mutantInputs, cleanInputs } of results) {
    if (result.verdict !== 'killed at the expected line' || !result.cleanPassed) continue;
    const hit = result.failures.some(
      (f) => f.test === test.title && f.file === test.file && f.file === result.mutant.expectFail.file && f.line === result.mutant.expectFail.line,
    );
    if (hit && same(mutantInputs) && same(cleanInputs)) return { ok: true, mutant: result.mutant.id };
  }
  return { ok: false };
}

// Mutation results whose target followed the outcome instead of the acceptance criterion: an earlier attempt of the same
// mutation (same id, or same file + find + replace) did not kill at its expected line, and a later result has expectFail
// moved onto a line where that attempt failed (review of US-05, finding 1). Such a result is no seen-to-fail proof.
// results: mutation result files. Returns [{ result, earlier }], one per retargeted later result.
export function retargetedResults(results) {
  // mutate.mjs normalises the target path before applying it, so "./src/a.ts" and "src\a.ts" are the same file.
  const appFile = (file) => posix.normalize(file.replaceAll('\\', '/'));
  const sameMutation = (a, b) => a.id === b.id || (appFile(a.file) === appFile(b.file) && a.find === b.find && a.replace === b.replace);
  const at = (place) => `${place.file}:${place.line}`;
  const found = [];
  for (const later of results) {
    const target = at(later.mutant.expectFail);
    const earlier = results.find(
      (e) =>
        e.recordedAt < later.recordedAt &&
        e.verdict !== 'killed at the expected line' &&
        sameMutation(e.mutant, later.mutant) &&
        at(e.mutant.expectFail) !== target &&
        e.failures.some((f) => at(f) === target),
    );
    if (earlier) found.push({ result: later, earlier });
  }
  return found;
}

// Seen-to-fail proof of one test with retargeted results left out (check-batch-done, part 5).
// Returns { ok: true, mutant } or { ok: false, retargetedOnly } (true = only a retargeted result would have proved it).
export function honestProof(test, results, currentInputs) {
  const retargeted = new Set(retargetedResults(results.map((e) => e.result)).map((r) => r.result));
  const proof = mutationProof(test, results.filter((e) => !retargeted.has(e.result)), currentInputs);
  if (proof.ok) return proof;
  return { ok: false, retargetedOnly: mutationProof(test, results, currentInputs).ok };
}

// Known application bugs: approved reports in docs/bugs/ with lines "- **Test:** <file> › <title>".
export function bugTests(text) {
  return text
    .split(/\r?\n/)
    .map((line) => /^- \*\*Test:\*\*\s*(.+?)\s*$/.exec(line)?.[1])
    .filter(Boolean)
    .map((value) => value.replace(/\s*›\s*/, ' › '));
}

// Bug reports in docs/bugs/ that count: named BUG-nnn-…md and approved by Tomáš in exactly this version.
// reports: [{ file, text }]; approvals: docs/approvals.json; hash: approvalHash of lib/test-cases.mjs.
// Returns { known: Map(test key -> report file), unapproved: [{ file, key }] } (a listed test whose report is not approved).
export function knownBugs(reports, approvals, hash) {
  const known = new Map();
  const unapproved = [];
  for (const { file, text } of reports) {
    if (!/(^|\/)BUG-\d{3}-[^/]*\.md$/.test(file)) continue;
    const approved = approvals[file]?.sha256 === hash(text);
    for (const key of bugTests(text)) {
      if (approved) known.set(key, file);
      else unapproved.push({ file, key });
    }
  }
  return { known, unapproved };
}

// knownBugs over the reports in docs/bugs/ and the approvals in docs/approvals.json of this repository.
export function readKnownBugs() {
  const approvalsFile = join(ROOT, 'docs', 'approvals.json');
  const approvals = existsSync(approvalsFile) ? JSON.parse(readFileSync(approvalsFile, 'utf8')) : {};
  const reports = listFiles(['docs/bugs']).map((file) => ({ file, text: readFileSync(join(ROOT, file), 'utf8') }));
  return knownBugs(reports, approvals, approvalHash);
}

// Verdict over the last three runs of each test, shared by check:done (part 4) and the gate (part 4): a test passes
// when it passed all three, or failed all three and an approved bug report lists it. Anything else stops.
// records: run records oldest first; known: Map from knownBugs. Returns [{ key, ok, text }].
export function runVerdicts(keys, records, known) {
  return keys.map((key) => {
    const s = stability(key, records);
    const runs = s.runs.map((r) => `${r.runId}:${r.status}`).join(', ');
    if (s.status === 'passed') return { key, ok: true, text: key };
    if (s.status === 'failing' && known.has(key)) return { key, ok: true, text: `${key} fails on the known bug ${known.get(key)}` };
    if (s.status === 'failing') return { key, ok: false, text: `${key}: failed its last three runs and no approved bug report lists it (${runs})` };
    if (s.status === 'unstable') return { key, ok: false, text: `${key}: unstable, last three runs ${runs}` };
    return { key, ok: false, text: `${key}: only ${s.runs.length} run(s) on the current inputs, three needed (npm test -- --tag …)` };
  });
}

// Problems of one run record other than failed tests (those are judged by runVerdicts): a run with any of them does
// not count, whatever its tests did. Returns a list of messages, empty when the run is usable.
export function runProblems(record) {
  const s = record.summary;
  const problems = [];
  if (s.executed !== s.expected) problems.push(`${s.executed} of ${s.expected} listed tests executed`);
  if (s.skipped > 0) problems.push(`${s.skipped} test(s) skipped`);
  if (s.missing.length > 0) problems.push(`not executed: ${s.missing.join(', ')}`);
  if (s.notExpectedToPass.length > 0) problems.push(`expected not to pass (test.fail or similar): ${s.notExpectedToPass.join(', ')}`);
  if (s.reportErrors.length > 0) problems.push(`errors outside tests: ${s.reportErrors.join('; ')}`);
  return problems;
}
