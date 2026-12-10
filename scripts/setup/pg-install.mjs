// Local PostgreSQL 18 for the suite, without any stored password (docs/setup-postgres.md; Tomáš 2026-12-10).
// Run by Tomáš in his own terminal. Safe to run again: it then only checks and repairs roles and database.
//
// First run:
//   1. installs PostgreSQL 18 silently (winget) with a random superuser password that lives only in this process,
//   2. as that superuser, lets the server write pg_hba.conf and pg_ident.conf: postgres signs in only with this
//      Windows account (SSPI), the two test roles only with a password (which they get only during a test run),
//   3. checks the Windows sign-in works, then removes the superuser password (PASSWORD NULL),
// every run:
//   4. creates the roles massage_app and massage_runtime (no password) and the database booking_qa_test if missing,
//   5. checks the whole chain once like a test run does (one-time role passwords, migrations), then removes them.
import { spawnSync } from 'node:child_process';
import { userInfo } from 'node:os';
import pg from 'pg';
import { PG } from '../lib/config.mjs';
import { copyToFileSql, hbaLines, identLines } from '../lib/pg-auth-files.mjs';
import { psqlAdmin, secret, withTestDatabase } from '../lib/test-db.mjs';

const PACKAGE = 'PostgreSQL.PostgreSQL.18';

const stop = (message) => {
  console.error(`x ${message}`);
  process.exit(1);
};
const serviceState = () => {
  const result = spawnSync('sc.exe', ['query', PG.service], { encoding: 'utf8' });
  if (result.status !== 0) return 'missing';
  return /RUNNING/.test(result.stdout) ? 'running' : 'stopped';
};
const waitForService = () => {
  for (let i = 0; i < 60 && serviceState() !== 'running'; i++) spawnSync('powershell', ['-NoProfile', '-Command', 'Start-Sleep -Seconds 2']);
  return serviceState() === 'running';
};

if (!process.stdin.isTTY || !process.stdout.isTTY) stop('run this in your own terminal (it installs software), not from a script or an agent');

const windowsUser = userInfo().username;
const windowsDomain = process.env.USERDOMAIN;
let ident;
try {
  ident = identLines(windowsUser, windowsDomain);
} catch (error) {
  stop(error.message);
}

if (serviceState() === 'missing') {
  const superPassword = secret(32);
  console.log('1/5 Installing PostgreSQL 18 (Windows may ask to allow changes: answer Yes). This takes a few minutes ...');
  const install = spawnSync(
    'winget',
    ['install', '--id', PACKAGE, '--exact', '--accept-package-agreements', '--accept-source-agreements',
      '--override', `--mode unattended --unattendedmodeui minimal --serverport ${PG.port} --superpassword ${superPassword}`],
    { stdio: 'inherit' },
  );
  if (install.status !== 0) stop(`winget install failed (exit ${install.status}); nothing else was changed`);
  if (!waitForService()) stop(`service ${PG.service} is not running after the installation (docs/setup-postgres.md, Když něco selže)`);
  console.log(`✔ installed, service ${PG.service} running`);

  console.log('2/5 Allowing sign-in as administrator with your Windows account only ...');
  const admin = new pg.Client({ host: PG.host, port: PG.port, user: 'postgres', password: superPassword, database: 'postgres' });
  await admin.connect();
  try {
    const hbaFile = (await admin.query('show hba_file')).rows[0].hba_file;
    const identFile = (await admin.query('show ident_file')).rows[0].ident_file;
    // The open connection stays signed in while the rules change; it is the only way in until SSPI works.
    const apply = async (identContent) => {
      await admin.query(copyToFileSql(identContent, identFile));
      await admin.query(copyToFileSql(hbaLines(), hbaFile));
      await admin.query('select pg_reload_conf()');
      const errors = (await admin.query('select line_number, error from pg_hba_file_rules where error is not null')).rows;
      const identErrors = (await admin.query('select line_number, error from pg_ident_file_mappings where error is not null')).rows;
      if (errors.length + identErrors.length > 0) return { ok: false, error: JSON.stringify([...errors, ...identErrors]) };
      return psqlAdmin('select 1');
    };
    let check = await apply(ident);
    if (!check.ok) {
      console.log(`  exact account ${windowsUser}@${windowsDomain} not accepted, trying ${windowsUser} with any domain ...`);
      check = await apply(identLines(windowsUser, null));
    }
    if (!check.ok) {
      stop(`sign-in with your Windows account (${windowsUser}) did not work: ${check.error.split('\n')[0]}. ` +
        'PostgreSQL stays installed but nobody can administer it: see docs/setup-postgres.md, Znovu od začátku');
    }
    console.log(`✔ your Windows account ${windowsUser} signs in as administrator`);

    console.log('3/5 Removing the superuser password (from now on only your Windows account) ...');
    await admin.query('alter role postgres password null');
    // Listen only on this computer from the next restart (pg_hba.conf already refuses everything else now).
    await admin.query("alter system set listen_addresses = 'localhost'");
    console.log('✔ superuser has no password');
  } finally {
    await admin.end();
  }
} else {
  console.log(`1-3/5 PostgreSQL 18 already installed (service ${PG.service}): checking and repairing only`);
  if (serviceState() !== 'running') stop(`service ${PG.service} is not running: start it (Services, or Start-Service ${PG.service} as administrator)`);
  const check = psqlAdmin('select 1');
  if (!check.ok) stop(`sign-in with your Windows account did not work: ${check.error.split('\n')[0]} (docs/setup-postgres.md, Když něco selže)`);
}

console.log(`4/5 Roles ${PG.ownerRole}, ${PG.runtimeRole} and database ${PG.database} ...`);
const roles = psqlAdmin(`
do $$ begin
  if not exists (select 1 from pg_roles where rolname = '${PG.ownerRole}') then create role ${PG.ownerRole} login createdb password null; end if;
  if not exists (select 1 from pg_roles where rolname = '${PG.runtimeRole}') then create role ${PG.runtimeRole} login password null; end if;
end $$;
grant ${PG.runtimeRole} to ${PG.ownerRole};
select 'create database ${PG.database} owner ${PG.ownerRole}' where not exists (select 1 from pg_database where datname = '${PG.database}')
\\gexec
`);
if (!roles.ok) stop(`creating roles or database failed: ${roles.error}`);
console.log('✔ roles and database exist');

console.log('5/5 Checking like a test run (one-time role passwords, the app\'s migrations) ...');
const result = await withTestDatabase(async () => true);
if (result.blocked) stop(result.blocked);
console.log('✔ test database ready; role passwords removed again');
console.log('\nDONE. No password is stored anywhere. Next: npm run approve -- --judges, then tell Claude "PostgreSQL běží".');
