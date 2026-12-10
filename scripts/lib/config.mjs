// Fixed settings of the suite. A judge file: agents must not change it (plan, section 5).
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const APP_DIR = join(ROOT, 'app_src');
// Commit of massage-booking the suite is pinned to (docs/decisions.md, 2026-12-10: Aplikace pod testem).
export const APP_COMMIT = '2566264c22dd7e7ec74fc0ed8bc2db9358b3572d';
export const APP_PORT = 3100;
export const BASE_URL = `http://127.0.0.1:${APP_PORT}`;

export const RUNS_DIR = join(ROOT, 'reports', 'runs');
export const LAST_RUN = join(ROOT, 'reports', 'last-run.json');

// Inputs of a test run: a run record is valid only for this exact content (plan, section 3).
export const RUN_INPUTS = ['tests', 'pages', 'data', 'support', 'playwright.config.ts', 'package.json', 'package-lock.json'];
// Folders written only by test-builder and checked by the gate's lint.
export const TEST_CODE_DIRS = ['tests', 'pages', 'data', 'support'];

// Judge files: whatever decides "done". Compared by the gate against the manifest Tomáš approved.
export const JUDGES = ['scripts', '.claude', 'CLAUDE.md', 'package.json', 'package-lock.json', 'playwright.config.ts', 'docs/approvals.json'];
// Never part of the manifest: written while working (logs) or the manifest itself.
export const JUDGES_EXCLUDED = ['.claude/logs', 'docs/judges-manifest.json'];
export const JUDGES_MANIFEST = 'docs/judges-manifest.json';

// Environment of the suite (.env of this repo, filled by Tomáš). Names only; values are never printed.
export const ENV_REQUIRED = [
  'TEST_DATABASE_URL', // owner role of the _test database: migrations, data preparation in tests
  'APP_DATABASE_URL', // restricted runtime role the app server runs with (massage_runtime)
  'OWNER_PASSWORD', // owner's password in the _test database only
  'ALTCHA_HMAC_KEY', // at least 64 characters, used only by the local app under test
];
