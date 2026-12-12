// Switches off every active service, also the default one from the migration (docs/test-cases/US-01-vyber-sluzby-a-mista.md,
// TC-01-14: the database always holds an active service, so "no active service" cannot be reached otherwise). The test remembers
// the services it switched off and the fixture (service-place-fixtures.ts) switches them on again afterwards, also when the test fails.
import type pg from 'pg';

export class ServiceSwitch {
  private readonly switchedOff: string[] = [];

  constructor(private readonly db: pg.Pool) {}

  // Switches off all active services in one statement and remembers their ids.
  async deactivateAll(): Promise<void> {
    const result = await this.db.query('update services set active = false where active returning id');
    this.switchedOff.push(...result.rows.map((row) => row.id));
  }

  // Switches one of them on again during the test.
  async activate(serviceId: string): Promise<void> {
    const result = await this.db.query('update services set active = true where id = $1', [serviceId]);
    if (result.rowCount !== 1) throw new Error(`service ${serviceId} not found, nothing was switched on`);
  }

  // Switches on every service this test switched off (a service the test created and that is gone by now is simply not found).
  async restore(): Promise<void> {
    if (this.switchedOff.length === 0) return;
    await this.db.query('update services set active = true where id = any($1::uuid[])', [this.switchedOff]);
    this.switchedOff.length = 0;
  }
}
