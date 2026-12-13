// TK-02 form protection: the same target, cookie and payload are used for refusal and control.
// Existing permission helpers prepare browser captures; none of those shared helpers is changed.
import type pg from 'pg';
import type { PermEnv } from './tk02-perm-env';
import type { Op } from './tk02-perm-op';
import { fingerprintOf } from './tk02-perm-op';
import { Probe, refusal } from './tk02-forms-judge';
import type { Copy, Reply } from './tk02-http';
import { effectProblems } from './tk02-origin-effects';

export type OriginMode = 'null' | 'missing' | 'own' | 'foreign';

export function withOrigin(copy: Copy, mode: OriginMode): Copy {
  if (mode === 'missing') return copy.withoutHeader('origin');
  return copy.withOrigin(mode === 'own' ? copy.ownOrigin : mode === 'null' ? 'null' : 'https://evil.example');
}

// Whole sessions and own attempts/submissions, not merely their counts. Never returned as an attachment.
export async function securityState(db: pg.Pool, address: string): Promise<string> {
  const result = await db.query(`select jsonb_build_object(
    'sessions', (select coalesce(jsonb_agg(to_jsonb(s) order by token_hash), '[]'::jsonb) from sessions s),
    'attempts', (select coalesce(jsonb_agg(to_jsonb(a) order by to_jsonb(a)::text), '[]'::jsonb) from login_attempts a where client_key = $1),
    'submissions', (select coalesce(jsonb_agg(to_jsonb(b) order by to_jsonb(b)::text), '[]'::jsonb) from booking_submissions b where client_key = $1),
    'cards', (select count(*) from clients))::text as state`, [address]);
  return result.rows[0].state;
}

export type MatrixEvidence = { operation: string; phase: string; mode: OriginMode; layer?: string; http: number; body: string; redirect?: string };

// A writing phase must carry a fingerprint obtained for this target, never the sample's fingerprint.
export async function targetFingerprint(env: PermEnv, first: Op, second: Op): Promise<Op> {
  const probe = new Probe(env.playwright, env.tk02);
  const sent = await probe.send(first.refused.withCookieHeader(env.valid).withOrigin(first.refused.ownOrigin), first.readTarget);
  if (sent.before !== sent.after || sent.auditBefore !== sent.auditAfter || sent.reply.statusOfState() !== 'confirm') {
    throw new Error(`BLOKOVÁNO: ${first.name} must only ask, without changing its target or audit`);
  }
  return { ...second, refused: second.refused.withFields({ confirm: fingerprintOf(sent.reply) }) };
}

export async function exercise(
  env: PermEnv, db: pg.Pool, op: Op, mode: OriginMode,
): Promise<{ problems: string[]; evidence: MatrixEvidence[] }> {
  const copy = op.refused.withCookieHeader(env.valid);
  const probe = new Probe(env.playwright, env.tk02);
  const evidence: MatrixEvidence[] = [];
  const problems: string[] = [];
  if (mode !== 'own') {
    const securityBefore = await securityState(db, env.address);
    const sent = await probe.send(withOrigin(copy, mode), op.readTarget);
    const verdict = refusal(sent, { shape: op.shape === 'page' ? 'stateless' : 'with state', frameworkAllowed: mode !== 'missing', hidden: op.secrets });
    problems.push(...verdict.problems);
    if (securityBefore !== await securityState(db, env.address)) problems.push('sessions, attempts, submissions or card count changed on refusal');
    evidence.push(evidenceOf(op, mode, sent.reply, verdict.layer));
  }
  // Only after reading the refused target again: the identical payload with the site's Origin.
  const control = await probe.send(withOrigin(copy, 'own'), op.readTarget);
  const outcome = op.outcome;
  if (control.reply.status !== 200) problems.push(`control HTTP ${control.reply.status}, expected 200`);
  if (outcome.kind === 'state' && control.reply.statusOfState() !== outcome.status) problems.push(`control state ${control.reply.statusOfState()}/${control.reply.codeOfState()}, expected ${outcome.status}`);
  if (outcome.kind === 'redirect' && !outcome.to.test(control.reply.redirectTarget() ?? '')) problems.push(`control redirect ${control.reply.redirectTarget()}, expected ${outcome.to}`);
  if (outcome.kind === 'page' && !control.reply.text.includes('Odhlásit')) problems.push('confirmation control did not redraw the administration');
  if ((control.before !== control.after) !== outcome.changes) problems.push(`control target change must be ${outcome.changes}`);
  if (!outcome.changes && control.auditBefore !== control.auditAfter) problems.push('a question wrote an audit row');
  if (outcome.changes && control.auditAfter <= control.auditBefore) problems.push('the successful administration write has no audit row');
  problems.push(...await effectProblems(env, db, op, copy, control.reply));
  evidence.push(evidenceOf(op, 'own', control.reply));
  return { problems: problems.map(problem => `${op.name}: ${problem}`), evidence };
}

function evidenceOf(op: Op, mode: OriginMode, reply: Reply, layer?: string): MatrixEvidence {
  return { operation: op.name.split(' (')[0], phase: op.name, mode, layer, http: reply.status, body: reply.text, redirect: reply.redirectTarget() };
}
