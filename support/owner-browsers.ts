// Helpers of the login batch that are not about one page: a second browser of the same client address and a request to the
// administration sent from outside the browser with a given cookie (docs/test-cases/US-08-prihlaseni-majitelky.md, TC-08-08, -09, -10).
import type { APIRequestContext, Browser, BrowserContext } from '@playwright/test';
import { SESSION_COOKIE_NAME } from '../pages/action-answer';

// A new browser context (own cookies) that sends the given address in x-forwarded-for and has the settings of the suite's own
// pages (address of the application, language, time zone). The caller closes it.
export async function newOwnerContext(browser: Browser, baseURL: string | undefined, address: string): Promise<BrowserContext> {
  if (!baseURL) throw new Error('BLOKOVÁNO: the suite has no baseURL, the second browser cannot open the application');
  return browser.newContext({ baseURL, locale: 'cs-CZ', timezoneId: 'Europe/Prague', extraHTTPHeaders: { 'x-forwarded-for': address } });
}

export type AdministrationAnswer = { status: number; showsNavigation: boolean; showsLogoutButton: boolean; showsLoginForm: boolean };

// GET of a page of the administration without the browser, with the cookie of the login (or without any). The administration is
// recognised by marks, not by the word "Správa": the heading "Správa rezervací" stands on the page without a login too.
// The navigation named "Správa" and the button "Odhlásit" are rendered only after the server has accepted the login; the
// heading "Přihlášení" only without it. The body is read whole (the page streams in).
export async function getAdministrationPage(
  request: APIRequestContext,
  path: string,
  address: string,
  cookieValue: string | undefined,
): Promise<AdministrationAnswer> {
  const headers: Record<string, string> = { 'x-forwarded-for': address };
  if (cookieValue !== undefined) headers.cookie = `${SESSION_COOKIE_NAME}=${cookieValue}`;
  const response = await request.get(path, { headers, maxRedirects: 0 });
  const html = (await response.body()).toString('utf8');
  return {
    status: response.status(),
    showsNavigation: /<nav[^>]*\baria-label="Správa"/.test(html),
    showsLogoutButton: /<button[^>]*>Odhlásit<\/button>/.test(html),
    showsLoginForm: /<h2[^>]*>Přihlášení<\/h2>/.test(html),
  };
}
