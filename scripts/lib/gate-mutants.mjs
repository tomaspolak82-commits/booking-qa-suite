// Part 5 of the gate (Tomáš 2026-12-11): the gate runs the mutants of changed batches itself, so the seen-to-fail proof
// does not rest only on mutation results the agents' side wrote. A mutant is due again when its own file, the spec it
// must fail in, the shared test code (pages/, data/, support/), the suite settings or the app commit changed since the
// last passed gate. The fingerprints of the passed gate are kept in reports/gate-last.json.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { APP_COMMIT, ROOT } from './config.mjs';
import { combinedHash, fileHash, hashFiles, listFiles, sha256 } from './fingerprint.mjs';

const SHARED = ['pages', 'data', 'support', 'playwright.config.ts', 'tsconfig.json', 'package.json', 'package-lock.json'];

// { "mutants/<id>.json": fingerprint } for every mutant file. A mutant whose spec file is missing is due like any changed
// one: mutate.mjs then fails on it and the gate does not pass, so such a fingerprint is never stored.
export function mutantFingerprints() {
  const shared = combinedHash({ ...hashFiles(SHARED), app: APP_COMMIT });
  const out = {};
  for (const file of listFiles(['mutants']).filter((f) => f.endsWith('.json'))) {
    const mutant = JSON.parse(readFileSync(join(ROOT, file), 'utf8'));
    const spec = join(ROOT, 'tests', mutant.expectFail?.file ?? '');
    const specHash = mutant.expectFail?.file && existsSync(spec) ? fileHash(spec) : 'missing spec';
    out[file] = sha256([fileHash(join(ROOT, file)), specHash, shared].join('\n'));
  }
  return out;
}

// Mutant files due again: new, or changed since the last passed gate (previous = null: never passed, all are due).
export function mutantsDue(current, previous) {
  return Object.keys(current)
    .filter((file) => !previous || previous[file] !== current[file])
    .sort();
}
