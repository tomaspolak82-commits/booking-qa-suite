// TK-06 AK16, AK17, AK19 and AK20: the store of the audit log. The application's account may read and add, not change or delete;
// the migration cleans old records of personal data; the table has an index by the date and one by the type of the record.
// Test cases: docs/test-cases/TK-06-uloziste-auditu-a-technicky-log.md (TC-06-81, TC-06-82, TC-06-84).
// TC-06-83, TC-06-85 and TC-06-86 have the layer "kód" (a check of the source code, not a run of the application) and are not here.
import { randomUUID } from 'node:crypto';
import { INSUFFICIENT_PRIVILEGE, MIGRATION_BEFORE_CLEANING, RUNTIME_ROLE } from '../../data/tk06';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { personalValuesIn, phoneForms } from '../../support/tk06-audit';
import { AuditRoleProbe, auditIndexColumns, SideDatabase } from '../../support/tk06-database';
import { expect, test } from '../../support/tk06-fixtures';

// TC-06-81
// TK-06/AK16: Když se pod účtem aplikace pokusí o `UPDATE` nebo `DELETE` záznam auditního logu, pak databáze operaci odmítne chybou a záznam zůstane. (zdroj: M-11/AK2)
test(
  'the account of the application can read and add an audit record, but cannot change or delete it',
  { tag: ['@TK-06', '@TK-06/AK16', '@M-11/AK2', '@TC-06-81'] },
  async ({ db, auditTrail }) => {
    // Arrange: a record of our own with a unique entity_id, written by the owner of the database
    const entityId = `qa-tk06-${randomUUID()}`;
    const mark = await auditTrail.mark();
    await auditTrail.insertOwned(entityId);
    const original = await auditTrail.afterFor(mark, entityId);
    expect(original).toHaveLength(1);
    const application = new AuditRoleProbe(db);

    // Step 2: as the application the record can be read and another valid one added (rolled back)
    const read = await application.read(entityId);
    expect(read).toEqual({ user: RUNTIME_ROLE, rows: 1 });
    const added = await application.insert(`${entityId}-added`);
    expect(added).toEqual({ user: RUNTIME_ROLE, rows: 1 });

    // Steps 3 and 4: a change to a value that is valid, and a delete: both refused for the missing privilege
    const changed = await application.update(entityId);
    expect(changed.user).toBe(RUNTIME_ROLE);
    expect(changed.code).toBe(INSUFFICIENT_PRIVILEGE);
    const removed = await application.delete(entityId);
    expect(removed.user).toBe(RUNTIME_ROLE);
    expect(removed.code).toBe(INSUFFICIENT_PRIVILEGE);

    // Step 5: the record is still one and every field is as before; the added one was rolled back
    expect(await auditTrail.afterFor(mark, entityId)).toEqual(original);
    expect(await auditTrail.afterFor(mark, `${entityId}-added`)).toEqual([]);
  },
);

// TC-06-82
// TK-06/AK17: Když se spustí migrace nad databází, která obsahuje starý auditní záznam rezervace se jménem klienta, pak po migraci záznam jméno ani jiný osobní údaj neobsahuje. (zdroj: M-11/AK2)
test(
  'the migration removes the personal data from old audit records of bookings and leaves the other records alone',
  { tag: ['@TK-06', '@TK-06/AK17', '@M-11/AK2', '@TC-06-82'] },
  async ({ sideDatabaseServiceUrl, sideDatabaseUrl }) => {
    const side = new SideDatabase(sideDatabaseServiceUrl, sideDatabaseUrl);
    try {
      // Steps 1 and 2: the side database in the state before the migration, and three old records written into it
      const pool = await test.step('resetUpTo', () => side.resetUpTo(MIGRATION_BEFORE_CLEANING));
      const personal = {
        customerName: uniqueName('QA Stary Jmeno'),
        customerPhone: uniquePhone(),
        customerAddress: uniqueName('QA Stary Adresa'),
        note: uniqueName('QA Stary Poznamka'),
      };
      const kept = { status: 'pending', serviceId: randomUUID(), startsAt: '2026-12-14T09:00:00.000Z', location: 'studio' };
      const createdId = randomUUID();
      const changedId = randomUUID();
      const controlId = randomUUID();
      const insert = async (action: string, actor: string, entityId: string, before: object | null, after: object): Promise<void> => {
        await pool.query(`insert into audit_log (action, actor, entity_id, "before", "after") values ($1, $2, $3, $4::jsonb, $5::jsonb)`, [
          action,
          actor,
          entityId,
          before === null ? null : JSON.stringify(before),
          JSON.stringify(after),
        ]);
      };
      await insert('booking.created', 'client', createdId, null, { ...kept, ...personal });
      await insert('booking.cancelled', 'owner', changedId, { ...kept, ...personal }, { ...kept, status: 'cancelled', ...personal });
      await insert('service.updated', 'owner', controlId, { name: 'Stara sluzba' }, { name: 'Nova sluzba' });
      const read = async (entityId: string): Promise<{ before: unknown; after: unknown; whole: string }> => {
        const result = await pool.query(
          `select "before"::jsonb as before_values, "after"::jsonb as after_values, to_jsonb(audit_log)::text as whole from audit_log where entity_id = $1`,
          [entityId],
        );
        expect(result.rows).toHaveLength(1);
        return { before: result.rows[0].before_values, after: result.rows[0].after_values, whole: result.rows[0].whole };
      };
      const personalValues = [personal.customerName, ...phoneForms(personal.customerPhone), personal.customerAddress, personal.note];
      const controlBefore = await read(controlId);
      // Precondition: the old records hold all four values, so their absence afterwards proves something
      const stored = [personal.customerName, personal.customerPhone, personal.customerAddress, personal.note];
      expect(personalValuesIn((await read(createdId)).whole, stored)).toHaveLength(4);
      expect(personalValuesIn((await read(changedId)).whole, stored)).toHaveLength(4);

      // Step 3: the remaining migrations run without an error (the answer of the service is an error otherwise)
      await test.step('migrateRest', () => side.migrateRest());

      // Step 4 and the result: no personal value in the two records of bookings, the other values stay, the control record is the same
      const created = await read(createdId);
      expect(personalValuesIn(created.whole, personalValues)).toEqual([]);
      expect(created.before).toBeNull();
      expect(created.after).toEqual(kept);
      const changed = await read(changedId);
      expect(personalValuesIn(changed.whole, personalValues)).toEqual([]);
      expect(changed.before).toEqual(kept);
      expect(changed.after).toEqual({ ...kept, status: 'cancelled' });
      expect(await read(controlId)).toEqual(controlBefore);
    } finally {
      // Step 5: the side database is dropped, also when the test failed
      await test.step('drop', () => side.drop());
    }
  },
);

// TC-06-84
// TK-06/AK19: Když se v katalogu databáze zkontrolují indexy tabulky auditního logu, pak existuje index podle data záznamu. (zdroj: L-3/AK1)
// TK-06/AK20: Když se v katalogu databáze zkontrolují indexy tabulky auditního logu, pak existuje index podle typu záznamu. (zdroj: L-3/AK1)
test(
  'the audit table has an index by the date of the record and one by the type of the record',
  { tag: ['@TK-06', '@TK-06/AK19', '@TK-06/AK20', '@L-3/AK1', '@TC-06-84'] },
  async ({ db }) => {
    // Steps 1 and 2: every index of the table with the column it is ordered by first
    const indexes = await auditIndexColumns(db);
    const firstColumns = indexes.map((index) => index.firstColumn);

    // Assert: one starts with the date of the record (AK19), one with the type of the record (AK20)
    expect(firstColumns, `indexes: ${JSON.stringify(indexes)}`).toContain('occurred_at');
    expect(firstColumns, `indexes: ${JSON.stringify(indexes)}`).toContain('action');
  },
);
