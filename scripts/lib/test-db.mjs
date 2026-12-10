// Test database without stored passwords (docs/decisions.md, 2026-12-10: Databáze bez uložených hesel).
// - Administration: psql signs in as postgres with Tomáš's Windows account (SSPI); node-postgres cannot do SSPI,
//   so every admin statement goes through psql, with the SQL on stdin (never on the command line).
// - Every run: new random passwords for the two test roles, owner password and ALTCHA key, kept only in memory and
//   passed to child processes explicitly; at the end the role passwords are removed (PASSWORD NULL).
// - Before the first connection every address is checked: this computer, the fixed port, a name ending with _test.
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import pg from 'pg';
import { APP_DIR, PG } from './config.mjs';
import { databaseUrlProblem } from './env.mjs';

// Letters and digits only: safe inside SQL literals, URLs and command lines.
export function secret(length) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  return [...randomBytes(length)].map((byte) => alphabet[byte % alphabet.length]).join('');
}

export function runSecrets() {
  return {
    ownerRolePassword: secret(32),
    runtimeRolePassword: secret(32),
    ownerPassword: secret(24),
    altchaKey: randomBytes(32).toString('hex'),
  };
}

const url = (role, password) => `postgres://${role}:${password}@${PG.host}:${PG.port}/${PG.database}`;

// { test, app } addresses for this run, or throws when one fails the safety check (never expected: config is fixed).
export function databaseUrls(secrets) {
  const urls = { test: url(PG.ownerRole, secrets.ownerRolePassword), app: url(PG.runtimeRole, secrets.runtimeRolePassword) };
  for (const [name, value] of Object.entries(urls)) {
    const problem = databaseUrlProblem(`${name} database address`, value) ?? (new URL(value).port === String(PG.port) ? undefined : `${name} database address must use port ${PG.port}`);
    if (problem) throw new Error(`refused before connecting: ${problem}`);
  }
  return urls;
}

// Runs SQL as postgres through psql with Windows sign-in. Returns { ok, error }. -w: never ask for a password.
export function psqlAdmin(sql, database = 'postgres') {
  const result = spawnSync(PG.psql, ['-h', PG.host, '-p', String(PG.port), '-U', 'postgres', '-d', database, '-X', '-q', '-w', '-v', 'ON_ERROR_STOP=1', '-f', '-'], {
    input: sql,
    encoding: 'utf8',
    env: { ...process.env, PGPASSWORD: '', PGPASSFILE: 'NUL' },
  });
  if (result.error) return { ok: false, error: result.error.message };
  return result.status === 0 ? { ok: true, out: result.stdout } : { ok: false, error: (result.stderr || result.stdout).trim() };
}

const serviceRunning = () => /RUNNING/.test(spawnSync('sc.exe', ['query', PG.service], { encoding: 'utf8' }).stdout ?? '');

// Reason why the test database cannot be used (an environment problem: BLOKOVÁNO), or undefined.
export function adminProblem() {
  if (!existsSync(PG.psql)) return `PostgreSQL 18 is not installed (${PG.psql} missing): see docs/setup-postgres.md`;
  if (!serviceRunning()) return `service ${PG.service} is not running: start it (Services, or Start-Service ${PG.service} as administrator)`;
  const probe = psqlAdmin(`select 1 from pg_database where datname = '${PG.database}'`);
  if (!probe.ok) return `administrator sign-in with your Windows account failed: ${probe.error.split('\n')[0]} (docs/setup-postgres.md)`;
  const appEnv = readdirSync(APP_DIR).filter((entry) => entry.startsWith('.env'));
  if (appEnv.length > 0) return `app_src must not contain ${appEnv.join(', ')}: the app would read it instead of the suite's values`;
  return undefined;
}

function setRolePasswords(ownerRolePassword, runtimeRolePassword) {
  const value = (password) => (password === null ? 'null' : `'${password}'`);
  return psqlAdmin(`alter role ${PG.ownerRole} password ${value(ownerRolePassword)};\nalter role ${PG.runtimeRole} password ${value(runtimeRolePassword)};\n`);
}

// Runs the app's migrations, sets the owner password and installs the audit-failure hook, for this run's secrets.
async function prepareDatabase(urls, secrets) {
  // Only the test database address goes to the app's migration script, nothing else of this run.
  const migrate = spawnSync(process.execPath, ['scripts/db/migrate.mjs', '--test'], {
    cwd: APP_DIR,
    env: { ...process.env, TEST_DATABASE_URL: urls.test, DATABASE_URL: urls.test },
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  if (migrate.status !== 0) throw new Error('migrations failed');

  const pool = new pg.Pool({ connectionString: urls.test, max: 1 });
  try {
    const { setOwnerPassword } = await import(pathToFileURL(join(APP_DIR, 'scripts', 'owner-set-password.mjs')).href);
    await setOwnerPassword(pool, secrets.ownerPassword);
    await pool.query(AUDIT_FAIL_SQL);
    await pool.query('truncate qa.audit_fail_rules');
  } finally {
    await pool.end();
  }
}

// Gives fn({ urls, secrets }) a prepared database for one run and removes the role passwords afterwards, also on
// error. Returns { blocked: reason } when the database cannot be used.
export async function withTestDatabase(fn) {
  const problem = adminProblem();
  if (problem) return { blocked: problem };
  const secrets = runSecrets();
  const urls = databaseUrls(secrets);
  const issued = setRolePasswords(secrets.ownerRolePassword, secrets.runtimeRolePassword);
  if (!issued.ok) return { blocked: `could not set this run's role passwords: ${issued.error.split('\n')[0]}` };
  try {
    await prepareDatabase(urls, secrets);
    return { value: await fn({ urls, secrets }) };
  } finally {
    const revoked = setRolePasswords(null, null);
    if (!revoked.ok) console.error(`x could not remove this run's role passwords: ${revoked.error.split('\n')[0]}`);
  }
}

// An audit insert fails only when a test arms a matching rule in qa.audit_fail_rules (docs/decisions.md:
// Vyvolání chyby zápisu auditu). Runs with its owner's privileges, so the app's restricted role needs no access to qa.
const AUDIT_FAIL_SQL = `
create schema if not exists qa;
create table if not exists qa.audit_fail_rules (
  action text not null,
  entity_id text,
  customer_name_prefix text,
  check (entity_id is not null or customer_name_prefix is not null)
);
create or replace function qa.fail_audit() returns trigger
language plpgsql security definer set search_path = pg_catalog, public as $$
begin
  if exists (
    select 1 from qa.audit_fail_rules r
    where r.action = new.action
      and (r.entity_id is null or r.entity_id = new.entity_id)
      and (r.customer_name_prefix is null or exists (
        select 1 from public.bookings b
        where b.id::text = new.entity_id and starts_with(b.customer_name, r.customer_name_prefix)))
  ) then
    raise exception 'qa: forced audit_log failure for action %', new.action;
  end if;
  return new;
end $$;
drop trigger if exists qa_fail_audit on public.audit_log;
create trigger qa_fail_audit before insert on public.audit_log for each row execute function qa.fail_audit();
`;
