// A race of two operations on one client that the test starts in the order it wants (docs/test-cases/US-17-poznamky-a-smazani-klienta.md,
// TC-17-65 to TC-17-68; docs/decisions.md, "Souběh v testech"). The test takes the lock of the client's row in a connection of its own
// (SELECT ... FOR UPDATE, which refuses every other row lock, also FOR KEY SHARE), so both operations of the application stop at that row.
// It sends the first one, then the second one, waits until the database shows both of them waiting, and only then lets the lock go. Which
// of the two the database wakes first is not decided by the test: the caller compares the end with the allowed ends.
import type pg from 'pg';

export class ClientRowLock {
  private connection: pg.PoolClient | undefined;

  constructor(private readonly db: pg.Pool) {}

  // Holds the lock of the row of this client until release() (or the teardown of the fixture).
  async hold(clientId: string): Promise<void> {
    if (this.connection) throw new Error('the test already holds a lock; release it before taking the next one');
    const connection = await this.db.connect();
    this.connection = connection;
    await connection.query('begin');
    const locked = await connection.query('select id from clients where id = $1 for update', [clientId]);
    if (locked.rows.length !== 1) throw new Error(`the client ${clientId} is not in the database, nothing was locked`);
  }

  // How many other connections wait for a lock that was not granted to them (a row lock waits for the transaction that holds the row).
  // pg_locks is readable for every role, unlike the wait columns of pg_stat_activity, which hide the sessions of the application's role.
  async waitingConnections(): Promise<number> {
    const result = await this.db.query('select count(distinct pid)::int as n from pg_locks where not granted and pid <> pg_backend_pid()');
    return result.rows[0].n;
  }

  // Ends the transaction of the test (nothing was changed in it) and gives the connection back; the waiting operations go on.
  async release(): Promise<void> {
    const connection = this.connection;
    if (!connection) return;
    this.connection = undefined;
    try {
      await connection.query('rollback');
    } finally {
      connection.release();
    }
  }
}
