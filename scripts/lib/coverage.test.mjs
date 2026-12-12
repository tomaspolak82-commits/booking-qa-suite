// Unit tests of the coverage overview (scripts/coverage.mjs, `npm run coverage`): run with `npm run test:scripts`.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { ROOT } from './config.mjs';

const coverage = (...args) => spawnSync(process.execPath, [join(ROOT, 'scripts', 'coverage.mjs'), ...args], { cwd: ROOT, encoding: 'utf8' });

test('coverage is a judge script run by npm run coverage, not a tool in docs/', () => {
  assert.equal(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts.coverage, 'node scripts/coverage.mjs');
  assert.equal(existsSync(join(ROOT, 'docs', 'tools', 'coverage.mjs')), false);
});

test('coverage without check:done prints the overview of every story and batch', () => {
  const r = coverage('--no-done');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^# Přehled pokrytí/m);
  assert.match(r.stdout, /Kritéria \(AK\) celkem: \d+/);
  assert.match(r.stdout, /^\| US-05 \|/m);
  assert.match(r.stdout, /Uzavření dávek se nekontrolovalo/);
});

test('coverage refuses unknown options and options without a value', () => {
  assert.equal(coverage('--bogus').status, 2);
  assert.equal(coverage('--out').status, 2);
  assert.equal(coverage('--json', '--no-done').status, 2);
  assert.equal(coverage('.').status, 2, 'the old repo-root argument');
});
