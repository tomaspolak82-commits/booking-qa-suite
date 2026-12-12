// A second client of one test (TC-05-44): its own browser context with its own address in x-forwarded-for. The fixture
// extraHTTPHeaders gives the test's own page an address from 10.0.0.0/8; the second client gets one from 192.168.0.0/16, so the two
// never share an address (the limit of bookings per address, docs/strategy.md, section 7).
import { randomInt } from 'node:crypto';
import type { Browser, BrowserContext } from '@playwright/test';

export function secondClientAddress(): string {
  return `192.168.${randomInt(0, 256)}.${randomInt(1, 255)}`;
}

// A new context (no cookies or storage shared with the test's page) that sends the given address. The caller closes it.
export async function newClientContext(browser: Browser, address: string): Promise<BrowserContext> {
  return browser.newContext({ extraHTTPHeaders: { 'x-forwarded-for': address } });
}
