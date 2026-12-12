// Coverage overview of booking-qa-suite: how far every acceptance criterion (AK) of every user story / technical
// criterion is, from "no batch" to "batch closed". Reads only files; runs check:done per batch that has tests.
// Usage: npm run coverage -- [--out docs/coverage.md] [--json <dir>] [--no-done]
//   --out <file>   writes the overview as Markdown (otherwise only printed)
//   --json <dir>   writes items.json and batches.json for the coverage page (docs/tools/coverage-page.html)
//   --no-done      skips check:done (column "Uzavřeno" is then 0)
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './lib/config.mjs';
import { checkApprovals, isAutomated, parseBatch, storyCriteria, tcReviewPath } from './lib/test-cases.mjs';

const USAGE = 'Usage: npm run coverage -- [--out <file.md>] [--json <dir>] [--no-done]';
const args = process.argv.slice(2);
const option = (name) => {
  const index = args.indexOf(name);
  if (index === -1) return null;
  const value = args[index + 1];
  if (!value || value.startsWith('--')) {
    console.error(`${name} needs a value. ${USAGE}`);
    process.exit(2);
  }
  return value;
};
const known = new Set(['--out', '--json', '--no-done']);
for (const [i, arg] of args.entries()) {
  if (arg.startsWith('--') && !known.has(arg)) {
    console.error(`Unknown option ${arg}. ${USAGE}`);
    process.exit(2);
  }
  if (!arg.startsWith('--') && !['--out', '--json'].includes(args[i - 1])) {
    console.error(`Unexpected argument ${arg}. ${USAGE}`);
    process.exit(2);
  }
}
const outFile = option('--out');
const jsonDir = option('--json');
const runDone = !args.includes('--no-done');

const STAGES = ['bez dávky', 'koncept', 'schváleno', 'testy', 'uzavřeno'];
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const exists = (p) => existsSync(join(ROOT, p));

// Stories and their criteria.
const storyDir = 'docs/user-stories';
const stories = readdirSync(join(ROOT, storyDir))
  .map((f) => /^((US|TK)-\d{2})-.+\.md$/.exec(f))
  .filter(Boolean)
  .map((m) => ({ id: m[1], file: `${storyDir}/${m[0]}`, criteria: [...storyCriteria(m[1], read(`${storyDir}/${m[0]}`))] }))
  .sort((a, b) => a.id.localeCompare(b.id));
for (const s of stories) if (s.criteria.length === 0) console.error(`WARNING: ${s.id} has no AK lines (- **AKn:**), check the story format`);

// Test tags: from the newest run record of the whole suite (tags built in loops exist only there), plus the tags
// written literally in tests/ (tests added after that run).
const tagged = new Set();
const runsDir = join(ROOT, 'reports', 'runs');
const fullRuns = (existsSync(runsDir) ? readdirSync(runsDir) : [])
  .sort()
  .reverse()
  .map((d) => join(runsDir, d, 'record.json'))
  .filter((p) => existsSync(p));
let lastFull = null;
for (const p of fullRuns) {
  const r = JSON.parse(readFileSync(p, 'utf8'));
  if (r.args?.tag === null && !(r.args?.gate?.only?.length > 0) && Array.isArray(r.tests)) { lastFull = r; break; }
}
if (!lastFull) console.error('WARNING: no run record of the whole suite found; tags built in loops are not seen');
for (const t of lastFull?.tests ?? []) for (const tag of t.tags ?? []) if (/^@?TC-\d{2}-\d{2}$/.test(tag)) tagged.add(tag.replace(/^@/, ''));
const walk = (dir) => {
  for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) walk(rel);
    else if (entry.name.endsWith('.spec.ts')) for (const m of read(rel).matchAll(/@TC-\d{2}-\d{2}(?=['"`])/g)) tagged.add(m[0].slice(1));
  }
};
walk('tests');
const testCount = lastFull?.tests?.length ?? null;
const lastFullPassed = lastFull ? lastFull.tests.filter((t) => t.status === 'passed').length : null;

// Batches. Approved = the batch file approved by Tomáš (approvals.json) or by Claude (docs/reviews/<batch>-tc.md),
// the same rule as check:tc (lib/test-cases.mjs checkApprovals).
const approvals = exists('docs/approvals.json') ? JSON.parse(read('docs/approvals.json')) : {};
const batchDir = 'docs/test-cases';
const batches = readdirSync(join(ROOT, batchDir))
  .filter((f) => /^(US|TK)-\d{2}-.+\.md$/.test(f))
  .map((f) => {
    const path = `${batchDir}/${f}`;
    const text = read(path);
    const parsed = parseBatch(text);
    const review = tcReviewPath(path);
    const tcReview = { path, text: exists(review) ? read(review) : null, exists };
    const approved = checkApprovals(approvals, [{ path, text }], tcReview).length === 0;
    const automated = parsed.testCases.filter(isAutomated);
    const withTests = automated.filter((tc) => tagged.has(tc.id));
    return { path, name: f.replace(/\.md$/, ''), parsed, approved, automated, withTests, done: null };
  });

// check:done only where it can pass: approved and every automated test case has a test.
for (const b of batches) {
  if (!runDone || !b.approved || b.withTests.length < b.automated.length) continue;
  const r = spawnSync(process.execPath, [join(ROOT, 'scripts', 'check-batch-done.mjs'), b.path], { cwd: ROOT, encoding: 'utf8' });
  if (r.error || !/RESULT: /.test(r.stdout)) {
    console.error(`WARNING: check:done for ${b.path} gave no result (${r.error?.message ?? r.stderr.trim().slice(0, 200)}); counted as not closed`);
    b.done = false;
  } else b.done = /RESULT: DONE/.test(r.stdout);
}

// Stage of each criterion = best stage over the batches that have it in scope.
const stageOf = new Map();
const deferred = new Set();
for (const b of batches) {
  for (const ak of b.parsed.deferred) deferred.add(ak);
  for (const ak of b.parsed.scope ?? []) {
    const cases = b.parsed.testCases.filter((tc) => tc.ak.includes(ak));
    const autoCases = cases.filter(isAutomated);
    let stage = 1;
    if (b.approved) stage = 2;
    if (b.approved && autoCases.every((tc) => tagged.has(tc.id))) stage = 3;
    if (stage === 3 && b.done) stage = 4;
    stageOf.set(ak, Math.max(stageOf.get(ak) ?? 0, stage));
  }
}

// Summary per story.
const rows = stories.map((s) => {
  const counts = [0, 0, 0, 0, 0];
  let def = 0;
  for (const ak of s.criteria) {
    const st = stageOf.get(ak);
    if (st === undefined && deferred.has(ak)) def++;
    else counts[st ?? 0]++;
  }
  const tcs = batches.filter((b) => b.parsed.stories.includes(s.id)).reduce((n, b) => n + b.parsed.testCases.filter((tc) => tc.id.startsWith(`TC-${s.id.slice(3)}-`) || tc.ak.some((a) => a.startsWith(`${s.id}/`))).length, 0);
  return { id: s.id, total: s.criteria.length, counts, def, tcs };
});
const total = rows.reduce((n, r) => n + r.total, 0);
const sum = (i) => rows.reduce((n, r) => n + r.counts[i], 0);
const defTotal = rows.reduce((n, r) => n + r.def, 0);
const pct = (n) => (total ? Math.round((100 * n) / total) : 0);
const tcTotal = batches.reduce((n, b) => n + b.parsed.testCases.length, 0);
const autoTotal = batches.reduce((n, b) => n + b.automated.length, 0);
const autoWithTests = batches.reduce((n, b) => n + b.withTests.length, 0);

const now = new Date().toLocaleString('cs-CZ', { timeZone: 'Europe/Prague' });
const lines = [];
lines.push(`# Přehled pokrytí (${now})`, '');
lines.push(`Kritéria (AK) celkem: ${total}. Uzavřeno: ${sum(4)} (${pct(sum(4))} %). Testy napsané, dávka neuzavřená: ${sum(3)} (${pct(sum(3))} %). Test casy schválené, bez testů: ${sum(2)}. Test casy v konceptu: ${sum(1)}. Bez dávky: ${sum(0)} (${pct(sum(0))} %). Odloženo: ${defTotal}.`);
lines.push(`Test casy: ${tcTotal} (automatizovaných ${autoTotal}, z nich s testem ${autoWithTests}). ${lastFull ? `Poslední běh celé sady (${lastFull.runId}): ${testCount} testů, prošlo ${lastFullPassed}.` : 'Záznam běhu celé sady chybí.'}`);
if (!runDone) lines.push('Uzavření dávek se nekontrolovalo (--no-done), sloupec Uzavřeno je proto 0.');
lines.push('', '| Položka | AK | Uzavřeno | Testy | Schváleno | Koncept | Bez dávky | Odloženo | Test casy |', '|---|---|---|---|---|---|---|---|---|');
for (const r of rows) lines.push(`| ${r.id} | ${r.total} | ${r.counts[4]} | ${r.counts[3]} | ${r.counts[2]} | ${r.counts[1]} | ${r.counts[0]} | ${r.def} | ${r.tcs} |`);
lines.push('', '| Dávka | Test casy | Schválená | Automatizované s testem | Uzavřená (check:done) |', '|---|---|---|---|---|');
for (const b of batches) lines.push(`| ${b.name} | ${b.parsed.testCases.length} | ${b.approved ? 'ano' : 'ne'} | ${b.withTests.length}/${b.automated.length} | ${b.done === null ? '–' : b.done ? 'ano' : 'ne'} |`);
lines.push('', `Stupně: ${STAGES.join(' → ')}. Kritérium se počítá podle nejlepší dávky, ve které je v Rozsahu.`);

const md = `${lines.join('\n')}\n`;
if (outFile) writeFileSync(outFile, md);
if (jsonDir) {
  writeFileSync(join(jsonDir, 'items.json'), JSON.stringify(rows.map((r) => ({
    polozka: r.id, ak: r.total, uzavreno: r.counts[4], testy: r.counts[3], schvaleno: r.counts[2], koncept: r.counts[1], bez_davky: r.counts[0], odlozeno: r.def, test_casy: r.tcs,
  })), null, 1));
  writeFileSync(join(jsonDir, 'batches.json'), JSON.stringify(batches.map((b) => ({
    davka: b.name, test_casy: b.parsed.testCases.length, schvalena: b.approved ? 'ano' : 'ne', s_testem: b.withTests.length, automatizovane: b.automated.length, uzavrena: b.done === null ? '–' : b.done ? 'ano' : 'ne',
  })), null, 1));
}
console.log(md);
