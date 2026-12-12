// The login form of the owner (the page /sprava, and any page of the administration, without a login) and the login itself.
// signIn() is the reusable way into the administration for every batch that needs the owner logged in
// (fixture testOwner registers the session for cleanup).
import type { BrowserContext, Locator, Page, Request } from '@playwright/test';
import { expect } from '../support/fixtures';
import type { TestOwner } from '../support/owner';
import { ActionAnswer, hostPrefixProblems, SESSION_COOKIE_NAME } from './action-answer';
import { isSubmission } from './booking-submission';
import { OwnerAdminPage } from './owner-admin-page';

export type StoredCookie = Awaited<ReturnType<BrowserContext['cookies']>>[number];

export type SignedIn = { answer: ActionAnswer; cookie: StoredCookie; tokenHash: string };

// The cookie of the login as the browser keeps it. When the browser does not keep a cookie the answer set correctly, the suite
// cannot say anything about the login: that is the environment (Chromium and a Secure cookie over http://127.0.0.1), not an error
// of the application (the batch, "Cookie Secure přes http://127.0.0.1").
export async function storedSessionCookie(context: BrowserContext): Promise<StoredCookie> {
  const cookie = (await context.cookies()).find((stored) => stored.name === SESSION_COOKIE_NAME);
  if (!cookie) throw new Error('BLOKOVÁNO: prohlížeč neukládá nebo neposílá Secure cookie z http://127.0.0.1');
  return cookie;
}

export class OwnerLoginPage {
  constructor(private readonly page: Page) {}

  async open(path = '/sprava'): Promise<void> {
    await this.page.goto(path);
  }

  // Row 2 of the locator order: heading, labelled field and button (texts.admin.loginHeading, .password, .login).
  // With Cache Components Next.js keeps recently visited pages in the DOM, hidden (display: none, React Activity), after a
  // client-side navigation. So the form of a page the owner came from can still be in the document and a plain count of 0 never
  // comes. Every locator of this class therefore means "the one that is visible" (filter visible), and "absent" means "not visible".
  get heading(): Locator {
    return this.page.getByRole('heading', { name: 'Přihlášení', exact: true }).filter({ visible: true });
  }

  get passwordField(): Locator {
    return this.page.getByLabel('Heslo', { exact: true }).filter({ visible: true });
  }

  get loginButton(): Locator {
    return this.page.getByRole('button', { name: 'Přihlásit', exact: true }).filter({ visible: true });
  }

  // The message about a wrong password. Next.js adds an empty live region with the role alert of its own to the page, so the
  // role alone is not enough; the text picks the message of the form.
  get wrongPasswordAlert(): Locator {
    return this.page.getByRole('alert').filter({ hasText: 'Nesprávné heslo.' }).filter({ visible: true });
  }

  async expectFormShown(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.passwordField).toBeVisible();
    await expect(this.loginButton).toBeVisible();
  }

  async expectFormAbsent(): Promise<void> {
    await expect(this.heading).toHaveCount(0);
    await expect(this.passwordField).toHaveCount(0);
  }

  // The form is not in the document at all, hidden or not. For a page just loaded from the server (goto, reload) with a valid
  // login. After a client-side navigation use expectFormAbsent (the form of the page left stays in the DOM, hidden).
  async expectFormAbsentInDocument(): Promise<void> {
    await expect(this.page.getByRole('heading', { name: 'Přihlášení', exact: true, includeHidden: true })).toHaveCount(0);
    await expect(this.page.getByLabel('Heslo', { exact: true })).toHaveCount(0);
  }

  // HTML validation of the field (required): true when the browser considers the field filled wrongly.
  async passwordIsInvalid(): Promise<boolean> {
    return this.passwordField.evaluate((field) => !(field as HTMLInputElement).validity.valid);
  }

  // Counts the POST requests of the page from now on; read the count after the click (the browser decides about its own
  // validation during the click, so a zero is final).
  watchPostRequests(): () => number {
    let posts = 0;
    this.page.on('request', (request: Request) => {
      if (request.method() === 'POST') posts += 1;
    });
    return () => posts;
  }

  // Types the password, clicks "Přihlásit" and waits for the answer of this submission (the waiting starts together with the
  // click, so the answer cannot be missed and an older one is never taken for it).
  async submitPassword(password: string): Promise<ActionAnswer> {
    await this.passwordField.fill(password);
    const [response] = await Promise.all([this.page.waitForResponse((answered) => isSubmission(answered.request())), this.loginButton.click()]);
    return ActionAnswer.of(response);
  }

  // The same, but the answer is not awaited: for a login that the test holds on purpose (TC-08-12). Call answer() later.
  async beginSubmit(password: string): Promise<{ answer: () => Promise<ActionAnswer> }> {
    await this.passwordField.fill(password);
    const waiting = this.page.waitForResponse((answered) => isSubmission(answered.request()));
    await this.loginButton.click();
    return { answer: async () => ActionAnswer.of(await waiting) };
  }

  // The whole login with the right password, from the form to the shown administration. Registers the cookie for the cleanup the
  // moment the answer carries it. Fails (not BLOKOVÁNO) when the answer is not a login: wrong status, no redirect to /sprava, no
  // cookie of the login or a cookie the browser must refuse because of the prefix __Host-.
  async signIn(password: string, owner: TestOwner): Promise<SignedIn> {
    const answer = await this.submitPassword(password);
    const set = answer.requireSessionCookie();
    const tokenHash = owner.track(set.value);
    expect(answer.status).toBe(200);
    expect(answer.redirectTarget()).toBe('/sprava');
    expect(hostPrefixProblems(set)).toEqual([]);
    const cookie = await storedSessionCookie(this.page.context());
    await new OwnerAdminPage(this.page).expectOverviewShown();
    return { answer, cookie, tokenHash };
  }
}
