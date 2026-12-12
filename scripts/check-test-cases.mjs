// Done-check of procedure 1 (plan, section 6): user story -> test cases.
//
// Usage: npm run check:tc -- docs/test-cases/<batch>.md [--draft]
//   --draft  skips the approval checks (the analyst's own check before approval)
//
// Checks: format of the batch file (docs/test-cases/README.md), every criterion in Rozsah exists in its story and has a
// test case, no test case points outside Rozsah, every question for the client has an answer, and (without --draft)
// the stories are approved by Tomáš and the batch file by Tomáš or by Claude's docs/reviews/<batch>-tc.md, in exactly
// this version.
// Exit codes: 0 passed, 1 problems found, 2 wrong usage.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT } from './lib/config.mjs';
import { approvalHash, checkApprovals, checkBatch, isAutomated, parseBatch, storyCriteria, tcReviewPath } from './lib/test-cases.mjs';

const args = process.argv.slice(2);
const draft = args.includes('--draft');
const targets = args.filter((arg) => arg !== '--draft');
if (targets.length !== 1) {
  console.error('Usage: npm run check:tc -- docs/test-cases/<batch>.md [--draft]');
  process.exit(2);
}
const batchPath = relative(ROOT, join(process.cwd(), targets[0])).replaceAll('\\', '/');
if (!batchPath.startsWith('docs/test-cases/') || !existsSync(join(ROOT, batchPath))) {
  console.error(`Not a batch file in docs/test-cases/: ${targets[0]}`);
  process.exit(2);
}

const STORIES_DIR = 'docs/user-stories';
const storyFiles = new Map(
  readdirSync(join(ROOT, STORIES_DIR))
    .filter((name) => /^(US|TK)-\d{2}-.*\.md$/.test(name))
    .map((name) => [name.slice(0, 5), `${STORIES_DIR}/${name}`]),
);
const read = (path) => readFileSync(join(ROOT, path), 'utf8');

const batchText = read(batchPath);
const batch = parseBatch(batchText);
const criteria = new Map();
for (const story of batch.stories) {
  if (storyFiles.has(story)) criteria.set(story, storyCriteria(story, read(storyFiles.get(story))));
}

const problems = checkBatch(batch, criteria);
if (!draft) {
  const approvalsPath = join(ROOT, 'docs', 'approvals.json');
  const approvals = existsSync(approvalsPath) ? JSON.parse(readFileSync(approvalsPath, 'utf8')) : {};
  const files = [...batch.stories.filter((s) => storyFiles.has(s)).map((s) => storyFiles.get(s)), batchPath];
  // The batch file counts as approved by Tomáš (approvals.json) or by Claude's review file (lib/test-cases.mjs).
  const reviewPath = tcReviewPath(batchPath);
  const tcReview = { path: batchPath, text: existsSync(join(ROOT, reviewPath)) ? read(reviewPath) : null, exists: (rel) => existsSync(join(ROOT, rel)) };
  problems.push(...checkApprovals(approvals, files.map((path) => ({ path, text: read(path) })), tcReview));
}

const automated = batch.testCases.filter(isAutomated).length;
const counts = [
  `${batch.testCases.length} test cases (${automated} automated)`,
  `scope ${batch.scope?.length ?? 0} criteria`,
  `deferred ${batch.deferred.length}`,
  `questions ${batch.questions.length}`,
];
console.log(`${batchPath}: ${counts.join(', ')}${draft ? ', draft (approvals not checked)' : ''}`);
// The value for the line "Schváleno: <hash>" of docs/reviews/<batch>-tc.md (approval by Claude).
console.log(`Approval hash of the batch file: ${approvalHash(batchText)}`);
for (const problem of problems) console.log(`FAIL ${problem}`);
console.log(problems.length === 0 ? 'RESULT: PASS' : `RESULT: FAIL (${problems.length} problems)`);
process.exit(problems.length === 0 ? 0 : 1);
