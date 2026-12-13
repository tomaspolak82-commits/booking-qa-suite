// Sending the requests of the operations (support/tk02-perm-op.ts) and the pages of the administration, and reporting what went wrong as readable lines
// (docs/test-cases/TK-02-opravneni-spravy.md, "Co je odmítnutí", "Odpověď na akci bez přihlášení", "Výpis a stránky bez přihlášení"). The tests assert that
// the lists are empty, so a failure shows what was found and where. Nothing here asserts.
import { ADMIN_TEXTS } from '../data/tk02';
import { type Needle, scan } from './exposure';
import type { Reply } from './tk02-http';
import { readPageShapes } from './tk02-http';
import type { Op } from './tk02-perm-op';
import type { PermEnv } from './tk02-perm-env';

// What only a page of the administration shown to the owner holds: the navigation "Správa" (as an attribute in the HTML and in the data of components).
export const NAVIGATION_MARKERS = ['aria-label="Správa"', '"aria-label":"Správa"'];

// Parts of the administration that must not be in anything given to a visitor without the right: the button "Odhlásit" and the navigation.
function administrationIn(text: string): string[] {
  const found: string[] = [];
  if (text.includes(ADMIN_TEXTS.logout)) found.push(`the button "${ADMIN_TEXTS.logout}"`);
  for (const marker of NAVIGATION_MARKERS) if (text.includes(marker)) found.push(`the navigation (${marker})`);
  return found;
}

// A refused request: the answer, then the database (compared before and after by the caller).
function refusedReplyProblems(op: Op, reply: Reply): string[] {
  const problems: string[] = [];
  if (reply.status !== 200) problems.push(`HTTP ${reply.status}, expected 200`);
  if (op.shape === 'state') {
    if (reply.statusOfState() !== 'error' || reply.codeOfState() !== ADMIN_TEXTS.notLoggedInCode) {
      problems.push(`the state is ${reply.statusOfState()}/${reply.codeOfState()}, expected error/${ADMIN_TEXTS.notLoggedInCode}`);
    }
    if (reply.forbiddenKeys().length > 0) problems.push(`the answer has the keys ${reply.forbiddenKeys().join(', ')}`);
    if (reply.redirectTarget() !== undefined) problems.push(`the answer redirects to ${reply.redirectTarget()}`);
    if (reply.setsSessionCookie()) problems.push('the answer sets a session cookie');
  } else {
    // The redrawn page: the heading of the page only; the administration itself and the form of the login are not in it (docs, TC-02-64).
    if (!reply.text.includes(ADMIN_TEXTS.pageHeading)) problems.push(`the redrawn page has no heading "${ADMIN_TEXTS.pageHeading}" (an empty answer does not count)`);
    for (const found of administrationIn(reply.text)) problems.push(`the answer holds ${found}`);
  }
  for (const secret of op.secrets) if (reply.text.includes(secret)) problems.push(`the answer holds "${secret}"`);
  return problems;
}

// Every operation sent without the right to (`cookie` is the whole Cookie header, or null for none): the answer is a refusal and neither the target nor the
// audit changed. The target is read right before and right after each request (one worker, so the whole count of audit rows is the test's own).
export async function refusalProblems(env: PermEnv, ops: Op[], cookie: string | null): Promise<string[]> {
  const problems: string[] = [];
  for (const op of ops) {
    const before = await op.readTarget();
    const auditBefore = await env.tk02.auditCount();
    const reply = await op.refused.withCookieHeader(cookie).send(env.playwright);
    const after = await op.readTarget();
    const auditAfter = await env.tk02.auditCount();
    for (const problem of refusedReplyProblems(op, reply)) problems.push(`${op.name}: ${problem}`);
    if (after !== before) problems.push(`${op.name}: the target changed\n  before: ${before}\n  after:  ${after}`);
    if (auditAfter !== auditBefore) problems.push(`${op.name}: the audit has ${auditAfter - auditBefore} new row(s)`);
  }
  return problems;
}

// The control branch: the working copy aimed at another record, sent with the valid session, is accepted. It runs after the refused ones were
// compared, so a legitimate write does not blur their comparison.
export async function controlProblems(env: PermEnv, ops: Op[]): Promise<string[]> {
  const problems: string[] = [];
  for (const op of ops) {
    const copy = await op.control(env.playwright, env.valid);
    const before = await op.readControl();
    const reply = await copy.withCookieHeader(env.valid).send(env.playwright);
    const after = await op.readControl();
    const outcome = op.outcome;
    const found: string[] = [];
    if (reply.status !== 200) found.push(`HTTP ${reply.status}, expected 200`);
    if (outcome.kind === 'state') {
      if (reply.statusOfState() !== outcome.status) found.push(`the state is ${reply.statusOfState()}/${reply.codeOfState()}, expected ${outcome.status}`);
      const affected = reply.state()?.affected;
      if (outcome.affectedCount !== undefined && (!Array.isArray(affected) || affected.length !== outcome.affectedCount)) {
        found.push(`the list of affected bookings is ${JSON.stringify(affected)}, expected ${outcome.affectedCount} of the bookings of the test`);
      }
    } else if (outcome.kind === 'redirect') {
      const target = reply.redirectTarget();
      if (target === undefined || !outcome.to.test(target)) found.push(`the answer redirects to ${target}, expected ${outcome.to}`);
    } else if (administrationIn(reply.text).length < 2) {
      found.push('the answer is not the redrawn administration of the owner');
    }
    if ((after !== before) !== outcome.changes) found.push(outcome.changes ? 'the control record did not change' : 'the control record changed');
    for (const problem of found) problems.push(`${op.name} (control): ${problem}`);
  }
  return problems;
}

// A copy with invalid values: without a login it gets the error about the login (the sender learns nothing of the rules of the form), with the valid
// session the error of the values; the database does not change either way (the invalid values are not applied).
export async function invalidCopyProblems(env: PermEnv, ops: Op[]): Promise<string[]> {
  const problems: string[] = [];
  for (const op of ops) {
    if (op.invalid === undefined) {
      problems.push(`${op.name}: BLOKOVÁNO: the operation has no copy with invalid values`);
      continue;
    }
    const before = await op.readTarget();
    const refused = await op.invalid.copy.withCookieHeader(null).send(env.playwright);
    const checked = await op.invalid.copy.withCookieHeader(env.valid).send(env.playwright);
    if (refused.codeOfState() !== ADMIN_TEXTS.notLoggedInCode) problems.push(`${op.name}: without a login the code is ${refused.codeOfState()}, expected ${ADMIN_TEXTS.notLoggedInCode}`);
    if (checked.codeOfState() !== op.invalid.code) problems.push(`${op.name}: with a login the code is ${checked.codeOfState()}, expected ${op.invalid.code}`);
    if ((await op.readTarget()) !== before) problems.push(`${op.name}: the invalid values changed the target`);
  }
  return problems;
}

// --- pages ---

export type PageToRead = { name: string; path: string };

// What every page must hold for the owner: the navigation, in the HTML and in the data of components.
function lacksNavigation(text: string): boolean {
  return !NAVIGATION_MARKERS.some((marker) => text.includes(marker));
}

// Pages read without the right to (`cookie` as above, null for none): HTTP 200, the form of the login in the HTML, no administration and none of
// the values of the test in the HTML, in the data for React inside it and in the data of components (header RSC: 1).
export async function pageRefusalProblems(env: PermEnv, pages: PageToRead[], needles: Needle[], cookie: string | null): Promise<string[]> {
  const problems: string[] = [];
  for (const page of pages) {
    const shapes = await readPageShapes(env.playwright, new URL(page.path, env.appUrl).toString(), { address: env.address, cookie: cookie ?? undefined });
    const contents = [
      { name: `${page.name}: HTML`, text: shapes.html.text },
      { name: `${page.name}: data for React`, text: shapes.react },
      { name: `${page.name}: data of components`, text: shapes.rsc.text },
    ];
    for (const reply of [shapes.html, shapes.rsc]) if (reply.status !== 200) problems.push(`${page.name}: HTTP ${reply.status}, expected 200`);
    if (!shapes.html.text.includes(ADMIN_TEXTS.loginHeading)) problems.push(`${page.name}: the HTML has no heading "${ADMIN_TEXTS.loginHeading}"`);
    for (const content of contents) for (const found of administrationIn(content.text)) problems.push(`${content.name} holds ${found}`);
    problems.push(...scan(contents, needles));
  }
  return problems;
}

// Control: the same pages with the valid session show the administration and the value of the page (a marker found in the HTML).
export async function pageControlProblems(env: PermEnv, pages: (PageToRead & { markers: Needle[] })[]): Promise<string[]> {
  const problems: string[] = [];
  for (const page of pages) {
    const shapes = await readPageShapes(env.playwright, new URL(page.path, env.appUrl).toString(), { address: env.address, cookie: env.valid });
    for (const reply of [shapes.html, shapes.rsc]) if (reply.status !== 200) problems.push(`${page.name} (control): HTTP ${reply.status}, expected 200`);
    if (lacksNavigation(shapes.html.text)) problems.push(`${page.name} (control): the HTML has no navigation of the administration`);
    if (lacksNavigation(shapes.rsc.text)) problems.push(`${page.name} (control): the data of components have no navigation of the administration`);
    for (const marker of page.markers) {
      if (marker.find(shapes.html.text) < 0 && marker.find(shapes.rsc.text) < 0) problems.push(`${page.name} (control): "${marker.what}" is nowhere (a search for it proves nothing)`);
    }
  }
  return problems;
}
