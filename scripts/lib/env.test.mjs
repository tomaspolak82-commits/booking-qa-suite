// Unit tests of the database address check: run with `npm run test:scripts`.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { databaseUrlProblem } from './env.mjs';

const ok = (url) => assert.equal(databaseUrlProblem('X', url), undefined, url);
const refused = (url, part) => assert.match(databaseUrlProblem('X', url) ?? 'accepted', part, url);

test('accepts a local database ending with _test', () => {
  ok('postgres://massage_app:pw@localhost:5432/booking_qa_test');
  ok('postgresql://u@127.0.0.1/booking_qa_test');
  ok('postgres://u@[::1]:5432/booking_qa_test?sslmode=disable');
});

test('refuses other database names', () => {
  refused('postgres://u@localhost/massage_booking_dev', /ends with _test/);
  refused('postgres://u@localhost/booking_test_backup', /ends with _test/);
  refused('postgres://u@localhost/', /ends with _test/);
  refused('postgres://u@localhost/a_test;drop', /ends with _test/);
});

test('refuses remote hosts', () => {
  refused('postgres://u@ep-cool-name.neon.tech/booking_qa_test', /this computer/);
  refused('postgres://u@10.0.0.5/booking_qa_test', /this computer/);
});

test('refuses address overrides in query parameters', () => {
  refused('postgres://u@localhost/booking_qa_test?host=ep.neon.tech', /\?host=/);
  refused('postgres://u@localhost/booking_qa_test?dbname=massage_booking_dev', /\?dbname=/);
  refused('postgres://u@localhost/booking_qa_test?service=prod', /\?service=/);
});

test('refuses missing or malformed values', () => {
  refused(undefined, /not set/);
  refused('', /not set/);
  refused('not a url', /valid URL/);
  refused('mysql://u@localhost/booking_qa_test', /postgres:\/\//);
});
