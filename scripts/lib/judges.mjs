// Manifest of judge files (plan, section 3, part 1): fingerprints Tomáš approved with `npm run approve -- --judges`.
// The gate compares the current files with it, not with Git HEAD: a change an agent committed is still a change.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { JUDGES, JUDGES_EXCLUDED, JUDGES_MANIFEST, ROOT } from './config.mjs';
import { hashFiles } from './fingerprint.mjs';

export const currentJudges = () => hashFiles(JUDGES, JUDGES_EXCLUDED);

export function readManifest() {
  const path = join(ROOT, JUDGES_MANIFEST);
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
}

export function writeManifest(files, approvedAt) {
  writeFileSync(join(ROOT, JUDGES_MANIFEST), `${JSON.stringify({ approvedAt, files }, null, 2)}\n`);
}

// { changed: [], added: [], removed: [] } between the manifest and the current files.
export function compareJudges(manifestFiles, current) {
  const changed = Object.keys(current).filter((file) => file in manifestFiles && manifestFiles[file] !== current[file]);
  const added = Object.keys(current).filter((file) => !(file in manifestFiles));
  const removed = Object.keys(manifestFiles).filter((file) => !(file in current));
  return { changed, added, removed };
}
