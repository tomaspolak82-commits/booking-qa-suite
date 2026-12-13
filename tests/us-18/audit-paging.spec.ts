// US-18 AK9, AK10, AK15, AK16: paging of the audit list (50 entries a page) and the stable order of entries with the same time.
// The log is not emptied between tests, so every test writes entries of one thing with a unique ID and filters by it
// (docs/test-cases/US-18-strankovani-a-filtry.md, "TC-18-51 a TC-18-52"). Entry n says "after n"; the higher n is the newer the entry.
// Test cases: TC-18-51, TC-18-52, TC-18-57, TC-18-58.
import { AuditLogPage } from '../../pages/audit-log-page';
import { signInOwner } from '../../support/overview-session';
import { newEntityId, numberedLines, numbersIn, oneTo } from '../../support/us18-audit';
import { expect, test } from '../../support/us18-pipeline-fixtures';

const newestFirst = (count: number, upTo = 1): number[] => oneTo(count).reverse().filter((n) => n >= upTo);

// TC-18-51
// US-18/AK9: Když auditní log obsahuje právě 50 záznamů, pak se všech 50 ukáže na jedné stránce a odkaz na starší záznamy se nenabídne. (zdroj: L-3/AK1, L-3)
test(
  'exactly 50 entries are on one page and no older entries are offered',
  { tag: ['@US-18', '@US-18/AK9', '@L-3/AK1', '@TC-18-51'] },
  async ({ page, ownerPassword, testOwner, auditSeed }) => {
    // Arrange: 50 entries of one thing, a minute apart
    const thing = newEntityId();
    await auditSeed.writeNumbered({ entityId: thing, count: 50 });
    await signInOwner(page, ownerPassword, testOwner);
    const audit = new AuditLogPage(page);

    // Act: the page Audit filtered by the ID of the thing
    await audit.openFromNav();
    await audit.filterByBookingId(thing);

    // Assert: all 50 entries, the newest on top, "Strana 1" and no link to older entries
    await expect(audit.rows).toHaveCount(50);
    await expect(audit.cells('Změna')).toHaveText(numberedLines(newestFirst(50)));
    await expect(audit.pageNumber(1)).toBeVisible();
    await expect(audit.olderLink).toHaveCount(0);
    expect(await auditSeed.rowsOf(thing)).toHaveLength(50);
  },
);

// TC-18-52
// US-18/AK10: Když auditní log obsahuje 51 záznamů, pak první stránka ukáže 50 nejnovějších a nabídne odkaz na starší záznamy, na druhé stránce je 1 nejstarší záznam. (zdroj: L-3/AK1, L-3)
test(
  'with 51 entries the first page shows 50 and the second the oldest',
  { tag: ['@US-18', '@US-18/AK10', '@L-3/AK1', '@TC-18-52'] },
  async ({ page, ownerPassword, testOwner, auditSeed }) => {
    // Arrange: 51 entries of one thing, a minute apart
    const thing = newEntityId();
    await auditSeed.writeNumbered({ entityId: thing, count: 51 });
    await signInOwner(page, ownerPassword, testOwner);
    const audit = new AuditLogPage(page);

    // Act 1 and 2: the page Audit filtered by the ID of the thing
    await audit.openFromNav();
    await audit.filterByBookingId(thing);

    // Assert: the first page holds the 50 newest and offers older entries
    await expect(audit.rows).toHaveCount(50);
    await expect(audit.cells('Změna')).toHaveText(numberedLines(newestFirst(51, 2)));
    await expect(audit.olderLink).toBeVisible();

    // Act 3: older entries
    await audit.followOlder();

    // Assert: the second page holds the one oldest entry, "Strana 2" and a link to newer entries, no link to older ones
    await expect(audit.rows).toHaveCount(1);
    await expect(audit.cells('Změna')).toHaveText(numberedLines([1]));
    await expect(audit.pageNumber(2)).toBeVisible();
    await expect(audit.newerLink).toBeVisible();
    await expect(audit.olderLink).toHaveCount(0);

    // Assert: the database holds 51 entries at 51 different times
    expect(await auditSeed.rowsOf(thing)).toHaveLength(51);
    expect(await auditSeed.countDistinctTimes(thing)).toBe(51);
  },
);

// TC-18-57
// US-18/AK15: Když má víc záznamů stejný čas (hromadné zrušení několika rezervací), pak je jejich pořadí při každém otevření výpisu stejné. (zdroj: L-3/AK1)
test(
  'entries with the same time are in the same order every time the list is opened',
  { tag: ['@US-18', '@US-18/AK15', '@L-3/AK1', '@TC-18-57'] },
  async ({ page, ownerPassword, testOwner, auditSeed }) => {
    // Arrange: five entries of one thing with exactly the same time
    const thing = newEntityId();
    await auditSeed.writeNumbered({ entityId: thing, count: 5, sameInstant: true });
    await signInOwner(page, ownerPassword, testOwner);
    const audit = new AuditLogPage(page);
    const readOrder = async (): Promise<number[]> => {
      await expect(audit.rows).toHaveCount(5);
      return numbersIn(await audit.cells('Změna').allInnerTexts());
    };

    // Act 1: the list filtered by the ID of the thing
    await audit.openFromNav();
    await audit.filterByBookingId(thing);
    const first = await readOrder();

    // Act 2: the page is loaded again
    await audit.reload();
    const second = await readOrder();

    // Act 3: the page Audit is opened from the start and the same filter is filled
    await audit.open();
    await audit.filterByBookingId(thing);
    const third = await readOrder();

    // Assert: all five entries every time, in the same order (which order it is the criterion does not say)
    expect([...first].sort((a, b) => a - b)).toEqual(oneTo(5));
    expect(second).toEqual(first);
    expect(third).toEqual(first);
    expect(await auditSeed.countDistinctTimes(thing)).toBe(1);
  },
);

// TC-18-58
// US-18/AK16: Když má víc záznamů stejný čas a výpis přesahuje jednu stránku, pak se při listování mezi stránkami žádný záznam neopakuje ani nechybí. (zdroj: L-3/AK1)
test(
  'paging through entries with the same time repeats none and misses none',
  { tag: ['@US-18', '@US-18/AK16', '@L-3/AK1', '@TC-18-58'] },
  async ({ page, ownerPassword, testOwner, auditSeed }) => {
    // Arrange: 60 entries of one thing with exactly the same time
    const thing = newEntityId();
    await auditSeed.writeNumbered({ entityId: thing, count: 60, sameInstant: true });
    await signInOwner(page, ownerPassword, testOwner);
    const audit = new AuditLogPage(page);

    // Act 1: the first page
    await audit.openFromNav();
    await audit.filterByBookingId(thing);
    await expect(audit.rows).toHaveCount(50);
    const firstPage = numbersIn(await audit.cells('Změna').allInnerTexts());

    // Act 2: older entries
    await audit.followOlder();
    await expect(audit.rows).toHaveCount(10);
    const secondPage = numbersIn(await audit.cells('Změna').allInnerTexts());

    // Assert: 50 and 10 entries, together the numbers 1 to 60, each exactly once
    expect(firstPage).toHaveLength(50);
    expect(secondPage).toHaveLength(10);
    expect([...firstPage, ...secondPage].sort((a, b) => a - b)).toEqual(oneTo(60));
    expect(await auditSeed.countDistinctTimes(thing)).toBe(1);
    expect(await auditSeed.rowsOf(thing)).toHaveLength(60);
  },
);
