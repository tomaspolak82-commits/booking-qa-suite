// Type check of the test code (gate, part 2): tsc --noEmit over tsconfig.json, which covers tests/, pages/, support/
// and data/. Catches what Playwright's transpiler lets through: a page object method called with wrong arguments, a
// misspelt property, a missing await on a typed value. docs/decisions.md, 2026-12-11: Kontrola typů v bráně.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT, TEST_CODE_DIRS } from './config.mjs';
import { listFiles } from './fingerprint.mjs';

const TSC = join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');

// Diagnostics of `tsc --pretty false`: "file(line,col): error TSnnnn: text". Lines that continue a message (indented)
// are joined to it. Returns [{ file, line, column, code, text }]; file is relative to cwd with forward slashes.
export function parseTscOutput(output, cwd = ROOT) {
  const findings = [];
  for (const raw of output.split(/\r?\n/)) {
    const match = /^(.+?)\((\d+),(\d+)\): error (TS\d+): (.*)$/.exec(raw);
    if (match) {
      const [, file, line, column, code, text] = match;
      findings.push({ file: relative(cwd, join(cwd, file)).replaceAll('\\', '/'), line: Number(line), column: Number(column), code, text });
    } else if (/^\s+\S/.test(raw) && findings.length > 0) {
      findings.at(-1).text += ` ${raw.trim()}`;
    }
  }
  return findings;
}

// tsconfig or jsconfig files inside the test code. Playwright uses the closest one for each file, so such a file would
// change how the tests are transpiled (paths, baseUrl) without passing the root tsconfig.json, a judge file.
export const strayConfigs = () => listFiles(TEST_CODE_DIRS).filter((file) => /(^|\/)(tsconfig|jsconfig)[^/]*\.json$/i.test(file));

// Runs the check. Returns { ok, findings, error }: ok only when tsc exits 0 with no finding; error when tsc could not
// run or failed without a parsable diagnostic (bad tsconfig, missing compiler), so a broken check never looks green.
export function typeCheck({ project = join(ROOT, 'tsconfig.json'), cwd = ROOT } = {}) {
  if (!existsSync(TSC)) return { ok: false, findings: [], error: `TypeScript is not installed (${relative(ROOT, TSC)} missing)` };
  if (!existsSync(project)) return { ok: false, findings: [], error: `${project} missing` };
  const run = spawnSync(process.execPath, [TSC, '--noEmit', '--pretty', 'false', '-p', project], { cwd, encoding: 'utf8' });
  if (run.error) return { ok: false, findings: [], error: run.error.message };
  const output = `${run.stdout ?? ''}${run.stderr ?? ''}`;
  const findings = parseTscOutput(output, cwd);
  if (run.status === 0 && findings.length === 0) return { ok: true, findings, error: null };
  return { ok: false, findings, error: findings.length === 0 ? `tsc exited ${run.status}: ${output.trim().split('\n')[0] || 'no output'}` : null };
}
