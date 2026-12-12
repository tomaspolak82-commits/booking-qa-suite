// Unit tests of the password-free database setup: run with `npm run test:scripts`.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { APP_DIR } from './config.mjs';
import { copyToFileSql, hbaLines, identLines } from './pg-auth-files.mjs';
import {
  FRESH_SETTINGS_SQL, RUNTIME_ROLE_SWITCH_SQL, checkRuntimeRoleSwitch, databaseUrls, dropDatabaseSql, journalUpTo, recreateDatabaseSql,
  runSecrets, secret, sideDatabaseUrlProblem,
} from './test-db.mjs';

test('pg_hba: postgres only through SSPI, test roles only with a password, only from this computer', () => {
  const rules = hbaLines().filter((line) => !line.startsWith('#'));
  assert.deepEqual(rules, [
    'host  all  postgres  127.0.0.1/32  sspi  map=qa_admin',
    'host  all  postgres  ::1/128  sspi  map=qa_admin',
    'host  all  massage_app,massage_runtime  127.0.0.1/32  scram-sha-256',
    'host  all  massage_app,massage_runtime  ::1/128  scram-sha-256',
  ]);
  assert.ok(!hbaLines().join('\n').match(/\btrust\b|0\.0\.0\.0|\t|\\/), 'no trust, no remote address, no tab or backslash');
});

test('pg_ident: the Windows account, case-insensitive, no backslash', () => {
  assert.equal(identLines('PC', 'DESKTOP-7Q2.LOCAL')[1], 'qa_admin  /(?i)^PC@DESKTOP-7Q2[.]LOCAL$  postgres');
  assert.equal(identLines('PC', null)[1], 'qa_admin  /(?i)^PC@[^@]+$  postgres');
  assert.throws(() => identLines('Jan Novák', 'PC1'), /characters/);
  assert.throws(() => identLines('pc', 'a\\b'), /characters/);
  assert.throws(() => identLines('', 'PC1'), /characters/);
});

test('COPY statement keeps line order and quotes apostrophes', () => {
  const sql = copyToFileSql(["a 'b'", 'c'], 'C:/Program Files/PostgreSQL/18/data/pg_hba.conf');
  assert.equal(sql, "copy (select line from unnest(array['a ''b''', 'c']::text[]) with ordinality as t(line, n) order by n) to 'C:/Program Files/PostgreSQL/18/data/pg_hba.conf'");
});

test('run values are new every time and in a safe alphabet', () => {
  const a = runSecrets();
  const b = runSecrets();
  for (const key of Object.keys(a)) assert.notEqual(a[key], b[key], key);
  assert.match(a.ownerRolePassword, /^[A-Za-z2-9]{32}$/);
  assert.match(a.ownerPassword, /^[A-Za-z2-9]{24}$/);
  assert.match(a.altchaKey, /^[0-9a-f]{64}$/);
  assert.equal(secret(5).length, 5);
});

test('every run recreates exactly the test database, owned by the owner role, ending open connections', () => {
  assert.equal(
    recreateDatabaseSql(),
    'drop database if exists booking_qa_test with (force);\ncreate database booking_qa_test owner massage_app;\n',
  );
  // Drop comes before create, and nothing else is dropped.
  const sql = recreateDatabaseSql();
  assert.ok(sql.indexOf('drop database') < sql.indexOf('create database'));
  assert.equal(sql.match(/\bdrop\b/g).length, 1);
});

test('dropping any other database is refused, even one ending with _test', () => {
  for (const name of ['booking_qa', 'booking_qa_test2', 'other_test', 'Booking_QA_Test', 'booking_qa_test; drop database postgres', 'postgres', '']) {
    assert.throws(() => recreateDatabaseSql(name), /refused to drop database/, name);
  }
});

test('database addresses must name exactly the test database, not just any _test one', () => {
  assert.throws(() => databaseUrls(runSecrets(), 'other_test'), /must point to booking_qa_test/);
  assert.throws(() => databaseUrls(runSecrets(), 'booking_qa'), /ends with _test/);
});

test('database addresses: this computer, fixed port, the _test database, the right roles', () => {
  const urls = databaseUrls(runSecrets());
  for (const [role, value] of [['massage_app', urls.test], ['massage_runtime', urls.app]]) {
    const parsed = new URL(value);
    assert.equal(parsed.username, role);
    assert.equal(parsed.hostname, 'localhost');
    assert.equal(parsed.port, '5432');
    assert.equal(parsed.pathname, '/booking_qa_test');
  }
});

test('the side database address: owner role, this computer, fixed port, exactly the side database', () => {
  const urls = databaseUrls(runSecrets());
  const side = new URL(urls.side);
  assert.equal(side.username, 'massage_app');
  assert.equal(side.hostname, 'localhost');
  assert.equal(side.port, '5432');
  assert.equal(side.pathname, '/booking_qa_side_test');
  assert.equal(sideDatabaseUrlProblem(urls.side), undefined);
  assert.match(sideDatabaseUrlProblem(urls.test), /must point to booking_qa_side_test/);
  assert.match(sideDatabaseUrlProblem(urls.side.replace('5432', '5433')), /must use port 5432/);
  assert.match(sideDatabaseUrlProblem(urls.side.replace('localhost', 'db.example.com')), /this computer/);
  assert.throws(() => databaseUrls(runSecrets(), undefined, 'other_test'), /must point to booking_qa_side_test/);
});

test('only the test database and the side database can be dropped', () => {
  assert.equal(dropDatabaseSql('booking_qa_side_test'), 'drop database if exists booking_qa_side_test with (force);\n');
  assert.equal(recreateDatabaseSql('booking_qa_side_test'), 'drop database if exists booking_qa_side_test with (force);\ncreate database booking_qa_side_test owner massage_app;\n');
  for (const name of ['booking_qa_side', 'booking_qa_side_test2', 'postgres', '', undefined]) {
    assert.throws(() => dropDatabaseSql(name), /refused to drop database/, String(name));
  }
});

test('the journal is cut right after the wanted migration, an unknown tag is refused', () => {
  const journal = { version: '7', dialect: 'postgresql', entries: ['0000_a', '0001_b', '0002_c'].map((tag, idx) => ({ idx, tag, when: 1000 + idx })) };
  assert.deepEqual(journalUpTo(journal, '0001_b').entries.map((e) => e.tag), ['0000_a', '0001_b']);
  assert.equal(journalUpTo(journal, '0001_b').dialect, 'postgresql');
  assert.equal(journal.entries.length, 3, 'the original journal is not changed');
  assert.throws(() => journalUpTo(journal, '0003_d'), /not in the app's journal/);
  assert.throws(() => journalUpTo(journal, ''), /not in the app's journal/);
});

test('the app journal has the migration TK-06/AK17 starts from, followed by the one that removes personal data', () => {
  const journal = JSON.parse(readFileSync(join(APP_DIR, 'migrations', 'meta', '_journal.json'), 'utf8'));
  const cut = journalUpTo(journal, '0013_phase6-cancel-source-version');
  assert.equal(journal.entries[cut.entries.length].tag, '0014_phase6-audit-personal-data');
});

test('the fresh settings are copied into the qa schema: the weekly schedule and the booking rules, nothing else', () => {
  const statements = FRESH_SETTINGS_SQL.trim().split('\n');
  assert.deepEqual(statements, [
    'create table qa.fresh_weekly_schedule as table public.weekly_schedule;',
    'create table qa.fresh_booking_rules as table public.booking_rules;',
  ]);
});

test('tests use the app account by switching to the runtime role only inside a transaction', () => {
  assert.equal(RUNTIME_ROLE_SWITCH_SQL, 'set local role massage_runtime');
});

// A pool with one client that answers queries from a table of answers (an Error is thrown as the database would).
function fakePool(answers) {
  const sent = [];
  const client = {
    query: async (sql) => {
      sent.push(sql);
      const answer = answers[sql];
      if (answer instanceof Error) throw answer;
      return answer ?? { rows: [] };
    },
    release: () => sent.push('<release>'),
  };
  return { sent, pool: { connect: async () => client } };
}

test('a run stops with the cause when the owner cannot switch to the runtime role, and the transaction is rolled back', async () => {
  const ok = fakePool({ 'select current_user': { rows: [{ current_user: 'massage_runtime' }] } });
  await checkRuntimeRoleSwitch(ok.pool);
  assert.deepEqual(ok.sent, ['begin', 'set local role massage_runtime', 'select current_user', 'rollback', '<release>']);

  const refused = fakePool({ 'set local role massage_runtime': new Error('permission denied to set role "massage_runtime"') });
  await assert.rejects(checkRuntimeRoleSwitch(refused.pool), /massage_app cannot switch to massage_runtime \(permission denied.*db:install/);
  assert.deepEqual(refused.sent.slice(-2), ['rollback', '<release>']);

  const wrong = fakePool({ 'select current_user': { rows: [{ current_user: 'massage_app' }] } });
  await assert.rejects(checkRuntimeRoleSwitch(wrong.pool), /the user is massage_app, not massage_runtime/);
});
