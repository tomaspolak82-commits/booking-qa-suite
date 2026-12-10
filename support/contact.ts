// The owner's contact phone (table contact, single row id = 1) shown on the client's confirmation.
// The test sets its own value and the fixture puts the original back afterwards (see fixtures.ts).
import type pg from 'pg';

export class TestContact {
  private original: string | undefined;

  constructor(private readonly db: pg.Pool) {}

  async current(): Promise<string> {
    const result = await this.db.query('select phone from contact where id = 1');
    if (result.rows.length !== 1) throw new Error(`contact row id = 1 expected once, found ${result.rows.length}`);
    return result.rows[0].phone;
  }

  async set(phone: string): Promise<void> {
    if (this.original === undefined) this.original = await this.current();
    await this.db.query('update contact set phone = $1 where id = 1', [phone]);
  }

  async restore(): Promise<void> {
    if (this.original === undefined) return;
    await this.db.query('update contact set phone = $1 where id = 1', [this.original]);
    this.original = undefined;
  }
}
