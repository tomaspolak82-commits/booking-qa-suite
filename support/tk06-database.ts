// What the batch TK-06 asks of the database and of the run's judges (docs/test-cases/TK-06-uloziste-auditu-a-technicky-log.md):
// - AuditRoleProbe: statements on audit_log under the account of the application (the owner's connection switched with
//   SET LOCAL ROLE inside a transaction that is always rolled back; docs/decisions.md 2026-12-12);
// - SideDatabase: the side database of the run in the state before a migration (service scripts/run-services/side-db.mjs);
// - readServerLog: the lines the app server wrote to its error output (GET of the clock server, scripts/app-clock/preload.mjs);
// - auditIndexColumns: the first column of every index of audit_log.
import pg from 'pg';
import { RUNTIME_ROLE } from '../data/tk06';

export type RoleOutcome = { user: string; rows?: number; code?: string; message?: string };

export class AuditRoleProbe {
  constructor(private readonly db: pg.Pool) {}

  // Runs one statement as the application's account. A refusal is returned as a value (code = SQLSTATE), never swallowed.
  private async asApplication(statement: string, params: unknown[]): Promise<RoleOutcome> {
    const connection = await this.db.connect();
    try {
      await connection.query('begin');
      await connection.query(`set local role ${RUNTIME_ROLE}`).then(undefined, (error: { message?: string }) => {
        throw new Error(`BLOKOVÁNO: role ${RUNTIME_ROLE} není pro vlastníka dostupná (${error.message ?? 'bez zprávy'})`);
      });
      const user = (await connection.query('select current_user as name')).rows[0].name as string;
      const outcome = await connection.query(statement, params).then(
        (result) => ({ rows: result.rowCount ?? 0 }),
        (error: { code?: string; message?: string }) => ({ code: error.code, message: error.message }),
      );
      return { user, ...outcome };
    } finally {
      await connection.query('rollback');
      connection.release();
    }
  }

  read(entityId: string): Promise<RoleOutcome> {
    return this.asApplication('select id from audit_log where entity_id = $1', [entityId]);
  }

  // A valid record with another entity_id; the transaction is rolled back, so nothing stays.
  insert(entityId: string): Promise<RoleOutcome> {
    return this.asApplication(
      `insert into audit_log (action, actor, entity_id, "before", "after") values ('contact.updated', 'client', $1, '{"phone":"a"}'::jsonb, '{"phone":"b"}'::jsonb)`,
      [entityId],
    );
  }

  // A value that is valid for the table, so a refusal cannot come from a constraint.
  update(entityId: string): Promise<RoleOutcome> {
    return this.asApplication("update audit_log set actor = 'owner' where entity_id = $1", [entityId]);
  }

  delete(entityId: string): Promise<RoleOutcome> {
    return this.asApplication('delete from audit_log where entity_id = $1', [entityId]);
  }
}

// The first column of every index of the table audit_log (only indexes of plain columns without a condition).
export async function auditIndexColumns(db: pg.Pool): Promise<{ index: string; firstColumn: string }[]> {
  const result = await db.query(
    `select c.relname as index_name, a.attname as first_column
       from pg_index i
       join pg_class c on c.oid = i.indexrelid
       join pg_attribute a on a.attrelid = i.indrelid and a.attnum = i.indkey[0]
      where i.indrelid = 'audit_log'::regclass and i.indkey[0] <> 0 and i.indpred is null and i.indisvalid`,
  );
  return result.rows.map((row) => ({ index: row.index_name, firstColumn: row.first_column }));
}

// The side database service (POST reset, migrate, drop). An answer other than 200, or a missing address, is BLOKOVÁNO.
export class SideDatabase {
  private pool: pg.Pool | undefined;

  constructor(
    private readonly serviceUrl: string,
    private readonly databaseUrl: string,
  ) {
    if (!serviceUrl || !databaseUrl) throw new Error('BLOKOVÁNO: volby sideDatabaseServiceUrl a sideDatabaseUrl jsou prázdné, služba vedlejší databáze neběží');
  }

  private async call(action: 'reset' | 'migrate' | 'drop', body: object): Promise<void> {
    const response = await fetch(`${this.serviceUrl}/${action}`, { method: 'POST', body: JSON.stringify(body) });
    if (!response.ok) throw new Error(`BLOKOVÁNO: služba vedlejší databáze odmítla ${action}: ${response.status} ${await response.text()}`);
  }

  // Creates the database in the state after the migration with this tag and opens the owner's connection to it.
  async resetUpTo(tag: string): Promise<pg.Pool> {
    await this.call('reset', { upTo: tag });
    this.pool = new pg.Pool({ connectionString: this.databaseUrl, max: 1 });
    return this.pool;
  }

  // Runs the remaining migrations (the answer is an error when a migration fails).
  async migrateRest(): Promise<void> {
    await this.call('migrate', {});
  }

  // Closes the connection first (a database in use cannot be dropped), then drops the database. Safe to call twice.
  async drop(): Promise<void> {
    if (this.pool) {
      const pool = this.pool;
      this.pool = undefined;
      await pool.end();
    }
    await this.call('drop', {});
  }
}

export type LogLine = { seq: number; at: string; text: string };

// The position of the end of the error output now (a `from` far beyond the end gives no lines, only `next`).
export async function serverLogEnd(logUrl: string): Promise<number> {
  const answer = await readServerLog(logUrl, 999_999_999);
  return answer.next;
}

// The lines written since `from`. `lost` above zero means lines no longer fit in memory: BLOKOVÁNO, the answer would be incomplete.
export async function readServerLog(logUrl: string, from: number): Promise<{ lines: LogLine[]; next: number }> {
  if (!logUrl) throw new Error('BLOKOVÁNO: volba serverLogUrl je prázdná, výstup serveru nejde číst');
  const response = await fetch(`${logUrl}?from=${from}`);
  if (!response.ok) throw new Error(`BLOKOVÁNO: čtení technického logu selhalo: ${response.status} ${await response.text()}`);
  const body = (await response.json()) as { lines: LogLine[]; next: number; lost: number };
  if (body.lost !== 0) throw new Error(`BLOKOVÁNO: ${body.lost} řádků technického logu se nevešlo do paměti`);
  return { lines: body.lines, next: body.next };
}
