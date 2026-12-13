// US-13 AK4, AK6, AK8, AK14: the second removal of the same block fails and touches nothing else; creating and removing a block are written to
// the audit log; blocks that overlap, are identical, nested or adjacent are all saved; a block of a day or a span in the past is saved.
// Test cases: docs/test-cases/US-13-zapis-a-ucinek-blokace.md (TC-13-10, TC-13-13, TC-13-15, TC-13-16, TC-13-17).
// Every click is judged by the answer of the server to that very click (HTTP 200 and the state with its code); what the page shows is read after
// it and what is stored from the database. The audit table is never cleaned, so it is read by the id of the block and by differences of counts.
import { AUDIT_BLOCK_CREATED, AUDIT_BLOCK_REMOVED, SAVED_TEXT } from '../../data/us13';
import { AuditPage, auditChange } from '../../pages/us13-audit-page';
import { BlockForm } from '../../pages/us13-block-form';
import { dayFromToday } from '../../support/dates';
import { expect, test } from '../../support/us13-fixtures';
import { startDay, startDays } from '../../support/us13-start';

// TC-13-10
// US-13/AK4: Když majitelka blokaci odstraní, pak se čas znovu nabízí klientům. (zdroj: M-5/AK1)
// Negativní případ: druhé odstranění téže blokace z druhého okna skončí chybou, nezasáhne cizí blokaci a audit se nezdvojí.
test(
  'removing the same block a second time from a stale window fails, the other block stays and the audit is not doubled',
  { tag: ['@US-13', '@US-13/AK4', '@M-5/AK1', '@TC-13-10'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact, us13 }) => {
    const { day } = await startDay({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact });
    const formA = new BlockForm(page);

    // Preparation: two blocks written through the form, X 13:00-15:00 and Y 09:00-10:00
    await formA.open();
    await us13.mark();
    const savedX = await formA.submitBlock(day.iso, '13:00', '15:00');
    const [blockX] = await us13.added();
    await us13.mark();
    const savedY = await formA.submitBlock(day.iso, '09:00', '10:00');
    const [blockY] = await us13.added();

    // Step 1: a second window of the same session; both windows show X and Y
    const pageB = await page.context().newPage();
    const formB = new BlockForm(pageB);
    await formB.open();
    await expect(formA.rowOfBlock(day.iso, '13:00', '15:00')).toHaveCount(1);
    await expect(formB.rowOfBlock(day.iso, '13:00', '15:00')).toHaveCount(1);
    await expect(formB.rowOfBlock(day.iso, '09:00', '10:00')).toHaveCount(1);
    const rowsInBBefore = await formB.rows.count();

    // Step 2: window A removes X
    const removedInA = await formA.remove(formA.rowOfBlock(day.iso, '13:00', '15:00'));
    // Step 3: window B (the old list still has X) removes X again
    const removedInB = await formB.remove(formB.rowOfBlock(day.iso, '13:00', '15:00'));

    expect(savedX.verdict).toBe('HTTP 200 saved');
    expect(savedY.verdict).toBe('HTTP 200 saved');
    expect(removedInA.verdict).toBe('HTTP 200 saved');
    expect(removedInB.verdict).toBe('HTTP 200 error BLOCK_NOT_FOUND');
    // Window B drops X from its list and keeps Y; exactly one row less than before
    await expect(formB.rowOfBlock(day.iso, '13:00', '15:00')).toHaveCount(0);
    await expect(formB.rowOfBlock(day.iso, '09:00', '10:00')).toHaveCount(1);
    await expect(formB.rows).toHaveCount(rowsInBBefore - 1);
    // The database: X is gone, Y is untouched
    expect(await us13.exists(blockX.id)).toBe(false);
    expect(await us13.exists(blockY.id)).toBe(true);
    const remaining = await us13.added();
    expect(remaining.map((block) => [block.startsAt, block.endsAt])).toEqual([[`${day.iso} 09:00`, `${day.iso} 10:00`]]);
    // The audit: X was added once and removed once, Y was added once and not removed
    expect((await us13.auditOf(blockX.id)).map((entry) => entry.action)).toEqual(['block.created', 'block.removed']);
    expect((await us13.auditOf(blockY.id)).map((entry) => entry.action)).toEqual(['block.created']);
  },
);

// TC-13-13
// US-13/AK6: Když majitelka blokaci vytvoří nebo odstraní, pak se každá z těchto akcí zapíše do auditního logu. (zdroj: M-5/AK1)
// Zapsání a odstranění blokace 13:00-15:00 přidá právě jeden záznam každého druhu, v databázi i ve výpisu auditu.
test(
  'creating and removing a block are each written to the audit log with the owner and the times',
  { tag: ['@US-13', '@US-13/AK6', '@M-5/AK1', '@TC-13-13'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact, us13 }) => {
    const { day } = await startDay({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact });
    const form = new BlockForm(page);
    const audit = new AuditPage(page);
    await form.open();
    const createdBefore = await us13.auditCount('block.created');
    const removedBefore = await us13.auditCount('block.removed');
    await us13.mark();

    // Step 1: the owner blocks 13:00-15:00
    const saved = await form.submitBlock(day.iso, '13:00', '15:00');
    const [block] = await us13.added();
    const instants = await us13.isoInstants(block.id);
    const afterCreate = await us13.auditOf(block.id);
    const createdAfterCreate = await us13.auditCount('block.created');
    const removedAfterCreate = await us13.auditCount('block.removed');
    // Step 2: the list of the audit filtered by "Blokace přidána", the first row
    await audit.open();
    await audit.filterByType(AUDIT_BLOCK_CREATED);
    await expect(audit.newestRow).toContainText(AUDIT_BLOCK_CREATED.label);
    await expect(audit.newestRow).toContainText('majitelka');
    await expect(audit.newestRow).toContainText(auditChange('začátek', day.iso, '13:00'));
    await expect(audit.newestRow).toContainText(auditChange('konec', day.iso, '15:00'));

    // Step 3: the owner removes the block
    await form.open();
    const removed = await form.remove(form.rowOfBlock(day.iso, '13:00', '15:00'));
    const afterRemove = await us13.auditOf(block.id);
    const createdAfterRemove = await us13.auditCount('block.created');
    const removedAfterRemove = await us13.auditCount('block.removed');
    // Step 4: the list filtered by "Blokace odstraněna", the first row
    await audit.open();
    await audit.filterByType(AUDIT_BLOCK_REMOVED);
    await expect(audit.newestRow).toContainText(AUDIT_BLOCK_REMOVED.label);
    await expect(audit.newestRow).toContainText('majitelka');
    await expect(audit.newestRow).toContainText(auditChange('začátek', day.iso, '13:00'));
    await expect(audit.newestRow).toContainText(auditChange('konec', day.iso, '15:00'));

    expect(saved.verdict).toBe('HTTP 200 saved');
    expect([block.startsAt, block.endsAt]).toEqual([`${day.iso} 13:00`, `${day.iso} 15:00`]);
    // After the creation: exactly one record of this block, no record of a removal
    expect(afterCreate).toEqual([{ action: 'block.created', actor: 'owner', before: null, after: { startsAt: instants.startsAt, endsAt: instants.endsAt } }]);
    expect(createdAfterCreate).toBe(createdBefore + 1);
    expect(removedAfterCreate).toBe(removedBefore);
    // After the removal: one more record, of the removal, with the original times
    expect(removed.verdict).toBe('HTTP 200 saved');
    expect(afterRemove).toEqual([
      { action: 'block.created', actor: 'owner', before: null, after: { startsAt: instants.startsAt, endsAt: instants.endsAt } },
      { action: 'block.removed', actor: 'owner', before: { startsAt: instants.startsAt, endsAt: instants.endsAt }, after: null },
    ]);
    expect(createdAfterRemove).toBe(createdBefore + 1);
    expect(removedAfterRemove).toBe(removedBefore + 1);
  },
);

// TC-13-15
// US-13/AK8: Když majitelka zadá blokaci, která se překrývá s jinou blokací, pak se uloží. (zdroj: M-5/AK2)
// Blokace 14:00-16:00 se překrývá s blokací 13:00-15:00 a uloží se bez upozornění.
test(
  'a block that overlaps another block is saved without a warning',
  { tag: ['@US-13', '@US-13/AK8', '@M-5/AK2', '@TC-13-15'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact, us13 }) => {
    const { day } = await startDay({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact });
    const form = new BlockForm(page);
    await form.open();
    await us13.mark();

    const first = await form.submitBlock(day.iso, '13:00', '15:00');
    await expect(form.status).toHaveText(SAVED_TEXT);
    await expect(form.anyAlert).toHaveCount(0);
    const second = await form.submitBlock(day.iso, '14:00', '16:00');

    expect(first.verdict).toBe('HTTP 200 saved');
    expect(second.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    await expect(form.anyAlert).toHaveCount(0);
    await expect(form.rowOfBlock(day.iso, '13:00', '15:00')).toHaveCount(1);
    await expect(form.rowOfBlock(day.iso, '14:00', '16:00')).toHaveCount(1);
    const added = await us13.added();
    expect(added.map((block) => [block.startsAt, block.endsAt])).toEqual([
      [`${day.iso} 13:00`, `${day.iso} 15:00`],
      [`${day.iso} 14:00`, `${day.iso} 16:00`],
    ]);
  },
);

// TC-13-16
// US-13/AK8: Když majitelka zadá blokaci, která se překrývá s jinou blokací, pak se uloží. (zdroj: M-5/AK2)
// Hraniční případ: shodná, vnořená a navazující blokace se uloží také.
test(
  'an identical, a nested and an adjoining block are saved too',
  { tag: ['@US-13', '@US-13/AK8', '@M-5/AK2', '@TC-13-16'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact, us13 }) => {
    const { day } = await startDay({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact });
    const form = new BlockForm(page);
    await form.open();
    await us13.mark();

    // Step 1 to 4: 13:00-15:00, the same again, 13:30-14:30 inside it, 15:00-16:00 right after it
    const sends = [
      { from: '13:00', to: '15:00' },
      { from: '13:00', to: '15:00' },
      { from: '13:30', to: '14:30' },
      { from: '15:00', to: '16:00' },
    ];
    for (const { from, to } of sends) {
      const reply = await form.submitBlock(day.iso, from, to);
      expect(`${from}-${to}: ${reply.verdict}`).toBe(`${from}-${to}: HTTP 200 saved`);
      await expect(form.status).toHaveText(SAVED_TEXT);
    }

    // Four rows: two of 13:00-15:00 are in the list and in the database
    await expect(form.rowOfBlock(day.iso, '13:00', '15:00')).toHaveCount(2);
    await expect(form.rowOfBlock(day.iso, '13:30', '14:30')).toHaveCount(1);
    await expect(form.rowOfBlock(day.iso, '15:00', '16:00')).toHaveCount(1);
    const added = await us13.added();
    expect(added.map((block) => [block.startsAt, block.endsAt])).toEqual([
      [`${day.iso} 13:00`, `${day.iso} 15:00`],
      [`${day.iso} 13:00`, `${day.iso} 15:00`],
      [`${day.iso} 13:30`, `${day.iso} 14:30`],
      [`${day.iso} 15:00`, `${day.iso} 16:00`],
    ]);
  },
);

// TC-13-17
// US-13/AK14: Když majitelka zablokuje den nebo úsek v minulosti, pak se blokace uloží. (zdroj: M-5/AK1)
// Celý včerejší den, dnešek před hodinami serveru a úsek předevčírem se uloží; protože seznam majitelky minulou blokaci neukáže, čte se databáze.
test(
  'a block of a whole day and of a span in the past is saved',
  { tag: ['@US-13', '@US-13/AK14', '@M-5/AK1', '@TC-13-17'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testContact, us13 }) => {
    const today = dayFromToday(0);
    const yesterday = dayFromToday(-1);
    const dayBeforeYesterday = dayFromToday(-2);
    await startDays({ page, db, ownerPassword, testOwner, serverClock, testContact }, [dayBeforeYesterday, yesterday, today]);
    const form = new BlockForm(page);
    await form.open();
    await us13.mark();

    // Step 1: the whole of yesterday; step 2: today 10:00-11:00 (the clock of the server is on 12:00); step 3: the day before yesterday 10:00-11:00
    const wholeDay = await form.submitWholeDay(yesterday.iso);
    const todaySpan = await form.submitBlock(today.iso, '10:00', '11:00');
    const olderSpan = await form.submitBlock(dayBeforeYesterday.iso, '10:00', '11:00');

    expect(wholeDay.verdict).toBe('HTTP 200 saved');
    expect(todaySpan.verdict).toBe('HTTP 200 saved');
    expect(olderSpan.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    const added = await us13.added();
    expect(added.map((block) => [block.startsAt, block.endsAt])).toEqual([
      [`${dayBeforeYesterday.iso} 10:00`, `${dayBeforeYesterday.iso} 11:00`],
      [`${yesterday.iso} 00:00`, `${today.iso} 00:00`],
      [`${today.iso} 10:00`, `${today.iso} 11:00`],
    ]);
    // Yesterday runs from midnight to midnight as PostgreSQL counts it (the number of hours is not compared: yesterday may be a day of the clock change)
    const yesterdayBlock = added[1];
    expect(await us13.wholeDay(yesterdayBlock.id, yesterday.iso)).toMatchObject({ startsAtMidnight: true, endsAtNextMidnight: true });
    // Every block has its record "Blokace přidána"
    for (const block of added) {
      const entries = await us13.auditOf(block.id);
      expect(entries.map((entry) => entry.action)).toEqual(['block.created']);
    }
  },
);
