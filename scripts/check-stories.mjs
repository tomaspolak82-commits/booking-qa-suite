// Done-check for phase 0 (user stories).
//
// Usage:
//   node scripts/check-stories.mjs                 inventory + all story files
//   node scripts/check-stories.mjs --inventory-only
//   options: --spec <path> (default app_src/docs/spec.md), --dir <path> (default docs/user-stories),
//            --group <A|B|C> (story files of one inventory group only; never use it for the final check)
//
// Prints one line per problem and exits with 1 when anything is missing or wrong.
// Formats are described in docs/user-stories/README.md.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readSpecIds, SPEC_ID_PATTERN } from './lib/spec-ids.mjs';

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(name);
  return index === -1 ? fallback : args[index + 1];
};
const specPath = option('--spec', 'app_src/docs/spec.md');
const dir = option('--dir', 'docs/user-stories');
const inventoryOnly = args.includes('--inventory-only');
const onlyGroup = option('--group', null); // check story files of one inventory group only

const problems = [];
const fail = (message) => problems.push(message);

const ITEM_ID = /^(US|TK)-\d{2}$/;
const ITEM_TYPES = { US: ['klient', 'majitelka'], TK: ['technické'] };
const LAYERS = ['E2E', 'API', 'databáze', 'kód', 'ruční'];
const OUT_OF_SCOPE = 'MIMO';

// ---------- spec ----------
// A clone without the application is not a failed check: exit 3 = blocked, as in run-tests.mjs.
if (!existsSync(specPath)) {
  console.log(`BLOKOVÁNO: chybí ${specPath} (klon aplikace app_src/)`);
  process.exit(3);
}
const { ids: specIds, duplicates } = readSpecIds(specPath);
for (const id of duplicates) fail(`spec: identifier ${id} is defined more than once`);

// ---------- inventory ----------
const inventoryPath = join(dir, 'inventory.md');
if (!existsSync(inventoryPath)) {
  fail(`inventory: missing file ${inventoryPath}`);
  finish();
}
const inventoryText = readFileSync(inventoryPath, 'utf8');

function tableRows(text, heading) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === heading);
  if (start === -1) return null;
  const rows = [];
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith('## ')) break;
    if (!line.trim().startsWith('|')) continue;
    const cells = line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim());
    if (cells.every((cell) => /^-+$/.test(cell))) continue; // separator row
    rows.push(cells);
  }
  return rows.slice(1); // drop the header row
}

const itemRows = tableRows(inventoryText, '## Položky');
const assignmentRows = tableRows(inventoryText, '## Přiřazení');
if (!itemRows) fail('inventory: missing section "## Položky"');
if (!assignmentRows) fail('inventory: missing section "## Přiřazení"');
if (!itemRows || !assignmentRows) finish();

const items = new Map(); // id -> { kind, type, title }
for (const [id, type, title, group] of itemRows) {
  if (!ITEM_ID.test(id ?? '')) { fail(`inventory: item "${id}" does not match US-nn or TK-nn`); continue; }
  if (items.has(id)) fail(`inventory: item ${id} is listed twice`);
  const kind = id.slice(0, 2);
  if (!ITEM_TYPES[kind].includes(type)) fail(`inventory: item ${id} has type "${type}", expected ${ITEM_TYPES[kind].join(' or ')}`);
  if (!title) fail(`inventory: item ${id} has no title`);
  items.set(id, { kind, type, title, group });
}
if (onlyGroup && ![...items.values()].some((item) => item.group === onlyGroup)) fail(`--group ${onlyGroup}: no item in this group`);

const assignedTo = new Map(); // spec id -> item id or MIMO
const idsByItem = new Map([...items.keys()].map((id) => [id, new Set()]));
for (const [specId, target, note] of assignmentRows) {
  if (!specIds.has(specId)) { fail(`inventory: ${specId} is not an identifier of the specification`); continue; }
  if (assignedTo.has(specId)) { fail(`inventory: ${specId} is assigned more than once (${assignedTo.get(specId)}, ${target})`); continue; }
  assignedTo.set(specId, target);
  if (target === OUT_OF_SCOPE) {
    if (!note) fail(`inventory: ${specId} is ${OUT_OF_SCOPE} without a reason`);
  } else if (idsByItem.has(target)) {
    idsByItem.get(target).add(specId);
  } else {
    fail(`inventory: ${specId} is assigned to unknown item "${target}"`);
  }
}
for (const specId of specIds.keys()) {
  if (!assignedTo.has(specId)) fail(`inventory: ${specId} is not assigned`);
}
for (const [itemId, assigned] of idsByItem) {
  if (assigned.size === 0) fail(`inventory: item ${itemId} has no specification identifier`);
}

const outOfScope = [...assignedTo.values()].filter((target) => target === OUT_OF_SCOPE).length;
console.log(`spec identifiers: ${specIds.size}, assigned: ${assignedTo.size}, out of scope: ${outOfScope}, items: ${items.size}`);

if (inventoryOnly) finish();

// ---------- story files ----------
const files = readdirSync(dir).filter((name) => /^(US|TK)-\d{2}.*\.md$/.test(name));
const filesByItem = new Map();
for (const name of files) {
  const id = name.slice(0, 5);
  if (!items.has(id)) { fail(`${name}: item ${id} is not in the inventory`); continue; }
  if (filesByItem.has(id)) fail(`${name}: item ${id} has more than one file`);
  filesByItem.set(id, name);
}

const SECTIONS = {
  US: ['## Kontext', '## Akceptační kritéria', '## Mimo rozsah', '## Otázky pro zadavatele'],
  TK: ['## Kontext', '## Navázáno na', '## Akceptační kritéria', '## Mimo rozsah', '## Otázky pro zadavatele'],
};
const AK_LINE = /^- \*\*AK(\d+):\*\*\s*(.+)$/;

function sectionBody(lines, heading) {
  const start = lines.findIndex((line) => line.trim() === heading);
  if (start === -1) return null;
  const body = [];
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith('## ')) break;
    body.push(line);
  }
  return body;
}

let acceptanceCriteria = 0;
let questions = 0;
for (const [itemId, item] of items) {
  if (onlyGroup && item.group !== onlyGroup) continue;
  const name = filesByItem.get(itemId);
  if (!name) { fail(`${itemId}: missing file ${dir}/${itemId}-<name>.md`); continue; }
  const lines = readFileSync(join(dir, name), 'utf8').split(/\r?\n/);

  if (!lines.some((line) => line.startsWith(`# ${itemId}: `))) fail(`${name}: missing heading "# ${itemId}: <title>"`);
  if (item.kind === 'US') {
    const story = lines.find((line) => line.startsWith('Jako '));
    if (!story || !/\bchci\b/.test(story) || !/\babych\b/.test(story)) fail(`${name}: missing line "Jako … chci … abych …"`);
  }
  for (const heading of SECTIONS[item.kind]) {
    const body = sectionBody(lines, heading);
    if (body === null) fail(`${name}: missing section "${heading}"`);
    else if (!body.some((line) => line.trim())) fail(`${name}: section "${heading}" is empty (write "Žádné." when there is nothing)`);
  }

  if (item.kind === 'TK') {
    const linked = (sectionBody(lines, '## Navázáno na') ?? []).join(' ').match(/US-\d{2}/g) ?? [];
    if (linked.length === 0) fail(`${name}: "## Navázáno na" names no user story`);
    for (const storyId of linked) if (!items.has(storyId)) fail(`${name}: linked story ${storyId} is not in the inventory`);
  }

  const cited = new Set();
  const akNumbers = new Set();
  for (const line of sectionBody(lines, '## Akceptační kritéria') ?? []) {
    if (!line.startsWith('- ')) continue;
    const match = AK_LINE.exec(line);
    if (!match) { fail(`${name}: criterion line does not match "- **AKn:** …": ${line.slice(0, 60)}`); continue; }
    const [, number, text] = match;
    acceptanceCriteria += 1;
    if (akNumbers.has(number)) fail(`${name}: AK${number} is used twice`);
    akNumbers.add(number);
    if (!/(^|\s)Když\s/i.test(text) || !/\spak\s/.test(text)) fail(`${name}: AK${number} is not in the form "Když … pak …"`);
    const source = /\(zdroj:\s*([^)]+)\)/.exec(text);
    const sourceIds = source ? source[1].match(SPEC_ID_PATTERN) ?? [] : [];
    if (sourceIds.length === 0) fail(`${name}: AK${number} has no "(zdroj: …)" with a specification identifier`);
    for (const id of sourceIds) {
      if (!specIds.has(id)) fail(`${name}: AK${number} cites ${id}, which is not in the specification`);
      cited.add(id);
    }
    if (item.kind === 'TK') {
      const layer = /\(vrstva:\s*([^)]+)\)/.exec(text);
      const layers = layer ? layer[1].split(/[,+]/).map((value) => value.trim()) : [];
      if (layers.length === 0) fail(`${name}: AK${number} has no "(vrstva: …)"`);
      for (const value of layers) if (!LAYERS.includes(value)) fail(`${name}: AK${number} has unknown layer "${value}" (allowed: ${LAYERS.join(', ')})`);
    }
  }
  if (akNumbers.size === 0) fail(`${name}: no acceptance criteria`);
  for (const id of idsByItem.get(itemId)) {
    if (!cited.has(id)) fail(`${name}: ${id} is assigned to ${itemId} but no criterion cites it`);
  }
  questions += (sectionBody(lines, '## Otázky pro zadavatele') ?? []).filter((line) => /^- \*\*Q\d+:\*\*/.test(line)).length;
}
console.log(`story files: ${filesByItem.size}, acceptance criteria: ${acceptanceCriteria}, questions: ${questions}`);
finish();

function finish() {
  for (const problem of problems) console.log(`FAIL ${problem}`);
  console.log(problems.length === 0 ? 'RESULT: PASS' : `RESULT: FAIL (${problems.length} problems)`);
  process.exit(problems.length === 0 ? 0 : 1);
}
