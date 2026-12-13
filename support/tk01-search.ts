// "Find a value in the whole database" (TK-01 AK14, docs/test-cases/TK-01-ochrana-prihlaseni.md, TC-01-71): every table of the
// database is read as text, row by row (`row::text`, a bytea column appears there as hex), and `strpos` looks for the value (not
// `like`, where "_" in a value is a wildcard). The tables come from the catalog, so a new table or column cannot be left out.
// Before it is used, the search proves it can find a value: on its own connection it makes a temporary table with a text column
// and a bytea column and must find a made-up value in both; otherwise the test stops (a search that finds nothing would prove nothing).
import { randomBytes, randomUUID } from 'node:crypto';
import type pg from 'pg';

const quote = (name: string): string => `"${name.replace(/"/g, '""')}"`;

// The tables that hold `value` in some row, as `schema.table`.
async function tablesWith(client: pg.PoolClient, value: string): Promise<string[]> {
  const tables = await client.query(
    `select n.nspname as schema, c.relname as name from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where c.relkind in ('r', 'p') and n.nspname not in ('pg_catalog', 'information_schema') and n.nspname not like 'pg_toast%'
        and (n.nspname not like 'pg_temp_%' or n.oid = pg_my_temp_schema()) order by 1, 2`,
  );
  const found: string[] = [];
  for (const table of tables.rows) {
    const result = await client.query(`select count(*)::int as n from ${quote(table.schema)}.${quote(table.name)} as r where strpos(r::text, $1) > 0`, [value]);
    if (result.rows[0].n > 0) found.push(`${table.schema}.${table.name}`);
  }
  return found;
}

export type Needle = { label: string; value: string };

// What of the needles is in the database: one line `label in schema.table` for each hit. An empty list means "nowhere".
export async function findInDatabase(db: pg.Pool, needles: Needle[]): Promise<string[]> {
  const client = await db.connect();
  try {
    const text = `qa-probe-${randomUUID()}`;
    const bytes = randomBytes(24);
    await client.query('create temp table qa_probe (note text, blob bytea)');
    await client.query('insert into qa_probe values ($1, $2)', [text, bytes]);
    const inText = await tablesWith(client, text);
    const inBytes = await tablesWith(client, bytes.toString('hex'));
    if (!inText.some((table) => table.endsWith('.qa_probe')) || !inBytes.some((table) => table.endsWith('.qa_probe'))) {
      throw new Error(`the search of the database does not find a known value (text: ${inText.length > 0}, bytea: ${inBytes.length > 0}), it would prove nothing`);
    }
    const hits: string[] = [];
    for (const needle of needles) {
      for (const table of await tablesWith(client, needle.value)) hits.push(`${needle.label} in ${table}`);
    }
    return hits;
  } finally {
    try {
      await client.query('drop table if exists pg_temp.qa_probe');
    } finally {
      client.release();
    }
  }
}
