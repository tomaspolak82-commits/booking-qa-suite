// Checks the #core link of the static dashboard (site/index.html) in Chromium, without the app or the database.
// Run: node --test tools/dashboard/core-link.test.mjs
import { after, before, test } from 'node:test';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, expect } from '@playwright/test';

const PAGE_URL = pathToFileURL(join(import.meta.dirname, '..', '..', 'site', 'index.html')).href;

let browser;
let coreStatus;
let allStatus;
before(async () => {
  browser = await chromium.launch();
  coreStatus = await statusFor('core');
  allStatus = await statusFor('all');
  if (coreStatus === allStatus) throw new Error('the @core filter shows the same counts as "all"; the test could not tell them apart');
});
after(async () => { await browser?.close(); });

async function openDashboard(hash = '') {
  // A short viewport, so the coverage map starts below the fold and the scroll is observable.
  const page = await browser.newPage({ viewport: { width: 1280, height: 600 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  await page.goto(PAGE_URL + hash);
  const ui = {
    page,
    errors,
    filter: (name) => page.locator(`[data-filter="${name}"]`),
    status: page.locator('#search-status'),
    coverageSection: page.locator('section[aria-labelledby="coverage-heading"]'),
    firstSection: page.locator('section[aria-labelledby="kpi-heading"]'),
  };
  await expect(ui.status).toContainText('Zobrazeno:');
  return ui;
}

async function expectOnlyPressed(ui, active) {
  for (const name of ['all', 'failed', 'core', 'deferred']) {
    await expect(ui.filter(name)).toHaveAttribute('aria-pressed', name === active ? 'true' : 'false');
  }
}

async function statusFor(filter) {
  const ui = await openDashboard();
  await ui.filter(filter).click();
  const text = await ui.status.textContent();
  await ui.page.close();
  return text;
}

test('1: loading the page with #core turns on @core and scrolls to the coverage map', async () => {
  const ui = await openDashboard('#core');
  await expectOnlyPressed(ui, 'core');
  await expect(ui.status).toHaveText(coreStatus);
  await expect(ui.coverageSection).toBeInViewport();
  await expect(ui.firstSection).not.toBeInViewport();
  expect(ui.errors).toEqual([]);
  await ui.page.close();
});

test('2: changing the address to #core without a reload (hashchange) does the same', async () => {
  const ui = await openDashboard();
  await expect(ui.coverageSection).not.toBeInViewport();
  await ui.page.evaluate(() => { window.location.hash = 'core'; });
  await expectOnlyPressed(ui, 'core');
  await expect(ui.status).toHaveText(coreStatus);
  await expect(ui.coverageSection).toBeInViewport();
  expect(ui.errors).toEqual([]);
  await ui.page.close();
});

test('3: clicking @core writes #core into the address, another filter removes it', async () => {
  const ui = await openDashboard();
  await ui.filter('core').click();
  await expect(ui.page).toHaveURL(PAGE_URL + '#core');
  await ui.filter('failed').click();
  await expectOnlyPressed(ui, 'failed');
  await expect(ui.page).toHaveURL(PAGE_URL);
  await ui.filter('core').click();
  await ui.filter('all').click();
  await expect(ui.page).toHaveURL(PAGE_URL);
  expect(ui.errors).toEqual([]);
  await ui.page.close();

  // The same on a page opened from a #core link.
  const linked = await openDashboard('#core');
  await linked.filter('deferred').click();
  await expectOnlyPressed(linked, 'deferred');
  await expect(linked.page).toHaveURL(PAGE_URL);
  await linked.page.close();
});

test('4: without #core the page behaves as before (all tests, top of the page)', async () => {
  const ui = await openDashboard();
  await expectOnlyPressed(ui, 'all');
  await expect(ui.status).toHaveText(allStatus);
  await expect(ui.page).toHaveURL(PAGE_URL);
  await expect(ui.firstSection).toBeInViewport();
  expect(await ui.page.evaluate(() => window.scrollY)).toBe(0);
  expect(ui.errors).toEqual([]);
  await ui.page.close();
});
