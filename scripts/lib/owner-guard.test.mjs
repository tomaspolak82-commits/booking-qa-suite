// Unit tests of the TK-02/AK5 check (gate, part 2): run with `npm run test:scripts`. No database.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { checkActionSources, checkModuleSource, checkOwnerGuard, readHttpActions, valueExports, parseModule } from './owner-guard.mjs';

const LISTS = { owner: ['cancel'], public: ['offer'] };
const IMPORT = 'import "server-only";\nimport { requireOwner } from "@/modules/auth";\nimport type { Tx } from "@/db";\n';
const OFFER = 'export async function offer(): Promise<number> { return 1; }\n';
const CANCEL = 'export async function cancel(token: string | undefined) {\n  const owner = await requireOwner(token);\n  if (!owner.ok) return owner;\n  return 1;\n}\n';
const problemsOf = (source, lists = LISTS) => checkModuleSource(source, 'api.ts', lists).problems;

test('a module with every export classified and the guard called passes; the report gives lists and guard lines', () => {
  const result = checkModuleSource(`${IMPORT}${OFFER}${CANCEL}export type Shown = { id: string };\nexport interface Hidden { a: 1 }\n`, 'api.ts', LISTS);
  assert.deepEqual(result.problems, []);
  assert.deepEqual(result.exports, [
    { name: 'offer', line: 4, list: 'public', guardLines: [] },
    { name: 'cancel', line: 5, list: 'owner', guardLines: [6] },
  ]);
});

test('a new export in neither list fails, even when it calls the guard', () => {
  const extra = 'export async function purge(token: string) { await requireOwner(token); }\n';
  const problems = problemsOf(`${IMPORT}${OFFER}${CANCEL}${extra}`);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /^api\.ts:10 purge is exported but in neither list/);
});

test('an owner operation without the guard fails', () => {
  const noGuard = 'export async function cancel(token: string | undefined) {\n  return token ? 1 : 0;\n}\n';
  assert.deepEqual(problemsOf(`${IMPORT}${OFFER}${noGuard}`), ['api.ts:5 cancel does not call requireOwner imported from @/modules/auth']);
});

test('a renamed import counts by its binding, and so does a namespace import', () => {
  const renamed = 'import { requireOwner as mustBeOwner } from "@/modules/auth";\n' + OFFER + CANCEL.replace('requireOwner(', 'mustBeOwner(');
  assert.deepEqual(problemsOf(renamed), []);
  const namespace = 'import * as auth from "@/modules/auth";\n' + OFFER + CANCEL.replace('requireOwner(', 'auth.requireOwner(');
  assert.deepEqual(problemsOf(namespace), []);
});

test('a local function with the same name does not count, at module level or inside the operation', () => {
  const local = 'async function requireOwner(token: unknown) { return { ok: true }; }\n' + OFFER + CANCEL;
  assert.deepEqual(problemsOf(local), ['api.ts:3 cancel does not call requireOwner imported from @/modules/auth']);
  const importedThenShadowed = `${IMPORT}${OFFER}export async function cancel(token: string) {\n  const requireOwner = async (_t: string) => ({ ok: true });\n  await requireOwner(token);\n}\n`;
  assert.deepEqual(problemsOf(importedThenShadowed), ['api.ts:5 cancel does not call requireOwner from @/modules/auth: requireOwner is declared inside it']);
  const fromElsewhere = 'import { requireOwner } from "@/modules/other";\n' + OFFER + CANCEL;
  assert.match(problemsOf(fromElsewhere)[0], /cancel does not call requireOwner imported from @\/modules\/auth/);
  const typeOnly = 'import type { requireOwner } from "@/modules/auth";\n' + OFFER + CANCEL;
  assert.match(problemsOf(typeOnly)[0], /cancel does not call requireOwner/);
});

test('export * and export * as fail; re-exported owner operations cannot be checked', () => {
  assert.match(problemsOf(`${IMPORT}${OFFER}${CANCEL}export * from "./domain";\n`)[0], /^api\.ts:10 export \* from "\.\/domain" is not allowed/);
  assert.match(problemsOf(`${IMPORT}${OFFER}${CANCEL}export * as d from "./domain";\n`)[0], /export \* as d from "\.\/domain" is not allowed/);
  assert.deepEqual(problemsOf(`${IMPORT}${OFFER}export { cancel } from "./elsewhere";\n`), [
    'api.ts:5 cancel is re-exported from another file; its body is not here, so the guard cannot be checked',
  ]);
});

test('renamed local exports, default exports, overloads and objects with methods are value exports', () => {
  const source = `${IMPORT}function inner(token: string) { return requireOwner(token); }\nexport { inner as cancel, type Tx };\n`
    + 'export function offer(a: string): number;\nexport function offer(a: unknown) { return 1; }\n'
    + 'export const ops = { async run(t: string) { await requireOwner(t); } };\nexport default 5;\nexport declare const d: number;\n';
  const { exports, problems } = valueExports(parseModule(source, 'api.ts'));
  assert.deepEqual(problems, []);
  assert.deepEqual(exports.map((e) => e.name), ['cancel', 'offer', 'ops', 'default']);
  assert.deepEqual(checkModuleSource(source, 'api.ts', { owner: ['cancel', 'ops'], public: ['offer', 'default'] }).problems, []);
  const objectWithoutGuard = source.replace('await requireOwner(t);', 'return t;');
  assert.match(checkModuleSource(objectWithoutGuard, 'api.ts', { owner: ['cancel', 'ops'], public: ['offer', 'default'] }).problems[0], /ops method run does not call requireOwner/);
});

test('a listed function that is not exported fails, and so does a name in both lists', () => {
  assert.deepEqual(problemsOf(`${IMPORT}${OFFER}`), ['api.ts: cancel is listed but not exported (a removed export must leave the list too)']);
  assert.match(problemsOf(`${IMPORT}${OFFER}${CANCEL}`, { owner: ['cancel'], public: ['offer', 'cancel'] })[0], /cancel is in both lists/);
});

test('the HTTP tests action list is read only as an array of string literals', () => {
  assert.deepEqual(readHttpActions("export const TK02_HTTP_ACTIONS = ['aAction', 'bAction'] as const;\n"), ['aAction', 'bAction']);
  assert.throws(() => readHttpActions("const x = 'c';\nexport const TK02_HTTP_ACTIONS = ['aAction', x];\n"), /only string literals/);
  assert.throws(() => readHttpActions("export const TK02_HTTP_ACTIONS = ['aAction', 'aAction'];\n"), /twice/);
  assert.throws(() => readHttpActions('export const OTHER = [];\n'), /no exported TK02_HTTP_ACTIONS/);
});

test('server actions: a new action without an HTTP test fails, exceptions and the list must match the exports', () => {
  const sources = {
    'admin.ts': 'export type State = { a: 1 };\nexport async function aAction() {}\nexport async function bAction() {}\n',
    'public.ts': 'import { login } from "@/modules/auth";\nexport async function loginAction() {}\n',
  };
  const exceptions = { loginAction: 'signs in' };
  assert.deepEqual(checkActionSources(sources, ['aAction', 'bAction'], exceptions).problems, []);
  assert.deepEqual(checkActionSources(sources, ['aAction'], exceptions).problems, [
    'admin.ts:3 server action bAction is not in data/tk02-http-actions.ts (no HTTP test of TK-02 covers it) and not an approved exception',
  ]);
  assert.deepEqual(checkActionSources(sources, ['aAction', 'bAction', 'goneAction'], exceptions).problems, ['data/tk02-http-actions.ts lists goneAction, which no action file exports']);
  const withDb = { ...sources, 'admin.ts': `import { db } from "@/db/client";\n${sources['admin.ts']}` };
  assert.match(checkActionSources(withDb, ['aAction', 'bAction'], exceptions).problems[0], /admin\.ts:1 imports @\/db\/client directly/);
});

// A small app and suite on disk: the whole check, as the gate calls it, with its own lists.
function fixture(files) {
  const dir = mkdtempSync(join(tmpdir(), 'qa-owner-guard-'));
  for (const [path, source] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), source);
  }
  return { appDir: join(dir, 'app'), root: join(dir, 'suite'), dir };
}
const APP = {
  'app/src/modules/shop/api.ts': `${IMPORT}${OFFER}${CANCEL}`,
  'app/src/app/actions.ts': 'export async function loginAction() {}\n',
  'app/src/app/sprava/admin-actions.ts': 'export async function cancelAction() {}\n',
  'suite/data/tk02-http-actions.ts': "export const TK02_HTTP_ACTIONS = ['cancelAction'] as const;\n",
};
const OPTIONS = { lists: { shop: LISTS }, exceptions: { loginAction: 'signs in' } };

test('the whole check passes on a classified app and fails on a module without lists or a missing file', () => {
  const good = fixture(APP);
  const extraModule = fixture({ ...APP, 'app/src/modules/extra/api.ts': OFFER });
  const noList = fixture(APP);
  try {
    const result = checkOwnerGuard({ appDir: good.appDir, root: good.root, ...OPTIONS });
    assert.deepEqual(result.problems, []);
    assert.equal(result.ok, true);
    assert.deepEqual(result.modules.shop.map((e) => `${e.name}:${e.list}`), ['offer:public', 'cancel:owner']);
    const extra = checkOwnerGuard({ appDir: extraModule.appDir, root: extraModule.root, ...OPTIONS });
    assert.equal(extra.ok, false);
    assert.deepEqual(extra.problems, ['app_src/src/modules/extra/api.ts: module extra has no lists; every module\'s exports must be classified']);
    rmSync(join(noList.root, 'data', 'tk02-http-actions.ts'));
    const missing = checkOwnerGuard({ appDir: noList.appDir, root: noList.root, ...OPTIONS });
    assert.equal(missing.ok, false);
    assert.match(missing.error, /tk02-http-actions\.ts/);
  } finally {
    for (const f of [good, extraModule, noList]) rmSync(f.dir, { recursive: true, force: true });
  }
});
