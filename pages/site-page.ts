// What every page of the application has in common (batch TK-08): the footer, the language of the document and the page
// "nenalezeno". The only place with locators for them (plan, section 2). Texts are from app_src/src/texts/cs.ts.
import type { Locator, Page, Response } from '@playwright/test';
import { expect } from '../support/fixtures';

export class SitePage {
  constructor(private readonly page: Page) {}

  // The footer of the root layout: a <footer> directly in <body> has the landmark role contentinfo (row 2 of the locator order).
  get footer(): Locator {
    return this.page.getByRole('contentinfo');
  }

  // Exactly one footer, visible, with exactly this sentence (the text of the whole element, not a part of it).
  async expectFooter(sentence: string): Promise<void> {
    await expect(this.footer).toHaveCount(1);
    await expect(this.footer).toBeVisible();
    await expect(this.footer).toHaveText(sentence);
    // The sentence appears exactly once on the whole page: a second footer inside <main> (no role contentinfo) would be seen.
    await expect(this.footerSentence(sentence)).toHaveCount(1);
  }

  // Every element whose own text is this sentence, wherever it is on the page (row 4 of the locator order, exact text).
  footerSentence(sentence: string): Locator {
    return this.page.getByText(sentence, { exact: true });
  }

  // The heading of the page "nenalezeno" (the layout puts the page into the same document, so the footer is on it too).
  notFoundHeading(text: string): Locator {
    return this.page.getByRole('heading', { name: text, exact: true });
  }

  // The first-level heading of the page itself (exact name).
  pageHeading(text: string): Locator {
    return this.page.getByRole('heading', { level: 1, name: text, exact: true });
  }

  // The page stands on exactly this path (no redirect to another page).
  async expectPath(path: string): Promise<void> {
    await expect(this.page).toHaveURL((url) => url.pathname === path);
  }

  // Opens an address and returns the answer of the server to it, so a test can look at the status code.
  async goto(path: string): Promise<Response> {
    const answer = await this.page.goto(path);
    if (!answer) throw new Error(`BLOKOVÁNO: opening ${path} gave no answer of the server (the page was not loaded)`);
    return answer;
  }

  // Opens an address and returns the header Accept-Language the browser sent with the document request ('' when it sent none).
  async openReadingAcceptLanguage(path: string): Promise<string> {
    const [request] = await Promise.all([
      this.page.waitForRequest((sent) => sent.isNavigationRequest() && new URL(sent.url()).pathname === path),
      this.page.goto(path),
    ]);
    return (await request.allHeaders())['accept-language'] ?? '';
  }

  // The language of the document: the attribute lang of the root element. It has no role or label (row 5, CSS on the tag).
  get documentElement(): Locator {
    return this.page.locator('html');
  }

  async expectLanguage(language: string): Promise<void> {
    await expect(this.documentElement).toHaveAttribute('lang', language);
  }

  // The text of the whole page as the visitor sees it, for the comparison of two browsers (TC-08-68). The body has no role.
  async visibleText(): Promise<string> {
    return this.page.locator('body').innerText();
  }
}
