// Playwright settings of the suite. A judge file: agents must not change it (plan, section 5).
// Started only by scripts/run-tests.mjs, which builds the app, loads .env, checks the database addresses and sets
// QA_RUN_ID and QA_RESULTS_FILE. Running `npx playwright test` directly is refused below.
import { defineConfig, devices } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { SuiteOptions } from './support/fixtures';

const runId = process.env.QA_RUN_ID;
const resultsFile = process.env.QA_RESULTS_FILE;
if (!runId || !resultsFile) throw new Error('Run the tests only with: npm test (scripts/run-tests.mjs)');

const APP_PORT = 3100;
const CLOCK_PORT = 3101;
const baseURL = `http://127.0.0.1:${APP_PORT}`;
const clockPreload = pathToFileURL(fileURLToPath(new URL('./scripts/app-clock/preload.mjs', import.meta.url))).href;

export default defineConfig<SuiteOptions>({
  testDir: 'tests',
  forbidOnly: true,
  retries: 0,
  workers: 1,
  fullyParallel: false,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  outputDir: `test-results/${runId}`,
  reporter: [['list'], ['json', { outputFile: resultsFile }]],
  use: {
    baseURL,
    locale: 'cs-CZ',
    timezoneId: 'Europe/Prague',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    testDatabaseUrl: process.env.TEST_DATABASE_URL ?? '',
    serverClockUrl: `http://127.0.0.1:${CLOCK_PORT}/clock`,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // The build is made by scripts/run-tests.mjs right before; here the app only starts.
    command: `node node_modules/next/dist/bin/next start -p ${APP_PORT} -H 127.0.0.1`,
    cwd: 'app_src',
    url: `${baseURL}/api/health`,
    reuseExistingServer: false,
    timeout: 60_000,
    stdout: 'ignore',
    stderr: 'pipe',
    env: {
      DATABASE_URL: process.env.APP_DATABASE_URL ?? '',
      ALTCHA_HMAC_KEY: process.env.ALTCHA_HMAC_KEY ?? '',
      // Test clock of the server (docs/decisions.md: Řízení času aplikace); only in `next start`, never in the build.
      NODE_OPTIONS: `--import ${clockPreload}`,
      QA_CLOCK_PORT: String(CLOCK_PORT),
    },
  },
});
