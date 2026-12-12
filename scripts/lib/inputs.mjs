// Inputs a verdict depends on (docs/decisions.md, 2026-12-12: kratší brána a otisk vstupů po dávkách).
// - Batch fingerprint (check:done): the batch's spec files, every file they import (followed through pages/, support/,
//   data/), the import closure of playwright.config.ts and the judges of a run (config.mjs RUN_JUDGES). A change in
//   another batch's spec file leaves it alone; a change in a shared file it imports does not.
// - Shared state (gate): app commit, pages/, support/, data/ and the judges of a run. A change since the last passed
//   gate makes the gate run the whole suite 3× instead of once.
// Pure functions take what they read as arguments; the *Now helpers read this repository.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';
import { codeMask, tcTags } from './batch.mjs';
import { ROOT, RUN_INPUTS, RUN_JUDGES, SHARED_CODE_DIRS } from './config.mjs';
import { combinedHash, fileHash, hashFiles, listFiles } from './fingerprint.mjs';

export const FULL_RUNS = { usual: 1, afterSharedChange: 3 };

// Module specifiers a TypeScript or JavaScript source imports: `from '…'`, `import '…'`, `import('…')`, `require('…')`.
// Comments and other strings are ignored (the code mask keeps quotes, blanks their contents).
export function importSpecifiers(source) {
  const masked = codeMask(source);
  const out = [];
  const re = /(?:\bfrom|\bimport|\bimport\s*\(|\brequire\s*\()\s*(['"])/g;
  let match;
  while ((match = re.exec(masked)) !== null) {
    const open = match.index + match[0].length - 1;
    const close = masked.indexOf(match[1], open + 1);
    if (close === -1) continue;
    out.push(source.slice(open + 1, close));
    re.lastIndex = close + 1;
  }
  return out;
}

const RESOLVE_SUFFIXES = ['', '.ts', '.tsx', '.mts', '.mjs', '.js', '.json', '/index.ts', '/index.mjs', '/index.js'];

// Repo-relative file a relative specifier points to, null for a package ('pg', 'node:fs', '@playwright/test').
// Throws when a relative import resolves to no file or leaves the repository: an unknown input is never skipped.
export function resolveImport(fromFile, specifier, isFile) {
  if (!specifier.startsWith('.')) return null;
  const base = posix.normalize(posix.join(posix.dirname(fromFile), specifier));
  if (base.startsWith('..')) throw new Error(`${fromFile}: import '${specifier}' leaves the repository`);
  const candidates = RESOLVE_SUFFIXES.map((suffix) => base + suffix);
  if (base.endsWith('.js')) candidates.unshift(`${base.slice(0, -3)}.ts`); // TypeScript's './x.js' for x.ts
  const found = candidates.find(isFile);
  if (!found) throw new Error(`${fromFile}: import '${specifier}' resolves to no file`);
  return found;
}

// Start files plus every file they import, transitively. read(file) -> source, isFile(file) -> boolean; a file for
// which leaf(file) is true is listed but not followed. Sorted.
export function importClosure(startFiles, read, isFile, leaf = () => false) {
  const seen = new Set();
  const queue = [...startFiles];
  while (queue.length > 0) {
    const file = queue.shift();
    if (seen.has(file)) continue;
    seen.add(file);
    if (leaf(file) || !/\.(ts|tsx|mts|mjs|js)$/.test(file)) continue; // data files (JSON) import nothing
    for (const specifier of importSpecifiers(read(file))) {
      const target = resolveImport(file, specifier, isFile);
      if (target && !seen.has(target)) queue.push(target);
    }
  }
  return [...seen].sort();
}

// Spec files of a batch (repo-relative, existing now): those in which a run record has a test tagged with a test
// case of the batch, and those whose source names a test case id of the batch (a file not run yet).
// records: run records; batchIds: Set of TC ids; specSources: Map repo-relative spec file -> source.
export function batchSpecFiles(records, batchIds, specSources) {
  const specs = new Set();
  for (const record of records) {
    for (const t of record.tests) {
      const file = `tests/${t.file}`;
      if (specSources.has(file) && tcTags(t.tags).some((id) => batchIds.has(id))) specs.add(file);
    }
  }
  for (const [file, source] of specSources) {
    if ([...batchIds].some((id) => new RegExp(`\\b${id}\\b`).test(source))) specs.add(file);
  }
  return [...specs].sort();
}

// A run record ran exactly these inputs: every file has the same fingerprint in the record.
export const recordMatches = (record, files) => Object.entries(files).every(([file, hash]) => record.inputs?.[file] === hash);

// Whole-suite runs the gate needs: 3 when the app commit, shared code or a judge of a run changed since the last passed
// gate (or that gate kept no shared state), otherwise 1. previous/current: { appCommit, files }.
// Returns { runs, reasons: [text] }.
export function fullRunsDecision(previous, current) {
  if (!previous?.files || !previous.appCommit) {
    return { runs: FULL_RUNS.afterSharedChange, reasons: ['the last passed gate kept no shared state'] };
  }
  const reasons = [];
  if (previous.appCommit !== current.appCommit) reasons.push(`app commit ${previous.appCommit.slice(0, 7)} -> ${current.appCommit.slice(0, 7)}`);
  const files = new Set([...Object.keys(previous.files), ...Object.keys(current.files)]);
  for (const file of [...files].sort()) {
    if (!(file in previous.files)) reasons.push(`new: ${file}`);
    else if (!(file in current.files)) reasons.push(`removed: ${file}`);
    else if (previous.files[file] !== current.files[file]) reasons.push(`changed: ${file}`);
  }
  return { runs: reasons.length > 0 ? FULL_RUNS.afterSharedChange : FULL_RUNS.usual, reasons };
}

// --- This repository ---------------------------------------------------------------------------------------------

const isFileNow = (rel) => existsSync(join(ROOT, rel)) && statSync(join(ROOT, rel)).isFile();
const readNow = (rel) => readFileSync(join(ROOT, rel), 'utf8');
const inRunInputs = (rel) => RUN_INPUTS.some((entry) => rel === entry || rel.startsWith(`${entry}/`));
// The app under test: its files are proved by the pinned commit and the clean check of every run record, not hashed.
const inApp = (rel) => rel.startsWith('app_src/');

// { file: source } of every spec file under tests/ now.
export const specSourcesNow = () => new Map(listFiles(['tests']).filter((f) => /\.spec\.ts$/.test(f)).map((f) => [f, readNow(f)]));

// Batch fingerprint now: { files: { file: hash }, hash, outside: [files imported from outside the run inputs] }.
// A file outside the run inputs and the app (e.g. scripts/) is not in run records, so no record could prove it: the
// caller fails.
export function batchInputsNow(specs) {
  const closure = importClosure([...specs, 'playwright.config.ts'], readNow, isFileNow, inApp);
  const outside = closure.filter((file) => !inRunInputs(file) && !inApp(file));
  const files = { ...hashFiles(RUN_JUDGES) };
  for (const file of closure.filter(inRunInputs)) files[file] = fileHash(join(ROOT, file));
  return { files, hash: combinedHash(files), outside };
}

// Shared state for the gate now: also files in tests/ that are not spec files (helpers several specs may import; part
// 4b sees only spec files).
export function sharedStateNow(appCommit) {
  const files = hashFiles([...SHARED_CODE_DIRS, ...RUN_JUDGES]);
  for (const file of listFiles(['tests']).filter((f) => !/\.spec\.ts$/.test(f))) files[file] = fileHash(join(ROOT, file));
  return { appCommit, files };
}
