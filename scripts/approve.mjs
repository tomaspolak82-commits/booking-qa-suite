// Records Tomáš's approval: stores a SHA-256 fingerprint of each approved file in
// docs/approvals.json. Run by Tomáš himself, never by an agent.
//
// Usage: npm run approve -- <file or directory> [...]
// A directory approves every .md file in it. Files under docs/user-stories are
// approved only when `scripts/check-stories.mjs` passes.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const APPROVALS = 'docs/approvals.json';
const targets = process.argv.slice(2);
if (targets.length === 0) {
  console.error('Usage: npm run approve -- <file or directory> [...]');
  process.exit(1);
}

const files = [];
for (const target of targets) {
  if (!existsSync(target)) {
    console.error(`Not found: ${target}`);
    process.exit(1);
  }
  if (statSync(target).isDirectory()) {
    for (const name of readdirSync(target).filter((entry) => entry.endsWith('.md')).sort()) files.push(join(target, name));
  } else {
    files.push(target);
  }
}
const normalized = files.map((file) => relative(process.cwd(), file).replaceAll('\\', '/'));

if (normalized.some((file) => file.startsWith('docs/user-stories/'))) {
  const check = spawnSync(process.execPath, ['scripts/check-stories.mjs'], { stdio: 'inherit' });
  if (check.status !== 0) {
    console.error('Not approved: check-stories failed.');
    process.exit(1);
  }
}

const approvals = existsSync(APPROVALS) ? JSON.parse(readFileSync(APPROVALS, 'utf8')) : {};
const approvedAt = new Date().toISOString();
for (const file of normalized) {
  // Line endings are normalised so that Git's LF/CRLF conversion does not invalidate an approval.
  const content = readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
  const sha256 = createHash('sha256').update(content).digest('hex');
  approvals[file] = { sha256, approvedAt };
  console.log(`approved ${file} ${sha256.slice(0, 12)}`);
}
writeFileSync(APPROVALS, `${JSON.stringify(approvals, null, 2)}\n`);
console.log(`${normalized.length} file(s) recorded in ${APPROVALS}`);
