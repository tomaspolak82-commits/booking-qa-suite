// A second browser of the same client address with its own language (TC-08-68). Like support/owner-browsers.ts, but the language
// is a parameter: the settings that matter are the language of the browser (Accept-Language and navigator.language) and the
// address of the application. The caller closes the context.
import type { Browser, BrowserContext } from '@playwright/test';

export async function newLocaleContext(browser: Browser, baseURL: string | undefined, address: string, locale: 'cs-CZ' | 'en-US'): Promise<BrowserContext> {
  if (!baseURL) throw new Error('BLOKOVÁNO: the suite has no baseURL, the browser cannot open the application');
  return browser.newContext({ baseURL, locale, timezoneId: 'Europe/Prague', extraHTTPHeaders: { 'x-forwarded-for': address } });
}
