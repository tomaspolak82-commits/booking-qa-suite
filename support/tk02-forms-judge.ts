// The judging of a copy of a form request in the batch "Ochrana formulářů" of TK-02 (docs/test-cases/TK-02-ochrana-formularu.md,
// "Pro automatizaci", "Odmítnutí, tři podoby"): what an answer that refuses may look like, what an answer that carries out the action
// looks like (the control branch), and the reading of the database right before and right after a request. Nothing here is a locator.
// The functions return the list of problems found; the test states `expect(problems).toEqual([])` itself.
import { ADMIN_TEXTS } from '../data/tk02';
import type { Copy, Playwright, Reply } from './tk02-http';
import type { Tk02Db } from './tk02-records';

// Who refused: Next.js before the action ran (HTTP 500), or the application (`isFromThisSite`, HTTP 200).
export type Layer = 'framework' | 'application';
// An action with a state (booking, login, owner's forms) answers { status: "error", code: "FOREIGN_REQUEST" } when the application
// refuses; an action without a state (logout, confirmation in the overview) answers HTTP 200 and does nothing.
export type Shape = 'with state' | 'stateless';

export type RefusalRules = {
  shape: Shape;
  // false for a request without the header Origin: the framework lets it through, so only the application may refuse it (HTTP 200).
  frameworkAllowed: boolean;
  // Values of the database the answer must not carry (what the sender did not send himself).
  hidden?: string[];
};

export type Verdict = { layer: Layer | undefined; problems: string[] };

// The answer alone: its status, its state and what a successful action would have left in it.
export function judgeRefusal(reply: Reply, rules: RefusalRules): Verdict {
  const problems: string[] = [];
  let layer: Layer | undefined;
  if (reply.status === 500) {
    layer = 'framework';
    if (!rules.frameworkAllowed) problems.push('HTTP 500: the framework refuses a foreign Origin, but a request without Origin it lets through, so the application had to refuse it with HTTP 200');
  } else if (reply.status === 200) {
    layer = 'application';
    if (rules.shape === 'with state') {
      if (reply.statusOfState() !== 'error' || reply.codeOfState() !== ADMIN_TEXTS.foreignRequestCode) {
        layer = undefined;
        problems.push(`HTTP 200, but the state is ${JSON.stringify(reply.state() ?? null)}, not an error with the code ${ADMIN_TEXTS.foreignRequestCode}`);
      }
    }
  } else {
    problems.push(`HTTP ${reply.status}: a refusal is HTTP 500 (the framework) or HTTP 200 (the application), nothing else`);
  }
  if (reply.redirectTarget() !== undefined) problems.push(`the answer redirects to ${reply.redirectTarget()}`);
  if (reply.setsSessionCookie() || reply.clearsSessionCookie()) problems.push(`the answer touches the session cookie: ${reply.setCookieLines().join(' | ')}`);
  for (const marker of ['"status":"saved"', '"status":"confirm"']) {
    if (reply.text.includes(marker)) problems.push(`the answer carries ${marker}`);
  }
  const keys = reply.forbiddenKeys();
  if (keys.length > 0) problems.push(`the state carries data of the owner under the keys ${keys.join(', ')}`);
  return { layer, problems };
}

// What the control branch (the same copy with the Origin of the site) must give.
export type Effect = { kind: 'saved' } | { kind: 'confirm' } | { kind: 'redirect'; to: string } | { kind: 'done' };

// HTTP 200 and the answer of the action; an answer with another code or status is a failure of the test (docs, "Kontrolní větev").
export function judgeControl(reply: Reply, effect: Effect): string[] {
  const problems: string[] = [];
  if (reply.status !== 200) {
    problems.push(`HTTP ${reply.status}, expected 200`);
    return problems;
  }
  if (reply.codeOfState() !== undefined) problems.push(`the answer is the error ${reply.codeOfState()}`);
  if (effect.kind === 'saved' && reply.statusOfState() !== 'saved') problems.push(`the state is ${JSON.stringify(reply.state() ?? null)}, expected "saved"`);
  if (effect.kind === 'confirm' && reply.statusOfState() !== 'confirm') problems.push(`the state is ${JSON.stringify(reply.state() ?? null)}, expected "confirm"`);
  if (effect.kind === 'redirect' && reply.redirectTarget() !== effect.to) problems.push(`redirect to ${reply.redirectTarget() ?? 'nowhere'}, expected ${effect.to}`);
  if (effect.kind === 'done' && reply.redirectTarget() !== undefined) problems.push(`the answer redirects to ${reply.redirectTarget()}, the action has none`);
  return problems;
}

// One request with the state of its target and the number of audit rows read right before and right after it.
export type Sent = { reply: Reply; before: string; after: string; auditBefore: number; auditAfter: number };

export class Probe {
  constructor(
    private readonly playwright: Playwright,
    private readonly db: Tk02Db,
  ) {}

  // `target` reads the whole state of what the request aims at (as text); it is called before and after the request.
  async send(copy: Copy, target: () => Promise<string>): Promise<Sent> {
    const before = await target();
    const auditBefore = await this.db.auditCount();
    const reply = await copy.send(this.playwright);
    const after = await target();
    const auditAfter = await this.db.auditCount();
    return { reply, before, after, auditBefore, auditAfter };
  }
}

// A refusal as a whole: the answer, the target unchanged, no audit row, and none of the hidden values in the answer.
export function refusal(sent: Sent, rules: RefusalRules): Verdict {
  const verdict = judgeRefusal(sent.reply, rules);
  const problems = [...verdict.problems];
  if (sent.before !== sent.after) problems.push(`the target changed:\n  before ${sent.before}\n  after  ${sent.after}`);
  if (sent.auditBefore !== sent.auditAfter) problems.push(`the audit log has ${sent.auditAfter} rows after the request, ${sent.auditBefore} before`);
  for (const value of rules.hidden ?? []) {
    if (sent.reply.text.includes(value)) problems.push(`the answer carries the value "${value}" from the database`);
  }
  return { layer: verdict.layer, problems };
}

// The version of a row read as text by Tk02Db (to_jsonb of the row), for a copy that must carry the version of its target.
export function versionOf(rowText: string): string {
  const row: unknown = JSON.parse(rowText);
  if (typeof row !== 'object' || row === null || !('version' in row)) throw new Error(`BLOKOVÁNO: the row has no version: ${rowText}`);
  return String((row as { version: unknown }).version);
}

// The value of a column of a row read as text by Tk02Db.
export function columnOf(rowText: string, column: string): string {
  const row: unknown = JSON.parse(rowText);
  if (typeof row !== 'object' || row === null || !(column in row)) throw new Error(`BLOKOVÁNO: the row has no column ${column}: ${rowText}`);
  return String((row as Record<string, unknown>)[column]);
}
