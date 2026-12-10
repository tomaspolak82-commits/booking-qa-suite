// Fingerprints of files: SHA-256 of content with unified line endings (Git's LF/CRLF conversion must not change it).
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT } from './config.mjs';

export const sha256 = (data) => createHash('sha256').update(data).digest('hex');

export function fileHash(absolutePath) {
  const buffer = readFileSync(absolutePath);
  // Text files: normalise CRLF; binary files (with a NUL byte) are hashed as they are.
  if (buffer.includes(0)) return sha256(buffer);
  return sha256(buffer.toString('utf8').replaceAll('\r\n', '\n'));
}

// Every file under the given repo-relative paths (files or folders), including files Git ignores,
// as sorted repo-relative paths with forward slashes. `excluded` holds repo-relative prefixes.
export function listFiles(paths, excluded = []) {
  const out = [];
  const isExcluded = (rel) => excluded.some((prefix) => rel === prefix || rel.startsWith(`${prefix}/`));
  const walk = (absolute) => {
    const rel = relative(ROOT, absolute).replaceAll('\\', '/');
    if (isExcluded(rel)) return;
    const stat = statSync(absolute);
    if (stat.isDirectory()) {
      for (const entry of readdirSync(absolute)) walk(join(absolute, entry));
    } else if (stat.isFile()) {
      out.push(rel);
    }
  };
  for (const path of paths) {
    const absolute = join(ROOT, path);
    if (existsSync(absolute)) walk(absolute);
  }
  return out.sort();
}

// { "relative/path": sha256 } for the given paths.
export function hashFiles(paths, excluded = []) {
  return Object.fromEntries(listFiles(paths, excluded).map((rel) => [rel, fileHash(join(ROOT, rel))]));
}

// One hash over a { path: hash } map, independent of key order.
export const combinedHash = (hashes) => sha256(Object.keys(hashes).sort().map((key) => `${key}\0${hashes[key]}`).join('\n'));
