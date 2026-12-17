// Fixed settings of the suite. A judge file: agents must not change it (plan, section 5).
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const APP_DIR = join(ROOT, 'app_src');
// Commit of massage-booking the suite is pinned to (docs/decisions.md, 2026-12-10: Aplikace pod testem).
export const APP_COMMIT = '2566264c22dd7e7ec74fc0ed8bc2db9358b3572d';
export const APP_PORT = 3100;
// Port of the side database service (scripts/run-services/side-db.mjs); playwright.config.ts starts it.
export const SIDE_DB_PORT = 3104;
export const BASE_URL = `http://127.0.0.1:${APP_PORT}`;

// Local PostgreSQL 18 (docs/setup-postgres.md). No password is stored anywhere (Tomáš 2026-12-10):
// the administrator signs in with Tomáš's Windows account (SSPI, only through psql), the two test roles get new
// random passwords at the start of every run and lose them at the end (scripts/lib/test-db.mjs).
export const PG = {
  service: 'postgresql-x64-18',
  host: 'localhost',
  port: 5432,
  database: 'booking_qa_test',
  // Side database for migrations over old data (TK-06/AK17): created and dropped on request by
  // scripts/run-services/side-db.mjs, dropped again at the end of every run (scripts/lib/test-db.mjs).
  sideDatabase: 'booking_qa_side_test',
  ownerRole: 'massage_app', // owns the test database: migrations, data preparation in tests
  runtimeRole: 'massage_runtime', // restricted role the app server runs with, as in production
  // Windows: the installed PostgreSQL 18; elsewhere (GitHub Actions) the client on PATH.
  psql: process.platform === 'win32' ? 'C:\\Program Files\\PostgreSQL\\18\\bin\\psql.exe' : 'psql',
  adminMap: 'qa_admin', // pg_ident.conf map: Windows account -> postgres
};

export const RUNS_DIR = join(ROOT, 'reports', 'runs');
export const LAST_RUN = join(ROOT, 'reports', 'last-run.json');

// Folders written only by test-builder and checked by the gate's lint.
export const TEST_CODE_DIRS = ['tests', 'pages', 'data', 'support'];
// Judges of a run: files outside test code that change how every test runs (docs/decisions.md, 2026-12-12: kratší
// brána a otisk vstupů po dávkách). tsconfig.json too: Playwright reads it while transpiling (paths, baseUrl, class
// fields), not only the type check. The clock preload runs inside the app server; test-db.mjs builds its database.
export const RUN_JUDGES = [
  'playwright.config.ts', 'tsconfig.json', 'package.json', 'package-lock.json', 'scripts/app-clock', 'scripts/lib/test-db.mjs',
  'scripts/run-services',
];
// Code shared by many spec files: a change here makes the gate run the whole suite 3× (lib/inputs.mjs).
export const SHARED_CODE_DIRS = ['pages', 'data', 'support'];
// Inputs of a test run: a run record is valid only for this exact content (plan, section 3).
export const RUN_INPUTS = [...TEST_CODE_DIRS, ...RUN_JUDGES];

// Judge files: whatever decides "done". Compared by the gate against the manifest Tomáš approved.
export const JUDGES = ['scripts', '.claude', '.codex', '.github', 'CLAUDE.md', 'package.json', 'package-lock.json', 'playwright.config.ts', 'tsconfig.json', 'docs/approvals.json'];
// Never part of the manifest: written while working (logs) or the manifest itself.
export const JUDGES_EXCLUDED = ['.claude/logs', 'docs/judges-manifest.json'];
export const JUDGES_MANIFEST = 'docs/judges-manifest.json';
