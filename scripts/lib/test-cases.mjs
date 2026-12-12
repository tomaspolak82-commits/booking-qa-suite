// Parsing and checking of a batch file in docs/test-cases/ (format: docs/test-cases/README.md).
// Pure functions: the CLI (scripts/check-test-cases.mjs) reads the files and passes their text in. Exception:
// allTestCaseIds reads docs/test-cases/ of this repository.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './config.mjs';
import { listFiles } from './fingerprint.mjs';

export const LAYERS = ['E2E', 'API', 'databáze', 'kód', 'ruční'];
export const AUTOMATED_LAYERS = ['E2E', 'API', 'databáze'];
export const TC_TYPES = ['pozitivní', 'negativní', 'hraniční'];
const AK_REF = /\b(US|TK)-\d{2}\/AK\d+\b/g;
const TC_HEADING = /^## (TC-\d{2}-\d{2}):\s*(.*)$/;
const FIELDS = ['AK', 'Typ', 'Vrstva', 'Předpoklady', 'Kroky', 'Očekávaný výsledek', 'Důkaz'];

// Fingerprint used by approvals.json (scripts/approve.mjs): SHA-256 of the text with unified line endings.
export const approvalHash = (text) => createHash('sha256').update(text.replaceAll('\r\n', '\n')).digest('hex');

// [heading, lines] pairs in file order; a repeated heading (duplicate test case id) stays a separate entry.
function sections(lines) {
  const out = [];
  for (const line of lines) {
    if (line.startsWith('## ')) out.push([line.slice(3).trim(), []]);
    else if (out.length > 0) out.at(-1)[1].push(line);
  }
  return out;
}

// Field values of one test case: "- **Name:** value" plus continuation lines (steps) until the next field.
function fields(body) {
  const out = new Map();
  let current = null;
  for (const line of body) {
    const match = /^- \*\*([^*]+):\*\*\s*(.*)$/.exec(line);
    if (match) {
      current = match[1].trim();
      out.set(current, [match[2]]);
    } else if (current !== null && line.trim()) out.get(current).push(line);
  }
  return out;
}

// Acceptance criteria of one story file: Set of "US-05/AK3".
export function storyCriteria(storyId, text) {
  const ids = new Set();
  for (const line of text.split(/\r?\n/)) {
    const match = /^- \*\*AK(\d+):\*\*/.exec(line);
    if (match) ids.add(`${storyId}/AK${match[1]}`);
  }
  return ids;
}

export function parseBatch(text) {
  const lines = text.split(/\r?\n/);
  const list = sections(lines);
  const all = new Map(list.filter(([heading]) => !heading.startsWith('TC-')));
  const storyLine = lines.find((line) => line.startsWith('Story:'));
  const stories = storyLine ? (storyLine.match(/\b(US|TK)-\d{2}\b/g) ?? []) : [];
  const listIds = (heading) => (all.get(heading) ?? []).filter((line) => line.startsWith('- ')).map((line) => line.match(AK_REF)?.[0] ?? line);
  const questionLines = all.get('Otázky pro zadavatele');
  const questions = [];
  for (const line of questionLines ?? []) {
    const q = /^- \*\*(Q\d+):\*\*/.exec(line);
    if (q) questions.push({ id: q[1], answered: false });
    else if (/^\s+- \*\*Odpověď[^*]*:\*\*\s*\S/u.test(line) && questions.length > 0) questions.at(-1).answered = true;
  }
  const testCases = [];
  for (const [heading, body] of list) {
    const match = TC_HEADING.exec(`## ${heading}`);
    if (!match) continue;
    const f = fields(body);
    const value = (name) => (f.get(name) ?? []).join('\n').trim();
    testCases.push({
      id: match[1],
      title: match[2].trim(),
      ak: value('AK').match(AK_REF) ?? [],
      type: value('Typ'),
      layers: value('Vrstva') ? value('Vrstva').split(',').map((v) => v.trim()).filter(Boolean) : [],
      steps: (f.get('Kroky') ?? []).filter((line) => /^\s*\d+\.\s+\S/.test(line)).length,
      missing: FIELDS.filter((name) => (name === 'Kroky' ? false : !value(name))),
    });
  }
  return {
    title: lines.find((line) => line.startsWith('# '))?.slice(2).trim() ?? null,
    stories,
    scope: all.has('Rozsah') ? listIds('Rozsah') : null,
    deferred: listIds('Odloženo'),
    hasQuestionsSection: questionLines !== undefined,
    questionsEmpty: (questionLines ?? []).some((line) => line.trim() === 'Žádné.'),
    questions,
    testCases,
  };
}

export const isAutomated = (tc) => tc.layers.some((layer) => AUTOMATED_LAYERS.includes(layer));

// Test case ids defined by the given batch texts, as a Set.
export const testCaseIds = (texts) => new Set(texts.flatMap((text) => parseBatch(text).testCases.map((tc) => tc.id)));

// Test case ids of every batch file in docs/test-cases/ (README.md and other files without test cases add none).
export const allTestCaseIds = () => testCaseIds(
  listFiles(['docs/test-cases']).filter((f) => f.endsWith('.md')).map((f) => readFileSync(join(ROOT, f), 'utf8')),
);

// batch: parseBatch result; criteria: Map storyId -> Set of AK ids (from the story files).
// Returns a list of problems (strings); empty = the batch file is complete.
export function checkBatch(batch, criteria) {
  const problems = [];
  if (!batch.title?.startsWith('Test casy:')) problems.push('missing heading "# Test casy: <název dávky>"');
  if (batch.stories.length === 0) problems.push('missing line "Story: US-nn, …"');
  for (const story of batch.stories) if (!criteria.has(story)) problems.push(`story ${story} has no file in docs/user-stories`);
  const known = new Set(batch.stories.flatMap((story) => [...(criteria.get(story) ?? [])]));

  if (batch.scope === null) problems.push('missing section "## Rozsah"');
  const scope = new Set(batch.scope ?? []);
  if (batch.scope && scope.size === 0) problems.push('section "## Rozsah" lists no criterion');
  if (batch.scope && scope.size !== batch.scope.length) problems.push('section "## Rozsah" lists a criterion twice');
  for (const id of scope) if (!known.has(id)) problems.push(`Rozsah: ${id} is not a criterion of the stories in "Story:"`);
  for (const id of batch.deferred) {
    if (!known.has(id)) problems.push(`Odloženo: ${id} is not a criterion of the stories in "Story:"`);
    if (scope.has(id)) problems.push(`${id} is both in Rozsah and Odloženo`);
  }

  if (!batch.hasQuestionsSection) problems.push('missing section "## Otázky pro zadavatele"');
  else if (!batch.questionsEmpty && batch.questions.length === 0) problems.push('section "## Otázky pro zadavatele" is empty (write "Žádné.")');
  for (const q of batch.questions) if (!q.answered) problems.push(`${q.id} has no answer ("  - **Odpověď (Tomáš, datum):** …")`);

  if (batch.testCases.length === 0) problems.push('no test case ("## TC-nn-nn: …")');
  const seen = new Set();
  const covered = new Set();
  for (const tc of batch.testCases) {
    if (seen.has(tc.id)) problems.push(`${tc.id} is used twice`);
    seen.add(tc.id);
    for (const name of tc.missing) problems.push(`${tc.id}: missing or empty "${name}"`);
    if (tc.steps === 0) problems.push(`${tc.id}: "Kroky" has no numbered step`);
    if (tc.type && !TC_TYPES.includes(tc.type)) problems.push(`${tc.id}: unknown Typ "${tc.type}" (allowed: ${TC_TYPES.join(', ')})`);
    for (const layer of tc.layers) if (!LAYERS.includes(layer)) problems.push(`${tc.id}: unknown Vrstva "${layer}" (allowed: ${LAYERS.join(', ')})`);
    if (tc.ak.length === 0 && !tc.missing.includes('AK')) problems.push(`${tc.id}: "AK" names no criterion (US-nn/AKn)`);
    for (const id of tc.ak) {
      if (!scope.has(id)) problems.push(`${tc.id}: ${id} is not in Rozsah`);
      covered.add(id);
    }
  }
  for (const id of scope) if (!covered.has(id)) problems.push(`Rozsah: ${id} has no test case`);
  return problems;
}

// approvals: content of docs/approvals.json; files: [{ path, text }]. Problems for files not approved in this exact version.
export function checkApprovals(approvals, files) {
  const problems = [];
  for (const { path, text } of files) {
    const approval = approvals[path];
    if (!approval) problems.push(`${path} is not approved (Tomáš: npm run approve -- ${path})`);
    else if (approval.sha256 !== approvalHash(text)) problems.push(`${path} changed after approval (approved ${approval.approvedAt})`);
  }
  return problems;
}
