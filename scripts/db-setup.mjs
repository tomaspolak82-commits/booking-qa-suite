// Prepares the _test database for the suite (plan, section 3; phase 1).
// Order: (1) check every database address BEFORE any connection, (2) the app's own migrations (db:migrate:test),
// (3) owner password, (4) the QA hook for forced audit failures (docs/decisions.md: Vyvolání chyby zápisu auditu).
// Exit codes: 0 done, 1 refused or failed, 3 BLOKOVÁNO (environment missing or database not reachable).
//
// Usage: npm run db:setup
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import pg from 'pg';
import { APP_DIR } from './lib/config.mjs';
import { databaseName, loadSuiteEnv } from './lib/env.mjs';

const RUNTIME_ROLE = 'massage_runtime';

// Runs with the privileges of its owner (the migration role), so the app's restricted role needs no access to qa.
// A rule matches by action and, when given, by entity id or by a prefix of the booking's customer name.
const AUDIT_FAIL_SQL = `
create schema if not exists qa;
create table if not exists qa.audit_fail_rules (
  action text not null,
  entity_id text,
  customer_name_prefix text,
  check (entity_id is not null or customer_name_prefix is not null)
);
create or replace function qa.fail_audit() returns trigger
language plpgsql security definer set search_path = pg_catalog, public as $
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
end $;
drop trigger if exists qa_fail_audit on public.audit_log;
create trigger qa_fail_audit before insert on public.audit_log for each row execute function qa.fail_audit();
`;

function blocked(reason) {
  console.error(`BLOKOVÁNO: ${reason}`);
  process.exit(3);
}

// (1) Safety check: nothing below runs unless every address is local and ends with _test.
const { env, blocked: isBlocked, problems } = loadSuiteEnv();
if (isBlocked) blocked(problems.join('; '));
if (problems.length > 0) {
  for (const problem of problems) console.error(`x ${problem}`);
  console.error('Refused before connecting to any database.');
  process.exit(1);
}
const testDb = databaseName(env.TEST_DATABASE_URL);
if (databaseName(env.APP_DATABASE_URL) !== testDb) {
  console.error('x APP_DATABASE_URL and TEST_DATABASE_URL must point to the same database. Refused before connecting.');
  process.exit(1);
}
if (decodeURIComponent(new URL(env.APP_DATABASE_URL).username) !== RUNTIME_ROLE) {
  console.error(`x APP_DATABASE_URL must use the restricted role ${RUNTIME_ROLE} (as in production). Refused before connecting.`);
  process.exit(1);
}
console.log(`✔ addresses checked: database ${testDb} on this computer`);

// Reachability first, so that a stopped PostgreSQL is reported as BLOKOVÁNO, not as a failed migration.
const probe = new pg.Client({ connectionString: env.TEST_DATABASE_URL });
try {
  await probe.connect();
  await probe.end();
} catch (error) {
  if (['ECONNREFUSED', 'ENOTFOUND', '3D000', '28P01', '28000'].includes(error.code)) {
    blocked(`database ${testDb} is not reachable (${error.code}): start PostgreSQL and check .env`);
  }
  throw error;
}

// (2) The app's migrations and runtime privileges, with only the test address in the child's environment.
const childEnv = { ...process.env, TEST_DATABASE_URL: env.TEST_DATABASE_URL, DATABASE_URL: env.TEST_DATABASE_URL };
const migrate = spawnSync(process.execPath, ['scripts/db/migrate.mjs', '--test'], { cwd: APP_DIR, env: childEnv, stdio: 'inherit' });
if (migrate.status !== 0) {
  console.error('x migrations failed');
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: env.TEST_DATABASE_URL, max: 1 });
try {
  const { rows } = await pool.query('select 1 from pg_roles where rolname = $1', [RUNTIME_ROLE]);
  if (rows.length !== 1) blocked(`role ${RUNTIME_ROLE} does not exist (one-time setup as postgres: app_src/scripts/db/runtime-role-test.sql)`);

  // (3) Owner password, hashed by the app's own code so the format matches its login.
  const { setOwnerPassword } = await import(pathToFileURL(join(APP_DIR, 'scripts', 'owner-set-password.mjs')).href);
  await setOwnerPassword(pool, env.OWNER_PASSWORD);
  console.log('✔ owner password set');

  // (4) QA hook: an audit insert fails only when a test arms a matching rule in qa.audit_fail_rules.
  await pool.query(AUDIT_FAIL_SQL);
  await pool.query('truncate qa.audit_fail_rules');
  console.log('✔ audit failure hook installed (no rule armed)');
} finally {
  await pool.end();
}
console.log(`✔ database ${testDb} ready`);
