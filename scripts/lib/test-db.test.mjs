// Unit tests of the password-free database setup: run with `npm run test:scripts`.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { copyToFileSql, hbaLines, identLines } from './pg-auth-files.mjs';
import { databaseUrls, recreateDatabaseSql, runSecrets, secret } from './test-db.mjs';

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
