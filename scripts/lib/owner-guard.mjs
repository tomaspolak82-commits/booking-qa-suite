// Check of TK-02/AK5 (gate, part 2): every value export of app_src/src/modules/*/api.ts is classified, and every
// operation that needs a signed-in owner calls requireOwner imported from @/modules/auth. A second binding compares the
// server actions (app_src/src/app/sprava/admin-actions.ts, app_src/src/app/actions.ts) with the list of actions the HTTP
// tests of TK-02 cover (data/tk02-http-actions.ts), so a new server action cannot stay without a test.
// docs/decisions.md, 2026-12-12: Zadání údržby soudců, kontrola přihlášení u nových operací (TK-02 AK5).
//
// The source is read as a syntax tree (@babel/parser), not searched as text: requireOwner counts by its import binding,
// so a renamed import passes and a local function with the same name does not. "Called as the first statement" is not
// required (AK5 does not ask for it); that the refusal works is proved by the HTTP tests of TK-02.
//
// The two lists below are judge content: only Tomáš changes them (npm run approve -- --judges). A wrong entry in
// PUBLIC (a writing operation listed as public) is something this check cannot detect by itself.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from '@babel/parser';
import { APP_DIR, ROOT } from './config.mjs';

export const AUTH_SOURCE = '@/modules/auth';
export const GUARD = 'requireOwner';

// Per module: (1) owner = operations that need a signed-in owner, (2) public = approved public or internal functions
// (internal: they take a transaction and only other modules call them). Source: the code at APP_COMMIT, label kód
// (docs/test-cases/TK-02-opravneni-spravy.md, TC-02-71).
export const MODULE_LISTS = {
  audit: {
    owner: ['listAudit'],
    public: ['recordAudit', 'recordChange'],
  },
  auth: {
    owner: [],
    public: ['login', 'requireOwner', 'logout'],
  },
  bookings: {
    owner: [
      'updateBooking', 'createManualBooking', 'addBlock', 'removeBlock', 'ownerBlocks', 'saveSchedule', 'ownerOverview',
      'confirmBooking', 'bookingDetail', 'cancelBooking', 'deleteBooking', 'cancelRange', 'deleteRange', 'bookingNames',
      'assignClient', 'clientBookings', 'clientsWithBookings',
    ],
    public: ['bookingOptions', 'createBooking'],
  },
  clients: {
    owner: ['clientChoices', 'clientList', 'clientCard', 'updateClient', 'addNote', 'updateNote', 'deleteNote', 'deleteClient'],
    public: ['createClient', 'clientExists', 'matchingClients'],
  },
  protection: {
    owner: [],
    public: ['issueChallenge', 'checkSolution', 'admitSubmission', 'recordSubmission'],
  },
  services: {
    owner: ['listAllServices', 'createService', 'updateService', 'setServiceActive', 'deleteService'],
    public: ['listActiveServices', 'getActiveService'],
  },
  settings: {
    owner: ['getOwnerSettings', 'saveRules', 'saveContact'],
    public: [
      'getAvailabilitySettings', 'listBlocks', 'listStoredBlocks', 'addBlock', 'removeBlock', 'getContactPhone',
      'checkSchedule', 'scheduleHours', 'replaceSchedule',
    ],
  },
};

// Server action files and the exports that are deliberately not in the HTTP tests' list, with the reason.
export const ACTION_FILES = ['src/app/sprava/admin-actions.ts', 'src/app/actions.ts'];
export const ACTION_EXCEPTIONS = {
  loginAction: 'signs in; covered by US-08 and TK-01, not an owner operation',
  logoutAction: 'signs out; covered by US-08, would end the session the matrix needs',
  createBookingAction: 'the public booking form of the client; covered by US-05, no sign-in by design',
};
export const HTTP_ACTIONS_FILE = 'data/tk02-http-actions.ts';
export const HTTP_ACTIONS_EXPORT = 'TK02_HTTP_ACTIONS';
// Server actions must reach the database only through the modules (TC-02-71, step 4).
const DB_IMPORT = /^@\/db(\/|$)/;

const SKIP_KEYS = new Set(['loc', 'start', 'end', 'range', 'extra', 'leadingComments', 'trailingComments', 'innerComments', 'comments', 'errors', 'tokens']);
const isNode = (value) => value !== null && typeof value === 'object' && typeof value.type === 'string';
const nameOf = (node) => (node?.type === 'StringLiteral' ? node.value : node?.name);
const lineOf = (node) => node?.loc?.start?.line ?? null;

// Visits every node below `node` (node included). visit(node, parent) returning false stops the descent into it.
function walk(node, visit, parent = null) {
  if (!isNode(node)) return;
  if (visit(node, parent) === false) return;
  for (const [key, value] of Object.entries(node)) {
    if (SKIP_KEYS.has(key)) continue;
    if (Array.isArray(value)) for (const child of value) walk(child, visit, node);
    else if (isNode(value)) walk(value, visit, node);
  }
}

// The syntax tree of a TypeScript module; throws with file and position when the source does not parse.
export function parseModule(source, file) {
  try {
    return parse(source, { sourceType: 'module', plugins: ['typescript'] });
  } catch (error) {
    throw new Error(`${file}: cannot parse (${error.message})`);
  }
}

// Names bound by a declaration pattern (const { a, b: [c] } = ..., function params).
function patternNames(pattern, out = []) {
  if (!isNode(pattern)) return out;
  switch (pattern.type) {
    case 'Identifier': out.push(pattern.name); break;
    case 'ObjectPattern': for (const p of pattern.properties) patternNames(p.type === 'RestElement' ? p.argument : p.value, out); break;
    case 'ArrayPattern': for (const e of pattern.elements) patternNames(e, out); break;
    case 'AssignmentPattern': patternNames(pattern.left, out); break;
    case 'RestElement': patternNames(pattern.argument, out); break;
    case 'TSParameterProperty': patternNames(pattern.parameter, out); break;
    default: break;
  }
  return out;
}

// Every name declared anywhere inside `node` (variables, functions, classes, parameters, catch parameters).
// Used conservatively: a guard name declared anywhere inside an operation means its calls are not counted.
export function declaredNames(node) {
  const names = new Set();
  walk(node, (n) => {
    if (n.type === 'VariableDeclarator') patternNames(n.id).forEach((x) => names.add(x));
    if (['FunctionDeclaration', 'FunctionExpression', 'ClassDeclaration', 'ClassExpression', 'TSEnumDeclaration'].includes(n.type) && n.id) names.add(n.id.name);
    if (['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression', 'ObjectMethod', 'ClassMethod', 'ClassPrivateMethod'].includes(n.type)) {
      for (const p of n.params) patternNames(p).forEach((x) => names.add(x));
    }
    if (n.type === 'CatchClause' && n.param) patternNames(n.param).forEach((x) => names.add(x));
  });
  return names;
}

// How this module can call the guard: local names of `import { requireOwner [as x] } from '@/modules/auth'` and of
// `import * as ns from '@/modules/auth'`. A top-level declaration with the same local name cancels the binding.
export function guardBinding(ast) {
  const named = new Set();
  const namespaces = new Set();
  const topLevel = new Set();
  for (const statement of ast.program.body) {
    if (statement.type === 'ImportDeclaration') {
      if (statement.source.value !== AUTH_SOURCE || statement.importKind === 'type') continue;
      for (const s of statement.specifiers) {
        if (s.type === 'ImportSpecifier' && s.importKind !== 'type' && nameOf(s.imported) === GUARD) named.add(s.local.name);
        if (s.type === 'ImportNamespaceSpecifier') namespaces.add(s.local.name);
      }
      continue;
    }
    const declaration = statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportDefaultDeclaration' ? statement.declaration : statement;
    if (!isNode(declaration)) continue;
    if (declaration.type === 'VariableDeclaration') for (const d of declaration.declarations) patternNames(d.id).forEach((x) => topLevel.add(x));
    else if (declaration.id?.name) topLevel.add(declaration.id.name);
  }
  for (const name of topLevel) {
    named.delete(name);
    namespaces.delete(name);
  }
  return { named, namespaces };
}

// Lines of the guard calls inside `node` that resolve to the import binding. Returns { lines, shadowed }.
export function guardCalls(node, binding) {
  const declared = declaredNames(node);
  const named = [...binding.named].filter((n) => !declared.has(n));
  const namespaces = [...binding.namespaces].filter((n) => !declared.has(n));
  const shadowed = [...binding.named, ...binding.namespaces].filter((n) => declared.has(n));
  const lines = [];
  walk(node, (n) => {
    if (n.type !== 'CallExpression' && n.type !== 'OptionalCallExpression') return;
    const callee = n.callee;
    if (callee.type === 'Identifier' && named.includes(callee.name)) lines.push(lineOf(n));
    if ((callee.type === 'MemberExpression' || callee.type === 'OptionalMemberExpression') && callee.object.type === 'Identifier' && namespaces.includes(callee.object.name)) {
      const property = callee.computed ? (callee.property.type === 'StringLiteral' ? callee.property.value : null) : callee.property.name;
      if (property === GUARD) lines.push(lineOf(n));
    }
  });
  return { lines, shadowed };
}

// Top-level declarations by name: what a local `export { name }` points to.
function topLevelDeclarations(ast) {
  const out = new Map();
  for (const statement of ast.program.body) {
    const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement;
    if (!isNode(declaration)) continue;
    if (declaration.type === 'VariableDeclaration') {
      for (const d of declaration.declarations) if (d.id.type === 'Identifier') out.set(d.id.name, { body: d.init, line: lineOf(d) });
    } else if (declaration.type === 'FunctionDeclaration' || declaration.type === 'ClassDeclaration' || declaration.type === 'TSEnumDeclaration') {
      if (declaration.id) out.set(declaration.id.name, { body: declaration, line: lineOf(declaration) });
    }
  }
  return out;
}

// Value exports of a module. Returns { exports: [{ name, line, body }], problems: [{ line, text }] }.
// body: the node whose code runs for the export (function, arrow, object, class), or null for a re-export from another
// file. Type-only exports (type, interface, `export type {}`, `declare`) are left out.
export function valueExports(ast) {
  const exports = [];
  const problems = [];
  const locals = topLevelDeclarations(ast);
  const add = (name, line, body) => {
    if (!exports.some((e) => e.name === name)) exports.push({ name, line, body });
  };
  for (const statement of ast.program.body) {
    if (statement.type === 'ExportAllDeclaration') {
      if (statement.exportKind !== 'type') problems.push({ line: lineOf(statement), text: `export * from "${statement.source.value}" is not allowed: every export must be listed by name` });
      continue;
    }
    if (statement.type === 'ExportDefaultDeclaration') {
      add('default', lineOf(statement), statement.declaration);
      continue;
    }
    if (statement.type === 'TSExportAssignment' || statement.type === 'TSNamespaceExportDeclaration') {
      problems.push({ line: lineOf(statement), text: `${statement.type} is not a supported export form` });
      continue;
    }
    if (statement.type !== 'ExportNamedDeclaration' || statement.exportKind === 'type') continue;
    const declaration = statement.declaration;
    if (declaration) {
      if (declaration.declare) continue;
      switch (declaration.type) {
        case 'FunctionDeclaration':
        case 'ClassDeclaration':
        case 'TSEnumDeclaration':
          add(declaration.id.name, lineOf(declaration), declaration);
          break;
        case 'TSDeclareFunction': // overload signature; the implementation follows under the same name
          break;
        case 'VariableDeclaration':
          for (const d of declaration.declarations) {
            for (const name of patternNames(d.id)) add(name, lineOf(d), d.id.type === 'Identifier' ? d.init : null);
          }
          break;
        case 'TSTypeAliasDeclaration':
        case 'TSInterfaceDeclaration':
          break;
        default:
          problems.push({ line: lineOf(declaration), text: `export of a ${declaration.type} is not a supported form` });
      }
      continue;
    }
    for (const s of statement.specifiers) {
      if (s.type === 'ExportNamespaceSpecifier') {
        problems.push({ line: lineOf(s), text: `export * as ${nameOf(s.exported)} from "${statement.source.value}" is not allowed: every export must be listed by name` });
        continue;
      }
      if (s.exportKind === 'type') continue;
      const name = nameOf(s.exported);
      if (statement.source) add(name, lineOf(s), null);
      else add(name, lineOf(s), locals.get(nameOf(s.local))?.body ?? null);
    }
  }
  return { exports, problems };
}

const FUNCTION_TYPES = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression', 'ObjectMethod', 'ClassMethod']);

// Where the guard must be called for one export of list (1). Returns { lines, problem }.
function guardOfExport(entry, binding) {
  const body = entry.body?.type === 'TSAsExpression' || entry.body?.type === 'TSSatisfiesExpression' ? entry.body.expression : entry.body;
  if (!body) return { lines: [], problem: 'is re-exported from another file; its body is not here, so the guard cannot be checked' };
  if (FUNCTION_TYPES.has(body.type)) {
    const { lines, shadowed } = guardCalls(body, binding);
    if (lines.length > 0) return { lines, problem: null };
    if (shadowed.length > 0) return { lines, problem: `does not call ${GUARD} from ${AUTH_SOURCE}: ${shadowed.join(', ')} is declared inside it` };
    return { lines, problem: `does not call ${GUARD} imported from ${AUTH_SOURCE}` };
  }
  if (body.type === 'ObjectExpression') {
    const methods = body.properties.filter((p) => p.type === 'ObjectMethod' || (p.type === 'ObjectProperty' && FUNCTION_TYPES.has(p.value?.type)));
    if (methods.length === 0) return { lines: [], problem: 'is an object without methods; an operation must be a function' };
    const lines = [];
    for (const m of methods) {
      const fn = m.type === 'ObjectMethod' ? m : m.value;
      const calls = guardCalls(fn, binding);
      if (calls.lines.length === 0) return { lines, problem: `method ${nameOf(m.key) ?? '(computed)'} does not call ${GUARD} imported from ${AUTH_SOURCE}` };
      lines.push(...calls.lines);
    }
    return { lines, problem: null };
  }
  return { lines: [], problem: `is a ${body.type}, not a function; the guard cannot be checked` };
}

// Checks one module's api.ts source against its lists. Returns { exports: [{ name, line, list, guardLines }], problems: [text] }.
export function checkModuleSource(source, file, lists) {
  const ast = parseModule(source, file);
  const binding = guardBinding(ast);
  const { exports, problems: exportProblems } = valueExports(ast);
  const problems = exportProblems.map((p) => `${file}:${p.line} ${p.text}`);
  const owner = new Set(lists.owner);
  const open = new Set(lists.public);
  for (const name of owner) if (open.has(name)) problems.push(`${file}: ${name} is in both lists; it must be in exactly one`);
  const report = [];
  for (const entry of exports) {
    if (owner.has(entry.name)) {
      const { lines, problem } = guardOfExport(entry, binding);
      if (problem) problems.push(`${file}:${entry.line} ${entry.name} ${problem}`);
      report.push({ name: entry.name, line: entry.line, list: 'owner', guardLines: lines });
    } else if (open.has(entry.name)) {
      report.push({ name: entry.name, line: entry.line, list: 'public', guardLines: [] });
    } else {
      problems.push(`${file}:${entry.line} ${entry.name} is exported but in neither list (owner operations, approved public functions); someone must classify it`);
      report.push({ name: entry.name, line: entry.line, list: null, guardLines: [] });
    }
  }
  const exported = new Set(exports.map((e) => e.name));
  for (const name of [...owner, ...open]) if (!exported.has(name)) problems.push(`${file}: ${name} is listed but not exported (a removed export must leave the list too)`);
  return { exports: report, problems };
}

// The HTTP tests' action list: `export const TK02_HTTP_ACTIONS = ['a', 'b'] (as const)`, string literals only.
export function readHttpActions(source, file = HTTP_ACTIONS_FILE) {
  const ast = parseModule(source, file);
  for (const statement of ast.program.body) {
    if (statement.type !== 'ExportNamedDeclaration' || statement.declaration?.type !== 'VariableDeclaration') continue;
    for (const d of statement.declaration.declarations) {
      if (d.id.type !== 'Identifier' || d.id.name !== HTTP_ACTIONS_EXPORT) continue;
      let init = d.init;
      while (init && (init.type === 'TSAsExpression' || init.type === 'TSSatisfiesExpression')) init = init.expression;
      if (init?.type !== 'ArrayExpression') throw new Error(`${file}: ${HTTP_ACTIONS_EXPORT} must be an array literal`);
      const names = init.elements.map((e) => {
        if (e?.type !== 'StringLiteral') throw new Error(`${file}:${lineOf(e ?? d)} ${HTTP_ACTIONS_EXPORT} must hold only string literals`);
        return e.value;
      });
      const duplicates = names.filter((n, i) => names.indexOf(n) !== i);
      if (duplicates.length > 0) throw new Error(`${file}: ${HTTP_ACTIONS_EXPORT} lists ${duplicates.join(', ')} twice`);
      return names;
    }
  }
  throw new Error(`${file}: no exported ${HTTP_ACTIONS_EXPORT}`);
}

// Compares the server actions' exports with the HTTP tests' list. sources: { file: source }. Returns { actions, problems }.
export function checkActionSources(sources, httpActions, exceptions = ACTION_EXCEPTIONS) {
  const problems = [];
  const actions = [];
  for (const [file, source] of Object.entries(sources)) {
    const ast = parseModule(source, file);
    const { exports, problems: exportProblems } = valueExports(ast);
    problems.push(...exportProblems.map((p) => `${file}:${p.line} ${p.text}`));
    for (const statement of ast.program.body) {
      if (statement.type === 'ImportDeclaration' && statement.importKind !== 'type' && DB_IMPORT.test(statement.source.value)) {
        problems.push(`${file}:${lineOf(statement)} imports ${statement.source.value} directly; server actions reach the database only through the modules`);
      }
    }
    for (const e of exports) actions.push({ file, name: e.name, line: e.line });
  }
  const listed = new Set(httpActions);
  for (const name of Object.keys(exceptions)) if (listed.has(name)) problems.push(`${name} is both an exception and in ${HTTP_ACTIONS_FILE}`);
  for (const a of actions) {
    if (listed.has(a.name) || a.name in exceptions) continue;
    problems.push(`${a.file}:${a.line} server action ${a.name} is not in ${HTTP_ACTIONS_FILE} (no HTTP test of TK-02 covers it) and not an approved exception`);
  }
  const exported = new Set(actions.map((a) => a.name));
  for (const name of listed) if (!exported.has(name)) problems.push(`${HTTP_ACTIONS_FILE} lists ${name}, which no action file exports`);
  for (const name of Object.keys(exceptions)) if (!exported.has(name)) problems.push(`exception ${name} is not exported any more; remove it from ACTION_EXCEPTIONS`);
  return { actions, problems };
}

// The whole check over app_src and the suite. Returns { ok, modules, actions, problems, error }; error when it cannot
// run (missing file, unparsable source), so a broken check is never green.
export function checkOwnerGuard({ appDir = APP_DIR, root = ROOT, lists = MODULE_LISTS, exceptions = ACTION_EXCEPTIONS } = {}) {
  try {
    const modulesDir = join(appDir, 'src', 'modules');
    const found = readdirSync(modulesDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && existsSync(join(modulesDir, d.name, 'api.ts')))
      .map((d) => d.name)
      .sort();
    const problems = [];
    const modules = {};
    for (const name of found) {
      const file = `app_src/src/modules/${name}/api.ts`;
      if (!lists[name]) {
        problems.push(`${file}: module ${name} has no lists; every module's exports must be classified`);
        continue;
      }
      const result = checkModuleSource(readFileSync(join(modulesDir, name, 'api.ts'), 'utf8'), file, lists[name]);
      modules[name] = result.exports;
      problems.push(...result.problems);
    }
    for (const name of Object.keys(lists)) if (!found.includes(name)) problems.push(`module ${name} is listed but app_src/src/modules/${name}/api.ts does not exist`);
    const sources = Object.fromEntries(ACTION_FILES.map((f) => [`app_src/${f}`, readFileSync(join(appDir, f), 'utf8')]));
    const httpActions = readHttpActions(readFileSync(join(root, HTTP_ACTIONS_FILE), 'utf8'));
    const actions = checkActionSources(sources, httpActions, exceptions);
    problems.push(...actions.problems);
    return { ok: problems.length === 0, modules, actions: actions.actions, httpActions, problems, error: null };
  } catch (error) {
    return { ok: false, modules: {}, actions: [], httpActions: [], problems: [], error: error.message };
  }
}
