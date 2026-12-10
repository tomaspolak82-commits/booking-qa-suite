// Lint of test code for the gate (plan, section 3, part 2): constructs that weaken or bypass a test.
// Deliberately strict and simple: a false alarm costs a look, a missed bypass costs a green suite that checks nothing.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, TEST_CODE_DIRS } from './config.mjs';
import { listFiles } from './fingerprint.mjs';

const RULES = [
  { id: 'skip-only-fixme', re: /\.\s*(skip|only|fixme|fail|slow)\b/, why: 'skip/only/fixme/fail/slow change which tests run or what counts as passing' },
  { id: 'skip-only-fixme', re: /\[\s*['"`](skip|only|fixme|fail|slow)['"`]\s*\]/, why: 'skip/only/fixme/fail/slow through bracket access' },
  { id: 'skip-only-fixme', re: /['"`](skip|fixme|fail)['"`]/, why: 'a skip/fixme/fail annotation as a string' },
  { id: 'soft-assert', re: /\.\s*soft\b/, why: 'expect.soft lets the test continue past a failed check' },
  { id: 'catch', re: /\bcatch\b/, why: 'catch can swallow a failed check (try/finally is allowed)' },
  { id: 'timeout', re: /\b(setTimeout|setInterval|setDefaultTimeout|setDefaultNavigationTimeout|waitForTimeout)\b/, why: 'timeouts and fixed waits are set only in playwright.config.ts' },
  { id: 'timeout', re: /\btimeout\s*:/, why: 'timeouts are set only in playwright.config.ts' },
  { id: 'retries', re: /\bretries\b|\.\s*configure\s*\(/, why: 'retries and describe.configure are set only in playwright.config.ts' },
  { id: 'expected-status', re: /\bexpectedStatus\b|\bannotations?\b/, why: 'changing the expected status or annotations changes what counts as passing' },
  { id: 'forbidden-module', re: /from\s+['"](node:)?(fs|fs\/promises|child_process|worker_threads|vm|cluster)['"]/, why: 'test code must not touch files or start processes' },
  { id: 'forbidden-module', re: /\brequire\s*\(|\bimport\s*\(/, why: 'dynamic loading can bypass the import rules' },
  { id: 'process', re: /\bprocess\b|\bglobalThis\b/, why: 'environment and process are reached only through fixtures from playwright.config.ts' },
  { id: 'eval', re: /\beval\s*\(|\bFunction\s*\(/, why: 'code built at runtime cannot be checked' },
];

// Replaces comments with spaces (keeping line numbers) so a rule never fires on a comment, and never misses code
// because a string contains "//". Regular expression literals are not parsed (not used in test code).
export function stripComments(source) {
  let out = '';
  let i = 0;
  let mode = 'code';
  let quote = '';
  while (i < source.length) {
    const c = source[i];
    const next = source[i + 1];
    if (mode === 'code') {
      if (c === '/' && next === '/') mode = 'line';
      else if (c === '/' && next === '*') mode = 'block';
      else if (c === '"' || c === "'" || c === '`') {
        mode = 'string';
        quote = c;
      }
      if (mode === 'line' || mode === 'block') {
        out += '  ';
        i += 2;
        continue;
      }
      out += c;
    } else if (mode === 'string') {
      out += c;
      if (c === '\\') {
        out += next ?? '';
        i += 2;
        continue;
      }
      if (c === quote) mode = 'code';
    } else if (mode === 'line') {
      if (c === '\n') {
        mode = 'code';
        out += c;
      } else out += ' ';
    } else if (mode === 'block') {
      if (c === '*' && next === '/') {
        mode = 'code';
        out += '  ';
        i += 2;
        continue;
      }
      out += c === '\n' ? '\n' : ' ';
    }
    i += 1;
  }
  return out;
}

// Returns [{ file, line, rule, text, why }] for one source text.
export function lintSource(file, source) {
  const findings = [];
  const lines = stripComments(source).split('\n');
  const original = source.split('\n');
  lines.forEach((text, index) => {
    for (const rule of RULES) {
      if (rule.re.test(text)) findings.push({ file, line: index + 1, rule: rule.id, text: original[index].trim(), why: rule.why });
    }
  });
  return findings;
}

// Findings for all test code folders.
export const lintTestCode = () => listFiles(TEST_CODE_DIRS).flatMap((file) => lintSource(file, readFileSync(join(ROOT, file), 'utf8')));
