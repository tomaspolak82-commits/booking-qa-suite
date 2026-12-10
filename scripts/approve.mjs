// Records Tomáš's approval: stores a SHA-256 fingerprint of each approved file in
// docs/approvals.json. Run by Tomáš himself, never by an agent.
//
// Usage: npm run approve -- <file or directory> [...]
//        npm run approve -- --judges      (manifest of judge files for the gate, docs/judges-manifest.json)
// A directory approves every .md file in it. Files under docs/user-stories are
// approved only when `scripts/check-stories.mjs` passes.
// Refuses to run without an interactive terminal and asks Tomáš to type the confirmation word.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { compareJudges, currentJudges, readManifest, writeManifest } from './lib/judges.mjs';

const APPROVALS = 'docs/approvals.json';
const CONFIRMATION = 'schvaluji';
const targets = process.argv.slice(2);
if (targets.length === 0) {
  console.error('Usage: npm run approve -- <file or directory> [...] | --judges');
  process.exit(1);
}

// An agent's shell has no terminal; Tomáš's PowerShell in VS Code has one.
if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error('Refused: approve runs only in an interactive terminal (Tomáš), not from a script or an agent.');
  process.exit(2);
}

async function confirm(summary) {
  console.log(summary);
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = (await rl.question(`Type "${CONFIRMATION}" to approve, anything else cancels: `)).trim();
  rl.close();
  if (answer !== CONFIRMATION) {
    console.log('Cancelled, nothing recorded.');
    process.exit(1);
  }
}

if (targets[0] === '--judges') {
  if (targets.length !== 1) {
    console.error('Usage: npm run approve -- --judges');
    process.exit(1);
  }
  const current = currentJudges();
  const previous = readManifest();
  const diff = previous ? compareJudges(previous.files, current) : { changed: [], added: Object.keys(current), removed: [] };
  const lines = [
    `Judge files: ${Object.keys(current).length}. Compared with the last approved manifest (${previous?.approvedAt ?? 'none'}):`,
    ...diff.changed.map((file) => `  changed  ${file}`),
    ...diff.added.map((file) => `  new      ${file}`),
    ...diff.removed.map((file) => `  removed  ${file}`),
  ];
  if (diff.changed.length + diff.added.length + diff.removed.length === 0) lines.push('  no change');
  lines.push('Look at the changes first: git diff / git status. Approve only changes you understand.');
  await confirm(lines.join('\n'));
  writeManifest(current, new Date().toISOString());
  console.log(`judge manifest recorded (${Object.keys(current).length} files)`);
  process.exit(0);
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

await confirm(`Files to approve (${normalized.length}):\n${normalized.map((file) => `  ${file}`).join('\n')}`);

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

// approvals.json is a judge file; this command is its only legitimate writer, so the manifest follows it.
const manifest = readManifest();
if (manifest) {
  manifest.files[APPROVALS] = currentJudges()[APPROVALS];
  writeManifest(manifest.files, manifest.approvedAt);
  console.log('judge manifest updated for docs/approvals.json');
}
