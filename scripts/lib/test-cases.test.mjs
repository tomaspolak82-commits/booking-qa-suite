// Unit tests of the test case check (procedure 1): run with `npm run test:scripts`.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  approvalHash, checkApprovals, checkBatch, isAutomated, parseBatch, parseTcReview, storyCriteria, tcReviewApprovalsNow, tcReviewPath,
} from './test-cases.mjs';

const STORY = '# US-05: X\n\n## Akceptační kritéria\n\n- **AK1:** Když a, pak b. *(zdroj: F-4)*\n- **AK2:** Když c, pak d. *(zdroj: F-4)*\n- **AK3:** Když e, pak f. *(zdroj: F-5)*\n';
const criteria = new Map([['US-05', storyCriteria('US-05', STORY)]]);

const tc = (id, ak, extra = '') => `## ${id}: Název
- **AK:** ${ak}
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** aktivní služba
- **Kroky:**
  1. Otevřít stránku.
  2. Odeslat.
- **Očekávaný výsledek:** rezervace uložena
- **Důkaz:** řádek v databázi
${extra}`;

const batch = (body) => `# Test casy: jádro

Story: US-05

## Rozsah

- US-05/AK1
- US-05/AK2

## Odloženo

- US-05/AK3: fáze 5

## Otázky pro zadavatele

Žádné.

${body}`;

const problems = (text) => checkBatch(parseBatch(text), criteria);

test('a complete batch passes', () => {
  assert.deepEqual(problems(batch(`${tc('TC-05-01', 'US-05/AK1')}\n${tc('TC-05-02', 'US-05/AK2')}`)), []);
  const parsed = parseBatch(batch(tc('TC-05-01', 'US-05/AK1, US-05/AK2')));
  assert.equal(parsed.testCases[0].steps, 2);
  assert.deepEqual(parsed.testCases[0].layers, ['E2E', 'databáze']);
  assert.ok(isAutomated(parsed.testCases[0]));
});

test('a criterion in Rozsah without a test case is found', () => {
  assert.deepEqual(problems(batch(tc('TC-05-01', 'US-05/AK1'))), ['Rozsah: US-05/AK2 has no test case']);
});

test('a test case pointing outside Rozsah or to a missing criterion is found', () => {
  const p = problems(batch(`${tc('TC-05-01', 'US-05/AK1, US-05/AK2')}\n${tc('TC-05-02', 'US-05/AK3')}\n${tc('TC-05-03', 'US-05/AK9')}`));
  assert.deepEqual(p, ['TC-05-02: US-05/AK3 is not in Rozsah', 'TC-05-03: US-05/AK9 is not in Rozsah']);
  const unknown = problems(batch(tc('TC-05-01', 'US-05/AK1, US-05/AK2')).replace('- US-05/AK2', '- US-05/AK2\n- US-05/AK7'));
  assert.ok(unknown.includes('Rozsah: US-05/AK7 is not a criterion of the stories in "Story:"'));
});

test('missing fields, steps, unknown layer and type are found', () => {
  const broken = tc('TC-05-01', 'US-05/AK1, US-05/AK2')
    .replace('- **Důkaz:** řádek v databázi', '- **Důkaz:**')
    .replace('  1. Otevřít stránku.\n  2. Odeslat.', '  Otevřít a odeslat.')
    .replace('E2E, databáze', 'E2E, unit')
    .replace('pozitivní', 'happy');
  assert.deepEqual(problems(batch(broken)).sort(), [
    'TC-05-01: "Kroky" has no numbered step',
    'TC-05-01: missing or empty "Důkaz"',
    'TC-05-01: unknown Typ "happy" (allowed: pozitivní, negativní, hraniční)',
    'TC-05-01: unknown Vrstva "unit" (allowed: E2E, API, databáze, kód, ruční)',
  ]);
});

test('an unanswered question blocks, an answered one passes', () => {
  const body = tc('TC-05-01', 'US-05/AK1, US-05/AK2');
  const asked = batch(body).replace('Žádné.', '- **Q1:** Platí X? Návrh: ano.');
  assert.deepEqual(problems(asked), ['Q1 has no answer ("  - **Odpověď (Tomáš, datum):** …")']);
  const answered = asked.replace('Návrh: ano.', 'Návrh: ano.\n  - **Odpověď (Tomáš, 2026-12-11):** ano.');
  assert.deepEqual(problems(answered), []);
});

test('duplicate test case id is found', () => {
  assert.ok(problems(batch(`${tc('TC-05-01', 'US-05/AK1')}\n${tc('TC-05-01', 'US-05/AK2')}`)).includes('TC-05-01 is used twice'));
});

test('a manual test case is not automated', () => {
  const manual = parseBatch(batch(tc('TC-05-01', 'US-05/AK1').replace('E2E, databáze', 'ruční'))).testCases[0];
  assert.equal(isAutomated(manual), false);
});

test('approvals: missing, changed and matching versions; line endings do not matter', () => {
  const text = 'a\nb\n';
  const approvals = { 'docs/a.md': { sha256: approvalHash(text), approvedAt: 't' }, 'docs/b.md': { sha256: 'x', approvedAt: 't' } };
  assert.deepEqual(
    checkApprovals(approvals, [
      { path: 'docs/a.md', text: 'a\r\nb\r\n' },
      { path: 'docs/b.md', text },
      { path: 'docs/c.md', text },
    ]),
    ['docs/b.md changed after approval (approved t)', 'docs/c.md is not approved (Tomáš: npm run approve -- docs/c.md)'],
  );
});

test('a batch file approved by Claude: review file with second opinion and the hash of exactly this version', () => {
  const batchPath = 'docs/test-cases/US-14-sprava-sluzeb.md';
  const text = '# Test casy: x\n';
  const exists = (rel) => rel === 'docs/reviews/gemini-tc-simple-2026-12-12';
  const review = (hash, opinion = 'docs/reviews/gemini-tc-simple-2026-12-12') => `# Posouzení\n\nDruhý názor: \`${opinion}\`\nSchváleno: ${hash}\n`;
  const withReview = (reviewText) => ({ path: batchPath, text: reviewText, exists });
  const notApproved = `${batchPath} is not approved (Tomáš: npm run approve -- ${batchPath}; or Claude: docs/reviews/US-14-sprava-sluzeb-tc.md)`;
  assert.equal(tcReviewPath(batchPath), 'docs/reviews/US-14-sprava-sluzeb-tc.md');
  assert.deepEqual(parseTcReview(review(approvalHash(text))), { hash: approvalHash(text), secondOpinion: 'docs/reviews/gemini-tc-simple-2026-12-12' });

  assert.deepEqual(checkApprovals({}, [{ path: batchPath, text }], withReview(review(approvalHash(text)))), []);
  assert.deepEqual(checkApprovals({}, [{ path: batchPath, text: 'a\r\nb' }], withReview(review(approvalHash('a\nb')))), [], 'line endings');
  assert.deepEqual(checkApprovals({}, [{ path: batchPath, text: `${text}changed` }], withReview(review(approvalHash(text)))), [
    notApproved,
    `${batchPath} changed after docs/reviews/US-14-sprava-sluzeb-tc.md approved it`,
  ]);
  assert.match(checkApprovals({}, [{ path: batchPath, text }], withReview(review(approvalHash(text), 'docs/reviews/none'))).join('\n'), /second opinion docs\/reviews\/none not found/);
  assert.match(checkApprovals({}, [{ path: batchPath, text }], withReview(`Schváleno: ${approvalHash(text)}\n`)).join('\n'), /no line "Druhý názor/);
  const anyExists = { path: batchPath, exists: () => true };
  for (const opinion of ['docs/reviews/US-14-sprava-sluzeb-tc.md', 'docs/reviews/US-03-x-tc.md', 'docs/reviews/../approvals.json', 'docs/reviews/./x.md']) {
    assert.match(checkApprovals({}, [{ path: batchPath, text }], { ...anyExists, text: review(approvalHash(text), opinion) }).join('\n'), /must be another model's answer/, opinion);
  }
  assert.match(checkApprovals({}, [{ path: batchPath, text }], withReview('Druhý názor: docs/reviews/gemini-tc-simple-2026-12-12\n')).join('\n'), /no line "Schváleno/);
  assert.deepEqual(checkApprovals({}, [{ path: batchPath, text }], withReview(null)), [notApproved]);
  // Tomáš's approval still counts; a review never approves another file (stories stay Tomáš's).
  assert.deepEqual(checkApprovals({ [batchPath]: { sha256: approvalHash(text), approvedAt: 't' } }, [{ path: batchPath, text }], withReview(null)), []);
  assert.deepEqual(checkApprovals({}, [{ path: 'docs/user-stories/US-14-x.md', text }], withReview(review(approvalHash(text)))), [
    'docs/user-stories/US-14-x.md is not approved (Tomáš: npm run approve -- docs/user-stories/US-14-x.md)',
  ]);
});

test('approvals by Claude in this repository name only existing batch files and valid hashes', () => {
  for (const [review, hash] of Object.entries(tcReviewApprovalsNow())) {
    assert.match(review, /^docs\/reviews\/.+-tc\.md$/);
    assert.match(hash, /^[0-9a-f]{64}$/);
  }
});
