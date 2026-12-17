// Test database without stored passwords (docs/decisions.md, 2026-12-10: Databáze bez uložených hesel).
// - Administration: on Windows psql signs in as postgres with Tomáš's Windows account (SSPI); node-postgres cannot
//   do SSPI, so every admin statement goes through psql, with the SQL on stdin (never on the command line). On Linux
//   (GitHub Actions) the server is a throwaway container and psql takes its one-job password from PGPASSWORD.
// - Every run: new random passwords for the two test roles, owner password and ALTCHA key, kept only in memory and
//   passed to child processes explicitly; at the end the role passwords are removed (PASSWORD NULL).
// - Before the first connection every address is checked: this computer, the fixed port, exactly PG.database.
// - Every run starts from an empty database (docs/decisions.md, 2026-12-11: Testovací databáze znovu v každém běhu):
//   open connections are ended, the database is dropped and created again with the owner role, then migrations,
//   runtime privileges (the app's migrate.mjs), owner password and audit-failure hook.
// - Side database (TK-06/AK17, migrations over old data): exactly PG.sideDatabase, made on request by
//   scripts/run-services/side-db.mjs in the state after one migration of the app, dropped before and after every run.
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import pg from 'pg';
import { APP_DIR, PG } from './config.mjs';
import { databaseName, databaseUrlProblem } from './env.mjs';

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

const url = (role, password, database) => `postgres://${role}:${password}@${PG.host}:${PG.port}/${database}`;

// { test, app, side } addresses for this run, or throws when one fails the safety check (never expected: config is
// fixed). Besides the general check (this computer, a name ending with _test) the name must be exactly PG.database
// (side: exactly PG.sideDatabase): every run drops those databases, so no other one may be reached through them.
export function databaseUrls(secrets, database = PG.database, sideDatabase = PG.sideDatabase) {
  const urls = {
    test: url(PG.ownerRole, secrets.ownerRolePassword, database),
    app: url(PG.runtimeRole, secrets.runtimeRolePassword, database),
    side: url(PG.ownerRole, secrets.ownerRolePassword, sideDatabase),
  };
  for (const [name, value] of Object.entries(urls)) {
    const problem = sideDatabaseUrlProblem(value, name === 'side' ? PG.sideDatabase : PG.database, name);
    if (problem) throw new Error(`refused before connecting: ${problem}`);
  }
  return urls;
}

// Problem with one address of this run, or undefined: this computer, the fixed port, exactly the expected database.
export function sideDatabaseUrlProblem(value, expected = PG.sideDatabase, name = 'side') {
  return (
    databaseUrlProblem(`${name} database address`, value) ??
    (new URL(value).port === String(PG.port) ? undefined : `${name} database address must use port ${PG.port}`) ??
    (databaseName(value) === expected ? undefined : `${name} database address must point to ${expected} (got "${databaseName(value)}")`)
  );
}

// SQL that ends open connections to the test database, drops it and creates it again, empty, owned by the owner role.
// Throws for any name other than exactly PG.database or PG.sideDatabase (a typo, another _test database, a
// production name). WITH (FORCE) ends the other sessions first (PostgreSQL 13+); psql sends each statement on its
// own, so DROP and CREATE DATABASE do not run inside a transaction block.
export function recreateDatabaseSql(database = PG.database) {
  return `${dropDatabaseSql(database)}create database ${database} owner ${PG.ownerRole};\n`;
}

// SQL that ends open connections to one of the two databases of the suite and drops it; refuses any other name.
export function dropDatabaseSql(database) {
  if (![PG.database, PG.sideDatabase].includes(database) || !/^[a-z0-9_]+_test$/.test(database)) {
    throw new Error(`refused to drop database "${database}": only ${PG.database} and ${PG.sideDatabase} are recreated`);
  }
  return `drop database if exists ${database} with (force);\n`;
}

// Drops the side database through psql (administrator); { ok, error }.
export const dropSideDatabase = () => psqlAdmin(dropDatabaseSql(PG.sideDatabase));

function recreateDatabase() {
  const result = psqlAdmin(recreateDatabaseSql());
  if (!result.ok) throw new Error(`could not recreate database ${PG.database}: ${result.error.split('\n')[0]}`);
}

// Environment of the administrator's psql. Windows: sign-in with the Windows account, so no password and no password
// file. Elsewhere (GitHub Actions): PGPASSWORD of the throwaway PostgreSQL container, created by the workflow for one
// job; no password file.
export function adminEnv(env = process.env, platform = process.platform) {
  return platform === 'win32' ? { ...env, PGPASSWORD: '', PGPASSFILE: 'NUL' } : { ...env, PGPASSFILE: '/dev/null' };
}

// Runs SQL as postgres through psql. Returns { ok, error }. -w: never ask for a password.
export function psqlAdmin(sql, database = 'postgres') {
  const result = spawnSync(PG.psql, ['-h', PG.host, '-p', String(PG.port), '-U', 'postgres', '-d', database, '-X', '-q', '-w', '-v', 'ON_ERROR_STOP=1', '-f', '-'], {
    input: sql,
    encoding: 'utf8',
    env: adminEnv(),
  });
  if (result.error) return { ok: false, error: result.error.message };
  return result.status === 0 ? { ok: true, out: result.stdout } : { ok: false, error: (result.stderr || result.stdout).trim() };
}

// SQL that creates the two test roles (without a password) and the test database when they are missing.
export function rolesSql() {
  return `
do $$ begin
  if not exists (select 1 from pg_roles where rolname = '${PG.ownerRole}') then create role ${PG.ownerRole} login createdb password null; end if;
  if not exists (select 1 from pg_roles where rolname = '${PG.runtimeRole}') then create role ${PG.runtimeRole} login password null; end if;
end $$;
grant ${PG.runtimeRole} to ${PG.ownerRole};
select 'create database ${PG.database} owner ${PG.ownerRole}' where not exists (select 1 from pg_database where datname = '${PG.database}')
\\gexec
`;
}

const serviceRunning = () => /RUNNING/.test(spawnSync('sc.exe', ['query', PG.service], { encoding: 'utf8' }).stdout ?? '');

// Why psql or the server cannot be used at all, or undefined. The Windows service is checked only on Windows; on
// Linux the server is a container and the sign-in probe in adminProblem shows whether it answers.
function serverProblem() {
  if (process.platform === 'win32') {
    if (!existsSync(PG.psql)) return `PostgreSQL 18 is not installed (${PG.psql} missing): see docs/setup-postgres.md`;
    if (!serviceRunning()) return `service ${PG.service} is not running: start it (Services, or Start-Service ${PG.service} as administrator)`;
    return undefined;
  }
  if (spawnSync(PG.psql, ['--version']).error) return 'psql is not installed (PostgreSQL client)';
  if (!process.env.PGPASSWORD) return 'PGPASSWORD is not set: outside Windows the administrator signs in with the password of the PostgreSQL server';
  return undefined;
}

// Reason why the test database cannot be used (an environment problem: BLOKOVÁNO), or undefined.
export function adminProblem() {
  const server = serverProblem();
  if (server) return server;
  const probe = psqlAdmin(`select 1 from pg_database where datname = '${PG.database}'`);
  if (!probe.ok) return `administrator sign-in to PostgreSQL failed: ${probe.error.split('\n')[0]} (docs/setup-postgres.md)`;
  const appEnv = readdirSync(APP_DIR).filter((entry) => entry.startsWith('.env'));
  if (appEnv.length > 0) return `app_src must not contain ${appEnv.join(', ')}: the app would read it instead of the suite's values`;
  return undefined;
}

function setRolePasswords(ownerRolePassword, runtimeRolePassword) {
  const value = (password) => (password === null ? 'null' : `'${password}'`);
  return psqlAdmin(`alter role ${PG.ownerRole} password ${value(ownerRolePassword)};\nalter role ${PG.runtimeRole} password ${value(runtimeRolePassword)};\n`);
}

// Recreates the database empty, runs the app's migrations (with the runtime role's privileges), keeps a copy of the
// fresh settings, sets the owner password and installs the audit-failure hook, for this run's secrets.
async function prepareDatabase(urls, secrets) {
  recreateDatabase();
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
    await pool.query(FRESH_SETTINGS_SQL);
    await checkRuntimeRoleSwitch(pool);
  } finally {
    await pool.end();
  }
}

// Tests use the app's account by switching the owner's connection to the runtime role inside a transaction
// (SET LOCAL ROLE; US-17/AK20, TK-04, TK-06): the owner is a member of that role (scripts/setup/pg-install.mjs).
// Checked every run, so a missing membership stops the run with its cause instead of failing those tests one by one.
export async function checkRuntimeRoleSwitch(pool) {
  const client = await pool.connect();
  try {
    await client.query('begin');
    const user = await client.query(RUNTIME_ROLE_SWITCH_SQL).then(
      () => client.query('select current_user'),
      (error) => {
        throw new Error(`the owner role ${PG.ownerRole} cannot switch to ${PG.runtimeRole} (${error.message}): run npm run db:install again`);
      },
    );
    if (user.rows[0].current_user !== PG.runtimeRole) throw new Error(`after ${RUNTIME_ROLE_SWITCH_SQL} the user is ${user.rows[0].current_user}, not ${PG.runtimeRole}`);
  } finally {
    await client.query('rollback');
    client.release();
  }
}

export const RUNTIME_ROLE_SWITCH_SQL = `set local role ${PG.runtimeRole}`;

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
    // A side database left by a run that crashed is removed first; this run's tests make their own.
    const leftover = dropSideDatabase();
    if (!leftover.ok) throw new Error(`could not drop the side database ${PG.sideDatabase}: ${leftover.error.split('\n')[0]}`);
    await prepareDatabase(urls, secrets);
    return { value: await fn({ urls, secrets }) };
  } finally {
    // Also when a test or the run failed: the side database never outlives the run.
    const dropped = dropSideDatabase();
    if (!dropped.ok) console.error(`x could not drop the side database ${PG.sideDatabase}: ${dropped.error.split('\n')[0]}`);
    const revoked = setRolePasswords(null, null);
    if (!revoked.ok) console.error(`x could not remove this run's role passwords: ${revoked.error.split('\n')[0]}`);
  }
}

// Journal of the app's migrations cut after the entry with this tag (Drizzle applies only the journal's entries).
// Throws when the tag is not in the journal: a wrong tag must never mean "all migrations".
export function journalUpTo(journal, tag) {
  const index = journal.entries.findIndex((entry) => entry.tag === tag);
  if (index < 0) throw new Error(`migration ${tag} is not in the app's journal`);
  return { ...journal, entries: journal.entries.slice(0, index + 1) };
}

// Recreates the side database empty and applies the app's migrations up to and including `tag`, with the app's own
// Drizzle and the app's own migration files (a copy of the folder whose journal ends at `tag`). Runtime privileges
// are not set: runtime-grants.sql names tables of later migrations; migrateSideDatabase sets them with the rest.
export async function resetSideDatabase(sideUrl, tag) {
  const problem = sideDatabaseUrlProblem(sideUrl);
  if (problem) throw new Error(`refused before connecting: ${problem}`);
  const source = join(APP_DIR, 'migrations');
  const journal = journalUpTo(JSON.parse(readFileSync(join(source, 'meta', '_journal.json'), 'utf8')), tag);
  const created = psqlAdmin(recreateDatabaseSql(PG.sideDatabase));
  if (!created.ok) throw new Error(`could not recreate database ${PG.sideDatabase}: ${created.error.split('\n')[0]}`);

  const folder = mkdtempSync(join(tmpdir(), 'qa-side-migrations-'));
  try {
    mkdirSync(join(folder, 'meta'));
    writeFileSync(join(folder, 'meta', '_journal.json'), JSON.stringify(journal, null, 2));
    for (const entry of journal.entries) copyFileSync(join(source, `${entry.tag}.sql`), join(folder, `${entry.tag}.sql`));
    const appRequire = createRequire(join(APP_DIR, 'package.json'));
    const { drizzle } = appRequire('drizzle-orm/node-postgres');
    const { migrate } = appRequire('drizzle-orm/node-postgres/migrator');
    const AppPool = appRequire('pg').Pool;
    const pool = new AppPool({ connectionString: sideUrl, max: 1 });
    try {
      await migrate(drizzle({ client: pool }), { migrationsFolder: folder });
    } finally {
      await pool.end();
    }
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
  return { database: PG.sideDatabase, migratedUpTo: tag };
}

// Applies the remaining migrations and the runtime privileges to the side database with the app's own migration
// script, exactly as every run prepares the test database (prepareDatabase).
export function migrateSideDatabase(sideUrl) {
  const problem = sideDatabaseUrlProblem(sideUrl);
  if (problem) throw new Error(`refused before connecting: ${problem}`);
  const migrate = spawnSync(process.execPath, ['scripts/db/migrate.mjs', '--test'], {
    cwd: APP_DIR,
    env: { ...process.env, TEST_DATABASE_URL: sideUrl, DATABASE_URL: sideUrl },
    encoding: 'utf8',
  });
  if (migrate.status !== 0) throw new Error(`migrations of ${PG.sideDatabase} failed: ${(migrate.stderr || migrate.stdout).trim().split('\n').at(-1)}`);
  return { database: PG.sideDatabase, migrated: 'all' };
}

// Settings of the fresh database (US-15/AK1: defaults "when the app starts over a fresh database"): copied right after
// the migrations, before the app server starts, and never written again by the suite. Tests change the live settings
// and restore them, so only this copy shows what a fresh database has. Only the owner role reads it (schema qa).
export const FRESH_SETTINGS_SQL = `
create table qa.fresh_weekly_schedule as table public.weekly_schedule;
create table qa.fresh_booking_rules as table public.booking_rules;
`;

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
