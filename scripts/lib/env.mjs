// Environment of the suite and the safety check of database addresses (plan, section 3).
// Values are never printed: messages name only the variable and, for databases, the database name.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { APP_DIR, ENV_REQUIRED, ROOT } from './config.mjs';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

// Problem with one database address, or undefined when it is safe: PostgreSQL on this computer and a database
// whose name ends with _test. Checked before the first connection, so a wrong address never gets a write.
export function databaseUrlProblem(name, url) {
  if (typeof url !== 'string' || url.trim() === '') return `${name} is not set`;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return `${name} is not a valid URL`;
  }
  if (parsed.protocol !== 'postgres:' && parsed.protocol !== 'postgresql:') return `${name} must use postgres:// (got ${parsed.protocol})`;
  if (!LOCAL_HOSTS.has(parsed.hostname)) return `${name} must point to this computer (localhost), not to host ${parsed.hostname}`;
  const database = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  if (!/^[A-Za-z0-9_]+_test$/.test(database)) return `${name} must point to a database whose name ends with _test (got "${database}")`;
  // libpq lets query parameters override the address (?host=, ?dbname=, ?service=); refuse them all.
  for (const key of parsed.searchParams.keys()) {
    if (['host', 'hostaddr', 'dbname', 'service', 'port'].includes(key.toLowerCase())) return `${name} must not override the address with ?${key}=`;
  }
  return undefined;
}

export const databaseName = (url) => decodeURIComponent(new URL(url).pathname.replace(/^\//, ''));

// Loads .env of this repo (variables already set in the shell win, as with process.loadEnvFile) and checks that
// every required variable is present and every *DATABASE_URL is safe. Returns { env, problems, blocked }.
// blocked = true when the environment is missing (Tomáš has not filled .env yet): the caller reports BLOKOVÁNO.
export function loadSuiteEnv() {
  const envFile = join(ROOT, '.env');
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  const problems = [];
  const missing = ENV_REQUIRED.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    return { env: null, blocked: true, problems: [`missing variables: ${missing.join(', ')} (.env of this repo, filled by Tomáš)`] };
  }
  for (const name of Object.keys(process.env).filter((key) => key.endsWith('DATABASE_URL'))) {
    const problem = databaseUrlProblem(name, process.env[name]);
    if (problem) problems.push(problem);
  }
  if (process.env.ALTCHA_HMAC_KEY.length < 64) problems.push('ALTCHA_HMAC_KEY must have at least 64 characters');
  if ([...process.env.OWNER_PASSWORD].length < 12) problems.push('OWNER_PASSWORD must have at least 12 characters');
  const appEnvFiles = readdirSync(APP_DIR).filter((entry) => entry.startsWith('.env'));
  if (appEnvFiles.length > 0) problems.push(`app_src must not contain ${appEnvFiles.join(', ')}: the app would read it instead of the suite's settings`);
  const env = Object.fromEntries(ENV_REQUIRED.map((name) => [name, process.env[name]]));
  return { env: problems.length === 0 ? env : null, blocked: false, problems };
}
