// TK-02-local audit seed: passes SQL NULL instead of JSON null for missing before/after objects,
// without modifying the shared support/us18-audit.ts used by closed US-18.
import type pg from 'pg';
import { AuditSeed, newEntityId, type AuditRowInput } from './us18-audit';

export { newEntityId };

export class Tk02AuditSeed extends AuditSeed {
  constructor(private readonly seedDb: pg.Pool) {
    super(seedDb);
  }

  override async write(input: AuditRowInput): ReturnType<AuditSeed['write']> {
    this.track(input.entityId);
    const params: unknown[] = [
      input.action,
      input.actor,
      input.entityId,
      input.before == null ? null : JSON.stringify(input.before),
      input.after == null ? null : JSON.stringify(input.after),
    ];
    let when: string;
    if (input.at) {
      params.push(input.at.toISOString());
      when = '$6::timestamptz';
    } else if (input.atPrague) {
      params.push(input.atPrague.day, input.atPrague.time);
      when = "($6::date + $7::time) at time zone 'Europe/Prague'";
    } else {
      params.push(input.agoMinutes ?? 0);
      when = "date_trunc('minute', now()) - make_interval(mins => $6::int)";
    }
    const result = await this.seedDb.query(
      `insert into audit_log (occurred_at, action, actor, entity_id, before, after)
       values (${when}, $1, $2, $3, $4::jsonb, $5::jsonb) returning id, occurred_at`,
      params,
    );
    return { id: Number(result.rows[0].id), occurredAt: result.rows[0].occurred_at };
  }
}
