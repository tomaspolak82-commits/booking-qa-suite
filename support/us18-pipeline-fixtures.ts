// Batch-local correction of synthetic audit rows: JSON null is not SQL NULL and violates object checks.
// Keep the shared AuditSeed unchanged because TK-02 and other batches import it.
import type pg from 'pg';
import { AuditSeed, type AuditRowInput } from './us18-audit';
import { expect, test as base } from './us18-fixtures';

export { expect };

class ObjectAuditSeed extends AuditSeed {
  constructor(private readonly seedDb: pg.Pool) { super(seedDb); }

  override async write(input: AuditRowInput): ReturnType<AuditSeed['write']> {
    this.track(input.entityId);
    // Missing values must be SQL NULL: the UI distinguishes a new value from a change from an empty object.
    const params: unknown[] = [input.action, input.actor, input.entityId,
      input.before == null ? null : JSON.stringify(input.before), input.after == null ? null : JSON.stringify(input.after)];
    let when: string;
    if (input.at) {
      params.push(input.at.toISOString());
      when = '$6::timestamptz';
    } else if (input.atPrague) {
      params.push(input.atPrague.day, input.atPrague.time);
      when = "($6::date + $7::time) at time zone 'Europe/Prague'";
    } else if (input.agoMs !== undefined) {
      if (input.agoMs < 0) throw new Error('agoMs must be >= 0 (never in the future)');
      params.push(input.agoMs);
      when = "now() - ($6::double precision * interval '1 millisecond')";
    } else {
      params.push(input.agoMinutes ?? 0);
      when = "date_trunc('minute', now()) - make_interval(mins => $6::int)";
    }
    const result = await this.seedDb.query(`insert into audit_log (occurred_at, action, actor, entity_id, before, after)
      values (${when}, $1, $2, $3, $4::jsonb, $5::jsonb) returning id, occurred_at`, params);
    return { id: Number(result.rows[0].id), occurredAt: result.rows[0].occurred_at };
  }
}

export const test = base.extend<{ auditSeed: AuditSeed }>({
  auditSeed: async ({ db, clientCards, testServices, testBookings }, use) => {
    void clientCards;
    void testServices;
    void testBookings;
    const seed = new ObjectAuditSeed(db);
    try { await use(seed); } finally { await seed.removeTracked(); }
  },
});
