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
// Second copy of the app whose server runs in New York time, only for TK-05/AK8 (TC-05-71). Same build, same
// database and run values; its own port and its own test clock. It only answers the tests that open it.
const NEW_YORK_APP_PORT = 3102;
const NEW_YORK_CLOCK_PORT = 3103;
// Side database service (scripts/run-services/side-db.mjs, TK-06/AK17); the port is SIDE_DB_PORT of scripts/lib/config.mjs.
const SIDE_DB_PORT = 3104;
const baseURL = `http://127.0.0.1:${APP_PORT}`;
const newYorkBaseURL = `http://127.0.0.1:${NEW_YORK_APP_PORT}`;
const clockPreload = pathToFileURL(fileURLToPath(new URL('./scripts/app-clock/preload.mjs', import.meta.url))).href;

// Options the judges give the tests on top of support/fixtures.ts. A test reads one only after test-builder declares
// it there as a worker-scoped option ({ option: true, scope: 'worker' }); until then Playwright ignores it.
type RunJudgeOptions = {
  // TK-05/AK8: the New York copy of the app and its test clock.
  newYorkBaseURL: string;
  newYorkServerClockUrl: string;
  // TK-06/AK22, AK23: error output of the app server (GET, scripts/app-clock/preload.mjs).
  serverLogUrl: string;
  // TK-06/AK17: owner address of the side database and its service (scripts/run-services/side-db.mjs).
  sideDatabaseUrl: string;
  sideDatabaseServiceUrl: string;
};

// `next start` of the pinned build with the test clock; timeZone is the server's TZ.
function appServer(name: string, appPort: number, clockPort: number, url: string, timeZone: string) {
  return {
    name,
    // The build is made by scripts/run-tests.mjs right before; here the app only starts.
    command: `node node_modules/next/dist/bin/next start -p ${appPort} -H 127.0.0.1`,
    cwd: 'app_src',
    url: `${url}/api/health`,
    reuseExistingServer: false,
    timeout: 60_000,
    stdout: 'ignore' as const,
    stderr: 'pipe' as const,
    env: {
      DATABASE_URL: process.env.QA_APP_DATABASE_URL ?? '',
      ALTCHA_HMAC_KEY: process.env.QA_ALTCHA_HMAC_KEY ?? '',
      // Test clock of the server (docs/decisions.md: Řízení času aplikace); only in `next start`, never in the build.
      NODE_OPTIONS: `--import ${clockPreload}`,
      QA_CLOCK_PORT: String(clockPort),
      TZ: timeZone,
    },
  };
}

// The suite's options are worker-scoped (support/fixtures.ts), hence the second type parameter.
export default defineConfig<object, SuiteOptions & RunJudgeOptions>({
  testDir: 'tests',
  forbidOnly: true,
  retries: 0,
  workers: 1,
  fullyParallel: false,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  outputDir: `test-results/${runId}`,
  // QA_HTML_REPORT: the GitHub Actions workflow also keeps an HTML report as an artifact.
  reporter: [
    ['list'],
    ['json', { outputFile: resultsFile }],
    ...(process.env.QA_HTML_REPORT ? [['html', { open: 'never', outputFolder: 'playwright-report' }] as const] : []),
  ],
  use: {
    baseURL,
    locale: 'cs-CZ',
    timezoneId: 'Europe/Prague',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    testDatabaseUrl: process.env.QA_TEST_DATABASE_URL ?? '',
    ownerPassword: process.env.QA_OWNER_PASSWORD ?? '',
    serverClockUrl: `http://127.0.0.1:${CLOCK_PORT}/clock`,
    newYorkBaseURL,
    newYorkServerClockUrl: `http://127.0.0.1:${NEW_YORK_CLOCK_PORT}/clock`,
    serverLogUrl: `http://127.0.0.1:${CLOCK_PORT}/log`,
    sideDatabaseUrl: process.env.QA_SIDE_DATABASE_URL ?? '',
    sideDatabaseServiceUrl: `http://127.0.0.1:${SIDE_DB_PORT}/side-db`,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Started together (Playwright starts the entries of the array at the same time) and stopped after the run: the app,
  // its New York copy and the side database service.
  webServer: [
    // The server runs in UTC, not in the PC's Central European time, so a day computed in the server's local time
    // instead of Europe/Prague shows up as a failure (review of US-03, finding 1; docs/decisions.md 2026-12-12).
    appServer('app', APP_PORT, CLOCK_PORT, baseURL, 'UTC'),
    appServer('app-new-york', NEW_YORK_APP_PORT, NEW_YORK_CLOCK_PORT, newYorkBaseURL, 'America/New_York'),
    {
      name: 'side-db',
      command: 'node scripts/run-services/side-db.mjs',
      url: `http://127.0.0.1:${SIDE_DB_PORT}/side-db/health`,
      reuseExistingServer: false,
      timeout: 30_000,
      stdout: 'ignore',
      stderr: 'pipe',
      env: { QA_SIDE_DATABASE_URL: process.env.QA_SIDE_DATABASE_URL ?? '', QA_SIDE_DB_PORT: String(SIDE_DB_PORT) },
    },
  ],
});
