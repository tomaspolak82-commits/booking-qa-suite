// The automatic accessibility check of TK-07 (TC-07-61 to TC-07-65): axe-core with the WCAG 2.0, 2.1 and 2.2 rules of levels A and AA.
// No rule is switched off and no part of the page is left out (docs/test-cases/TK-07-pristupnost.md, "Knihovna axe").
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

export const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

// Runs axe on the page as it is now. `widgetOnPage` is true for a page with the booking form: the ALTCHA widget is a web component loaded in the
// browser, so the check waits until it is registered (otherwise another page than the client's would be checked).
// A failure of analyze() is a failure of the test, never an empty list. Incomplete results are only written out, they are not violations.
export async function expectNoAxeViolations(page: Page, label: string, widgetOnPage = false): Promise<void> {
  if (widgetOnPage) await page.evaluate(() => customElements.whenDefined('altcha-widget'));
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  const violations = results.violations.map((violation) => `${violation.id} (${violation.impact ?? 'no impact'}): ${violation.nodes.map((node) => node.target.join(' ')).join(' | ')}`);
  const incomplete = results.incomplete.map((item) => item.id).join(', ');
  const summary =
    `${label}: axe with tags ${AXE_TAGS.join(', ')}; rules passed ${results.passes.length}, ` +
    `violations ${results.violations.length}, incomplete ${results.incomplete.length} (${incomplete})`;
  console.log(summary);
  await test.info().attach(`axe: ${label}`, { body: summary, contentType: 'text/plain' });
  expect(results.passes.length, `${label}: axe checked no rule at all`).toBeGreaterThan(0);
  expect(violations, `${label}: axe violations`).toEqual([]);
}
