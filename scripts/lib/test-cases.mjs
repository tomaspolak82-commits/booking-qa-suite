// Parsing and checking of a batch file in docs/test-cases/ (format: docs/test-cases/README.md).
// Pure functions: the CLI (scripts/check-test-cases.mjs) reads the files and passes their text in. Exceptions:
// allTestCaseIds and tcReviewApprovalsNow read this repository.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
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

// Valid approvals by Claude now: { "docs/reviews/<batch>-tc.md": hash of the approved batch file }. For the gate's list
// of approvals since the last passed gate. Reads this repository.
export function tcReviewApprovalsNow() {
  const out = {};
  const exists = (rel) => existsSync(join(ROOT, rel));
  for (const review of listFiles(['docs/reviews']).filter((f) => /^docs\/reviews\/[^/]+-tc\.md$/.test(f))) {
    const batchPath = `docs/test-cases/${review.slice('docs/reviews/'.length, -'-tc.md'.length)}.md`;
    if (!exists(batchPath)) continue;
    const reviewText = readFileSync(join(ROOT, review), 'utf8');
    if (tcReviewProblems(batchPath, readFileSync(join(ROOT, batchPath), 'utf8'), reviewText, exists).length === 0) {
      out[review] = parseTcReview(reviewText).hash;
    }
  }
  return out;
}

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

// Approval of a batch file by Claude (docs/decisions.md, 2026-12-12: Cílová čára, schvalování test casů Claudem):
// docs/reviews/<batch>-tc.md holds the assessment, a line "Druhý názor: <path in docs/reviews/>" and a line
// "Schváleno: <approvalHash of the batch file>". The gate lists such approvals made since the last passed gate.
export const tcReviewPath = (batchPath) => `docs/reviews/${batchPath.split('/').at(-1).replace(/\.md$/, '')}-tc.md`;
const APPROVED_LINE = /^Schváleno:\s*([0-9a-f]{64})\s*$/m;
const SECOND_OPINION_LINE = /^Druhý názor:\s*`?(docs\/reviews\/[^\s`]+)`?\s*$/m;

// { hash, secondOpinion } from the text of a -tc.md review; null where a line is missing.
export function parseTcReview(text) {
  return { hash: APPROVED_LINE.exec(text)?.[1] ?? null, secondOpinion: SECOND_OPINION_LINE.exec(text)?.[1] ?? null };
}

// Problems of Claude's approval of one batch file: review missing, a line missing, second opinion not found, or the
// batch file changed since. review: text or null; exists(repo-relative path) -> boolean.
export function tcReviewProblems(batchPath, batchText, review, exists) {
  const reviewPath = tcReviewPath(batchPath);
  if (review === null) return [`${reviewPath} is missing`];
  const { hash, secondOpinion } = parseTcReview(review);
  const problems = [];
  if (!secondOpinion) problems.push(`${reviewPath} has no line "Druhý názor: docs/reviews/…"`);
  else if (secondOpinion.split('/').some((part) => part === '..' || part === '.') || /-tc\.md$/.test(secondOpinion)) {
    problems.push(`${reviewPath}: second opinion ${secondOpinion} must be another model's answer in docs/reviews/, not an approval file or a relative path`);
  } else if (!exists(secondOpinion)) problems.push(`${reviewPath}: second opinion ${secondOpinion} not found`);
  if (!hash) problems.push(`${reviewPath} has no line "Schváleno: <sha256 of the batch file>"`);
  else if (hash !== approvalHash(batchText)) problems.push(`${batchPath} changed after ${reviewPath} approved it`);
  return problems;
}

// approvals: content of docs/approvals.json; files: [{ path, text }]. Problems for files not approved in this exact
// version. tcReview (optional): { path, text: review text or null, exists } for the batch file, which then counts as
// approved by either Tomáš (approvals.json) or Claude's review file.
export function checkApprovals(approvals, files, tcReview = null) {
  const problems = [];
  for (const { path, text } of files) {
    const approval = approvals[path];
    if (approval?.sha256 === approvalHash(text)) continue;
    if (tcReview?.path === path) {
      const reviewProblems = tcReviewProblems(path, text, tcReview.text, tcReview.exists);
      if (reviewProblems.length === 0) continue;
      if (!approval) {
        problems.push(`${path} is not approved (Tomáš: npm run approve -- ${path}; or Claude: ${tcReviewPath(path)})`);
        if (tcReview.text !== null) problems.push(...reviewProblems);
        continue;
      }
      problems.push(...reviewProblems);
    }
    if (!approval) problems.push(`${path} is not approved (Tomáš: npm run approve -- ${path})`);
    else problems.push(`${path} changed after approval (approved ${approval.approvedAt})`);
  }
  return problems;
}
