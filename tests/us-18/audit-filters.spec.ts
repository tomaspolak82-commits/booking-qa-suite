// US-18 AK11 to AK14 and AK20: the filters of the audit list (period, type, booking) and a wrong filter.
// Test cases: docs/test-cases/US-18-strankovani-a-filtry.md (TC-18-53, TC-18-54, TC-18-55, TC-18-56, TC-18-63).
import { ACTION_TEXT } from '../../data/us18';
import { AuditLogPage } from '../../pages/audit-log-page';
import { OwnerBookingDetailPage } from '../../pages/owner-booking-detail-page';
import { dayFromToday, daysAfter, pragueInstant } from '../../support/dates';
import { signInOwner } from '../../support/overview-session';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { daysWithoutClockChange, newEntityId, numberedLine, numberedLines, whenPatternOf } from '../../support/us18-audit';
import { expect, test } from '../../support/us18-pipeline-fixtures';
import { emptyOpenDay, newService } from '../../support/us18-prepare';

// TC-18-53
// US-18/AK11: Když majitelka zvolí filtr podle období, pak se zobrazí jen záznamy z vybraných dní. (zdroj: L-3/AK1)
test(
  'the filter by period shows only the entries of the chosen days',
  { tag: ['@US-18', '@US-18/AK11', '@L-3/AK1', '@TC-18-53'] },
  async ({ page, ownerPassword, testOwner, auditSeed }) => {
    // Arrange: four entries of one thing, each at 12:00 Prague time, 4, 3, 2 and 1 day ago; entry n is n days old
    const thing = newEntityId();
    for (const n of [4, 3, 2, 1]) {
      const day = dayFromToday(-n).iso;
      await auditSeed.write({
        action: 'contact.updated',
        actor: 'owner',
        entityId: thing,
        before: { phone: `before ${n}` },
        after: { phone: `after ${n}` },
        atPrague: { day, time: '12:00:00' },
      });
    }
    const day = (n: number): string => dayFromToday(-n).iso;
    await signInOwner(page, ownerPassword, testOwner);
    const audit = new AuditLogPage(page);

    // Act 1: the page Audit with the ID of the thing
    await audit.openFromNav();
    await audit.bookingIdField.fill(thing);

    // Act 2 and assert: "from" and "to" are the day 3 days ago, so only the entry of that day is listed
    await audit.filterByPeriod({ from: day(3), to: day(3) });
    await expect(audit.cells('Změna')).toHaveText(numberedLines([3]));

    // Act 3 and assert: only "from" is the day 2 days ago: the entries of that day and of yesterday (the newest first)
    await audit.filterByPeriod({ from: day(2), to: '' });
    await expect(audit.cells('Změna')).toHaveText(numberedLines([1, 2]));

    // Act 4 and assert: only "to" is the day 3 days ago: the entries of that day and of the day before (the newest first)
    await audit.filterByPeriod({ from: '', to: day(3) });
    await expect(audit.cells('Změna')).toHaveText(numberedLines([3, 4]));

    // Assert: the database holds the four entries
    expect(await auditSeed.rowsOf(thing)).toHaveLength(4);
  },
);

// TC-18-54
// US-18/AK12: Když majitelka zvolí období od jednoho dne do druhého, pak se do výsledku započtou oba krajní dny celé, od půlnoci do půlnoci pražského času: záznam z 23:59 posledního dne a z 00:00 prvního dne ve výsledku je, záznam těsně před půlnocí před prvním dnem a těsně po půlnoci po posledním dni ve výsledku není. (zdroj: L-3/AK1)
test(
  'the period counts both end days whole, from midnight to midnight Prague time',
  { tag: ['@US-18', '@US-18/AK12', '@L-3/AK1', '@TC-18-54'] },
  async ({ page, ownerPassword, testOwner, auditSeed }) => {
    // Arrange: day A is about 10 days ago, day B two days later; when a change of the clock lies within the days around them the pair is
    // moved back by whole weeks (daysWithoutClockChange), so the test checks the period and not the change of the clock
    const { a, b } = daysWithoutClockChange(10);
    const beforeA = daysAfter(a, -1);
    const afterA = daysAfter(a, 1);
    const afterB = daysAfter(b, 1);
    const thing = newEntityId();
    const moments = [
      { n: 1, day: beforeA.iso, time: '23:59:59' },
      { n: 2, day: a.iso, time: '00:00:00' },
      { n: 3, day: afterA.iso, time: '12:00:00' },
      { n: 4, day: b.iso, time: '23:59:59' },
      { n: 5, day: afterB.iso, time: '00:00:00' },
    ];
    for (const moment of moments) {
      await auditSeed.write({
        action: 'contact.updated',
        actor: 'owner',
        entityId: thing,
        before: { phone: `before ${moment.n}` },
        after: { phone: `after ${moment.n}` },
        atPrague: { day: moment.day, time: moment.time },
      });
    }
    await signInOwner(page, ownerPassword, testOwner);
    const audit = new AuditLogPage(page);

    // Act: the period from day A to day B for the thing
    await audit.openFromNav();
    await audit.bookingIdField.fill(thing);
    await audit.filterByPeriod({ from: a.iso, to: b.iso });

    // Assert: three entries, the newest first: 23:59:59 of B, noon of the day after A, 0:00:00 of A; the two outside are not listed
    await expect(audit.cells('Změna')).toHaveText([numberedLine(4), numberedLine(3), numberedLine(2)]);
    await expect(audit.cells('Kdy')).toHaveText([whenPatternOf(b, '23:59'), whenPatternOf(afterA, '12:00'), whenPatternOf(a, '00:00')]);

    // Assert: the database holds the five entries at the exact Prague times
    const stored = await auditSeed.rowsOf(thing);
    const expected = [
      pragueInstant(beforeA.iso, '23:59').getTime() + 59_000,
      pragueInstant(a.iso, '00:00').getTime(),
      pragueInstant(afterA.iso, '12:00').getTime(),
      pragueInstant(b.iso, '23:59').getTime() + 59_000,
      pragueInstant(afterB.iso, '00:00').getTime(),
    ];
    expect(stored.map((row) => row.occurredAt.getTime())).toEqual(expected);
  },
);

// TC-18-55
// US-18/AK13: Když majitelka zvolí filtr podle typu záznamu (např. „Služba vypnuta“), pak se zobrazí jen záznamy tohoto typu. (zdroj: L-3/AK1)
test(
  'the filter by type shows only the entries of that type',
  { tag: ['@US-18', '@US-18/AK13', '@L-3/AK1', '@TC-18-55'] },
  async ({ page, ownerPassword, testOwner, auditSeed }) => {
    // Arrange: four entries of one service, each with its own unique name: two "vypnuta", one "znovu zapnuta", one "upravena"
    const thing = newEntityId();
    const names = { off1: uniqueName('QA Vypnuta A'), off2: uniqueName('QA Vypnuta B'), on: uniqueName('QA Zapnuta'), edited: uniqueName('QA Upravena') };
    const entries = [
      { action: 'service.deactivated', name: names.off1, ago: 4 },
      { action: 'service.deactivated', name: names.off2, ago: 3 },
      { action: 'service.activated', name: names.on, ago: 2 },
      { action: 'service.updated', name: names.edited, ago: 1 },
    ];
    for (const entry of entries) {
      await auditSeed.write({ action: entry.action, actor: 'owner', entityId: thing, after: { name: entry.name }, agoMinutes: entry.ago });
    }
    await signInOwner(page, ownerPassword, testOwner);
    const audit = new AuditLogPage(page);

    // Act: the ID of the thing, the type "Služba vypnuta", "Zobrazit"
    await audit.openFromNav();
    await audit.filterByAction(ACTION_TEXT['service.deactivated'], thing);

    // Assert: exactly the two entries "vypnuta", and none of the other two
    await expect(audit.rows).toHaveCount(2);
    await expect(audit.cells('Co')).toHaveText([/^Služba vypnuta/, /^Služba vypnuta/]);
    await expect(audit.rowWith(names.off1)).toHaveCount(1);
    await expect(audit.rowWith(names.off2)).toHaveCount(1);
    await expect(audit.rowWith(names.on)).toHaveCount(0);
    await expect(audit.rowWith(names.edited)).toHaveCount(0);
    expect((await auditSeed.rowsOf(thing)).map((row) => row.action)).toEqual(['service.deactivated', 'service.deactivated', 'service.activated', 'service.updated']);
  },
);

// TC-18-56
// US-18/AK14: Když majitelka zobrazí historii rezervace v auditu (filtr podle rezervace), pak se zobrazí jen záznamy této rezervace (např. vytvoření, potvrzení, úpravy, zrušení); test se k filtru dostane odkazem „Historie rezervace v auditu“ z detailu rezervace, ne ručním zadáním ID. (zdroj: L-3/AK1)
test(
  'the link in the detail of a booking shows the history of that booking only',
  { tag: ['@US-18', '@US-18/AK14', '@L-3/AK1', '@TC-18-56'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testBookings, auditSeed }) => {
    // Arrange: bookings A (confirmed) and B (pending) with unique names; four entries of A, a minute apart, one of B
    const service = await newService(testServices);
    const day = await emptyOpenDay(db);
    const nameA = uniqueName('QA Audit rezervace A');
    const nameB = uniqueName('QA Audit rezervace B');
    const common = { service, isoDay: day.iso, location: 'studio', address: null } as const;
    const a = await testBookings.insertOccupying({ ...common, from: '10:00', to: '11:00', status: 'confirmed', customerName: nameA, customerPhone: uniquePhone() });
    const b = await testBookings.insertOccupying({ ...common, from: '12:00', to: '13:00', status: 'pending', customerName: nameB, customerPhone: uniquePhone() });
    await auditSeed.write({ action: 'booking.created', actor: 'client', entityId: a, after: { status: 'pending' }, agoMinutes: 4 });
    await auditSeed.write({ action: 'booking.confirmed', actor: 'owner', entityId: a, before: { status: 'pending' }, after: { status: 'confirmed' }, agoMinutes: 3 });
    await auditSeed.write({ action: 'booking.updated', actor: 'owner', entityId: a, after: { changedPersonal: 'note' }, agoMinutes: 2 });
    await auditSeed.write({
      action: 'booking.cancelled',
      actor: 'owner',
      entityId: a,
      before: { status: 'confirmed' },
      after: { status: 'cancelled', cancelledBy: 'owner' },
      agoMinutes: 1,
    });
    await auditSeed.write({ action: 'booking.created', actor: 'client', entityId: b, after: { status: 'pending' }, agoMinutes: 1 });
    await signInOwner(page, ownerPassword, testOwner);

    // Act: the detail of A and its link "Historie rezervace v auditu"
    await new OwnerBookingDetailPage(page).open(a);
    const audit = new AuditLogPage(page);
    await audit.followBookingHistory();

    // Assert: exactly four entries of A, the newest on top (cancelled, updated, confirmed, new), each with the name of A; none of B
    await expect(audit.rows).toHaveCount(4);
    await expect(audit.cells('Co')).toHaveText([/^Rezervace zrušena/, /^Rezervace upravena/, /^Rezervace potvrzena/, /^Nová rezervace/]);
    await expect(audit.rowWith(nameA)).toHaveCount(4);
    await expect(audit.rowWith(nameB)).toHaveCount(0);
    expect(await auditSeed.rowsOf(a)).toHaveLength(4);
    expect(await auditSeed.rowsOf(b)).toHaveLength(1);
  },
);

// TC-18-63
// US-18/AK20: Když filtr obsahuje neplatný údaj (např. chybné datum), pak se místo výpisu ukáže hláška o neplatném filtru (bez seznamu záznamů) a stránka nespadne. (zdroj: L-3/AK1)
test(
  'a wrong value in the filter shows a message instead of the list and the page does not fail',
  { tag: ['@US-18', '@US-18/AK20', '@L-3/AK1', '@TC-18-63'] },
  async ({ page, ownerPassword, testOwner, auditSeed }) => {
    // Arrange: one entry of the test, so the list of step 6 is not empty
    await auditSeed.write({ action: 'contact.updated', actor: 'owner', entityId: newEntityId(), after: { phone: '777 000 111' }, agoMinutes: 1 });
    await signInOwner(page, ownerPassword, testOwner);
    const audit = new AuditLogPage(page);

    // Act and assert, steps 1 to 5: a wrong date "od", a day that does not exist in "do", a wrong client, a wrong page, a wrong type
    const wrongFilters = ['?od=neni-datum', '?do=2026-02-31', '?klient=neni-klient', '?strana=abc', '?typ=neplatny'];
    for (const query of wrongFilters) {
      const status = await audit.open(query);
      expect(status, `the answer to ${query}`).toBeLessThan(400);
      await expect(audit.heading, query).toBeVisible();
      await expect(audit.filterForm, query).toBeVisible();
      await expect(audit.invalidFilterAlert, query).toBeVisible();
      await expect(audit.rows, query).toHaveCount(0);
      await expect(audit.tableRegion, query).toHaveCount(0);
      await expect(audit.paging, query).toHaveCount(0);
    }

    // Act and assert, step 6: no filter shows the heading, the filter and a table with at least one row, and no message
    const status = await audit.open();
    expect(status).toBeLessThan(400);
    await expect(audit.heading).toBeVisible();
    await expect(audit.filterForm).toBeVisible();
    await expect(audit.rows.first()).toBeVisible();
    await expect(audit.invalidFilterAlert).toHaveCount(0);
  },
);
