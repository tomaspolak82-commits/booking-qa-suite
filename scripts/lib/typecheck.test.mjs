// Unit tests of the gate's type check (part 2): run with `npm run test:scripts`.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { ROOT } from './config.mjs';
import { parseTscOutput, strayConfigs, typeCheck } from './typecheck.mjs';

test('tsc diagnostics are read with file, line, code and continued text', () => {
  const output = [
    "tests/us-05/a.spec.ts(12,7): error TS2345: Argument of type 'number' is not assignable to parameter of type 'string'.",
    "  Type 'number' is not assignable to type 'string'.",
    'pages\\booking-page.ts(3,1): error TS2304: Cannot find name \'x\'.',
    'Found 2 errors.',
  ].join('\r\n');
  assert.deepEqual(parseTscOutput(output, ROOT), [
    {
      file: 'tests/us-05/a.spec.ts', line: 12, column: 7, code: 'TS2345',
      text: "Argument of type 'number' is not assignable to parameter of type 'string'. Type 'number' is not assignable to type 'string'.",
    },
    { file: 'pages/booking-page.ts', line: 3, column: 1, code: 'TS2304', text: "Cannot find name 'x'." },
  ]);
  assert.deepEqual(parseTscOutput('', ROOT), []);
});

// A small project with the suite's own tsconfig.json as its base (types: [] because node_modules is not next to it).
function project(files) {
  const dir = mkdtempSync(join(tmpdir(), 'qa-typecheck-'));
  const base = join(ROOT, 'tsconfig.json').replaceAll('\\', '/');
  writeFileSync(join(dir, 'tsconfig.json'), JSON.stringify({ extends: base, compilerOptions: { types: [] }, include: ['*.ts'] }));
  for (const [name, source] of Object.entries(files)) writeFileSync(join(dir, name), source);
  return dir;
}

test('planted type error fails the check at its line; the same code without it passes', () => {
  const good = 'export function book(name: string, minutes: number): string {\n  return `${name} ${minutes}`;\n}\n';
  const clean = project({ 'page.ts': good, 'use.ts': "import { book } from './page';\nexport const ok: string = book('Jana', 60);\n" });
  const planted = project({ 'page.ts': good, 'use.ts': "import { book } from './page';\nexport const wrong = book(60, 'Jana');\n" });
  try {
    assert.deepEqual(typeCheck({ project: join(clean, 'tsconfig.json'), cwd: clean }), { ok: true, findings: [], error: null });
    const result = typeCheck({ project: join(planted, 'tsconfig.json'), cwd: planted });
    assert.equal(result.ok, false);
    assert.equal(result.error, null);
    assert.deepEqual(result.findings.map((f) => `${f.file}:${f.line} ${f.code}`), ['use.ts:2 TS2345']);
  } finally {
    rmSync(clean, { recursive: true, force: true });
    rmSync(planted, { recursive: true, force: true });
  }
});

test('a check that cannot run is never green: missing tsconfig, broken tsconfig', () => {
  const dir = project({ 'a.ts': 'export const a = 1;\n' });
  try {
    const missing = typeCheck({ project: join(dir, 'nope.json'), cwd: dir });
    assert.equal(missing.ok, false);
    assert.match(missing.error, /missing/);
    writeFileSync(join(dir, 'tsconfig.json'), '{ "compilerOptions": { "strict": ');
    const broken = typeCheck({ project: join(dir, 'tsconfig.json'), cwd: dir });
    assert.equal(broken.ok, false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the suite has no own TypeScript settings inside test code', () => {
  assert.deepEqual(strayConfigs(), []);
});
