// The check of TC-08-69 for one page: read the texts the application makes (pages/page-texts.ts), prove the search can find
// something, search the list of English terms and show how much was read, so a zero count cannot pass for "found nothing".
import type { Page } from '@playwright/test';
import { ENGLISH_TERMS, NOT_FOUND_ONLY_TERMS } from '../data/tk08-language-footer';
import { allTexts, countsOf, PageTexts, type ReadTexts } from '../pages/page-texts';
import { findEnglishTerms } from './english-terms';
import { expect, test } from './fixtures';

// The search is shown to work on a text with two English terms and a Czech word before it is trusted on a page.
export function proveSearchFindsSomething(): void {
  const found = findEnglishTerms(['Přihlášení', 'Please Log in to Submit'], ENGLISH_TERMS);
  expect(found, 'the search for English terms found nothing in a text that has two of them').toHaveLength(2);
  expect(findEnglishTerms(['Stránka 404'], NOT_FOUND_ONLY_TERMS), 'the search for 404 found nothing in a text that has it').toHaveLength(1);
}

// `label` names the page in the report. The term "404" is searched only on the page "nenalezeno".
// The page must be drawn before the call (the test waits for a mark of the page itself).
export async function expectNoEnglishText(page: Page, label: string, options: { notFoundPage?: boolean } = {}): Promise<ReadTexts> {
  const read = await new PageTexts(page).read();
  const terms = options.notFoundPage ? [...ENGLISH_TERMS, ...NOT_FOUND_ONLY_TERMS] : ENGLISH_TERMS;
  const found = findEnglishTerms(allTexts(read), terms);
  await test.info().attach(`texts read: ${label}`, { body: `${label}: ${countsOf(read)}\nEnglish terms found: ${found.length}`, contentType: 'text/plain' });
  expect(read.headings.length, `${label}: no heading was read, the search proves nothing`).toBeGreaterThan(0);
  expect(found, `${label}: English terms found (${countsOf(read)})`).toEqual([]);
  return read;
}
