// Playwright settings of the suite. A judge file: agents must not change it (plan, section 5).
// Started only by scripts/run-tests.mjs, which builds the app, prepares the test database with new random values for
// this run (scripts/lib/test-db.mjs) and passes them as QA_* variables. Running `npx playwright test` directly is
// refused below.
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
// Mutant runs of gate part 5 only: no trace and no screenshots (the verdict reads only the failure place). Set by
// scripts/lib/run-suite.mjs for gate runs and removed from every other run's environment.
const gateLean = process.env.QA_GATE_LEAN === '1';

// The suite's options are worker-scoped (support/fixtures.ts), hence the second type parameter.
export default defineConfig<object, SuiteOptions>({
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
    trace: gateLean ? 'off' : 'retain-on-failure',
    screenshot: gateLean ? 'off' : 'only-on-failure',
    testDatabaseUrl: process.env.QA_TEST_DATABASE_URL ?? '',
    ownerPassword: process.env.QA_OWNER_PASSWORD ?? '',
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
      DATABASE_URL: process.env.QA_APP_DATABASE_URL ?? '',
      ALTCHA_HMAC_KEY: process.env.QA_ALTCHA_HMAC_KEY ?? '',
      // Test clock of the server (docs/decisions.md: Řízení času aplikace); only in `next start`, never in the build.
      NODE_OPTIONS: `--import ${clockPreload}`,
      QA_CLOCK_PORT: String(CLOCK_PORT),
      // The server runs in UTC, not in the PC's Central European time, so a day computed in the server's local time
      // instead of Europe/Prague shows up as a failure (review of US-03, finding 1; docs/decisions.md 2026-12-12).
      TZ: 'UTC',
    },
  },
});
