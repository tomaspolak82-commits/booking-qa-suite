// US-18 AK1, AK2, AK7, AK8: the audit list as a whole (columns, order, Czech texts of the types, names of bookings).
// Test cases: docs/test-cases/US-18-vypis-a-obsah-zaznamu.md (TC-18-01, TC-18-02, TC-18-07, TC-18-08).
import {
  ACTION_TEXT,
  ACTOR_TEXT,
  ALL_ACTIONS,
  ANY_ACTION_TEXT,
  COLUMNS,
  CUTOFF_LABEL,
  DELETED_BOOKING_TEXT,
  STATUS_CHANGE_LINE,
  STATUS_PENDING_LINE,
} from '../../data/us18';
import { AuditLogPage } from '../../pages/audit-log-page';
import { openDayAfter, pragueInstant } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { signInOwner } from '../../support/overview-session';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { newEntityId, whenPattern } from '../../support/us18-audit';
import { expect, test } from '../../support/us18-pipeline-fixtures';
import { emptyOpenDay, minimalValues, newService } from '../../support/us18-prepare';

// A name of a code, e.g. "booking.confirmed": the owner must never read one.
const CODE_LIKE = /\b[a-z]+\.[a-z_]+\b/;

// TC-18-01
// US-18/AK1: Když majitelka otevře stránku Audit, pak vidí výpis záznamů, u každého kdy, kdo (klient nebo majitelka), co a změnu, seřazený od nejnovějšího. (zdroj: M-9, M-9/AK1, L-1)
test(
  'the list has the columns when, who, what and change, and runs from the newest entry',
  { tag: ['@US-18', '@US-18/AK1', '@M-9/AK1', '@TC-18-01'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testBookings, auditSeed }) => {
    // Arrange: a booking and three entries with distinct times, written newest first so id order opposes occurred_at order
    const service = await newService(testServices);
    const day = await emptyOpenDay(db);
    const name = uniqueName('QA Audit klient');
    const bookingId = await testBookings.insertOccupying({
      service,
      isoDay: day.iso,
      from: '10:00',
      to: '11:00',
      status: 'pending',
      location: 'studio',
      address: null,
      customerName: name,
      customerPhone: uniquePhone(),
    });
    const token = uniqueName('QA pravidla');
    const rulesEntity = newEntityId();
    const startsAt = pragueInstant(day.iso, '10:00').toISOString();
    const rules = await auditSeed.write({
      action: 'rules.updated',
      actor: 'owner',
      entityId: rulesEntity,
      before: { cutoffHour: '18' },
      after: { cutoffHour: `17 ${token}` },
      agoMs: 0,
    });
    const confirmed = await auditSeed.write({
      action: 'booking.confirmed',
      actor: 'owner',
      entityId: bookingId,
      before: { status: 'pending' },
      after: { status: 'confirmed' },
      agoMs: 2000,
    });
    const created = await auditSeed.write({
      action: 'booking.created',
      actor: 'client',
      entityId: bookingId,
      after: { status: 'pending', startsAt, location: 'studio', source: 'web' },
      agoMs: 4000,
    });
    expect(rules.id).toBeLessThan(confirmed.id);
    expect(confirmed.id).toBeLessThan(created.id);
    expect(rules.occurredAt.getTime()).toBeGreaterThan(confirmed.occurredAt.getTime());
    expect(confirmed.occurredAt.getTime()).toBeGreaterThan(created.occurredAt.getTime());
    await signInOwner(page, ownerPassword, testOwner);
    const audit = new AuditLogPage(page);

    // Act: the owner opens the page Audit from the menu
    await audit.openFromNav();

    // Assert: the columns, and the three rows of the test on the first page
    await expect(audit.columnHeaders).toHaveText([...COLUMNS]);
    const createdRow = audit.rowWith(name).filter({ hasText: ACTION_TEXT['booking.created'] });
    const confirmedRow = audit.rowWith(name).filter({ hasText: ACTION_TEXT['booking.confirmed'] });
    const rulesRow = audit.rowWith(token);
    await expect(createdRow).toHaveCount(1);
    await expect(confirmedRow).toHaveCount(1);
    await expect(rulesRow).toHaveCount(1);

    // Assert: the order of the three rows is from the newest (rows of other tests may lie between them)
    const rulesAt = await audit.positionOfRow(token);
    const confirmedAt = await audit.positionOfRow(name, ACTION_TEXT['booking.confirmed']);
    const createdAt = await audit.positionOfRow(name, ACTION_TEXT['booking.created']);
    expect(rulesAt).toBeGreaterThanOrEqual(0);
    expect(rulesAt).toBeLessThan(confirmedAt);
    expect(confirmedAt).toBeLessThan(createdAt);

    // Assert: when (computed by the test from the stored instant), who and what of each row
    await expect(audit.cell(createdRow, 'Kdy')).toHaveText(whenPattern(created.occurredAt));
    await expect(audit.cell(confirmedRow, 'Kdy')).toHaveText(whenPattern(confirmed.occurredAt));
    await expect(audit.cell(rulesRow, 'Kdy')).toHaveText(whenPattern(rules.occurredAt));
    await expect(audit.cell(createdRow, 'Kdo')).toHaveText(ACTOR_TEXT.client);
    await expect(audit.cell(confirmedRow, 'Kdo')).toHaveText(ACTOR_TEXT.owner);
    await expect(audit.cell(rulesRow, 'Kdo')).toHaveText(ACTOR_TEXT.owner);
    await expect(audit.cell(rulesRow, 'Co')).toContainText(ACTION_TEXT['rules.updated']);

    // Assert: before and after for the rules, only the values after for a new booking, the change of the state for a confirmation
    await expect(audit.changeLine(rulesRow, `${CUTOFF_LABEL}: 18 → 17 ${token}`)).toHaveCount(1);
    await expect(audit.changeLine(createdRow, STATUS_PENDING_LINE)).toHaveCount(1);
    await expect(audit.changeLine(createdRow, '→')).toHaveCount(0);
    await expect(audit.changeLine(confirmedRow, STATUS_CHANGE_LINE)).toHaveCount(1);

    // Assert: the database holds the rows with the actors written
    const stored = await auditSeed.rowsOf(bookingId);
    expect(stored.map((row) => [row.action, row.actor])).toEqual([
      ['booking.created', 'client'],
      ['booking.confirmed', 'owner'],
    ]);
    expect((await auditSeed.rowsOf(rulesEntity)).map((row) => [row.action, row.actor])).toEqual([['rules.updated', 'owner']]);
  },
);

// TC-18-02
// US-18/AK2: Když aplikace zapíše záznam jakéhokoli typu (rezervace, klienti, poznámky, služby, rozvrh, pravidla, kontakt, blokace), pak se ve výpisu ukáže česky srozumitelným textem typu (např. „Rezervace potvrzena“, „Služba vypnuta“), nikdy jako holý kód typu `booking.confirmed`. (zdroj: M-9/AK1, L-1)
test(
  'every type of entry is shown in Czech and never as a code',
  { tag: ['@US-18', '@US-18/AK2', '@M-9/AK1', '@TC-18-02'] },
  async ({ page, ownerPassword, testOwner, auditSeed }) => {
    // Arrange: one entry of each of the 22 types about one thing
    const thing = newEntityId();
    const serviceName = uniqueName('QA Audit sluzba');
    for (const action of ALL_ACTIONS) {
      const actor = action === 'booking.created' ? 'client' : 'owner';
      await auditSeed.write({ action, actor, entityId: thing, ...minimalValues(action, serviceName), agoMinutes: 1 });
    }
    await signInOwner(page, ownerPassword, testOwner);
    const audit = new AuditLogPage(page);

    // Act: the owner filters the list by the ID of the thing
    await audit.openFromNav();
    await audit.filterByBookingId(thing);

    // Assert: 22 rows, each with a text of its type that is no code, no two alike
    await expect(audit.rows).toHaveCount(22);
    const texts = await audit.cells('Co').allInnerTexts();
    expect(texts).toHaveLength(22);
    expect(new Set(texts).size).toBe(22);
    for (const text of texts) expect(text, `the text "${text}" is a code`).not.toMatch(CODE_LIKE);
    // The name of the type without the subject in brackets behind it: present and no two types alike
    const typeNames = texts.map((text) => text.replace(/\s*\([^()]*\)\s*$/, '').trim());
    for (const [index, name] of typeNames.entries()) expect(name, `the entry "${texts[index]}" has no name of its type`).not.toBe('');
    expect(new Set(typeNames).size, `the names of the types: ${typeNames.join(' | ')}`).toBe(22);
    expect(texts.some((text) => text.includes(ACTION_TEXT['booking.confirmed']))).toBe(true);
    expect(texts.some((text) => text.includes(ACTION_TEXT['service.deactivated']))).toBe(true);

    // Assert: the choice of the type offers "any type" and 22 Czech names, no code
    const options = await audit.actionOptionTexts();
    expect(options).toHaveLength(23);
    expect(options).toContain(ANY_ACTION_TEXT);
    for (const option of options) expect(option, `the option "${option}" is a code`).not.toMatch(CODE_LIKE);
    // The 22 offered names are exactly the 22 names of the types in the table (so none is empty or offered twice)
    const offered = options.filter((option) => option !== ANY_ACTION_TEXT).map((option) => option.trim());
    expect(offered.sort()).toEqual([...typeNames].sort());

    // Assert: the database holds 22 rows, each of another type
    const stored = await auditSeed.rowsOf(thing);
    expect(new Set(stored.map((row) => row.action)).size).toBe(22);
  },
);

// TC-18-07
// US-18/AK7: Když záznam patří k rezervaci, která stále existuje, pak výpis u něj ukáže jméno klienta z rezervace. (zdroj: L-1)
test(
  'an entry of an existing booking shows the name of the client of that booking',
  { tag: ['@US-18', '@US-18/AK7', '@L-1', '@TC-18-07'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testBookings, auditSeed }) => {
    // Arrange: two bookings with different names, newer entry of the second written before older entry of the first so id opposes time
    const service = await newService(testServices);
    const dayOne = await emptyOpenDay(db);
    const dayTwo = openDayAfter(dayOne);
    await requireEmptyDays(db, [dayTwo.iso]);
    const nameOne = uniqueName('QA Audit prvni');
    const nameTwo = uniqueName('QA Audit druhy');
    const common = { service, from: '10:00', to: '11:00', location: 'studio', address: null } as const;
    const one = await testBookings.insertOccupying({ ...common, isoDay: dayOne.iso, status: 'pending', customerName: nameOne, customerPhone: uniquePhone() });
    const two = await testBookings.insertOccupying({ ...common, isoDay: dayTwo.iso, status: 'confirmed', customerName: nameTwo, customerPhone: uniquePhone() });
    const twoEntry = await auditSeed.write({ action: 'booking.confirmed', actor: 'owner', entityId: two, before: { status: 'pending' }, after: { status: 'confirmed' }, agoMs: 0 });
    const oneEntry = await auditSeed.write({ action: 'booking.created', actor: 'client', entityId: one, after: { status: 'pending' }, agoMs: 2000 });
    expect(twoEntry.id).toBeLessThan(oneEntry.id);
    expect(twoEntry.occurredAt.getTime()).toBeGreaterThan(oneEntry.occurredAt.getTime());
    await signInOwner(page, ownerPassword, testOwner);

    // Act: the owner opens the page Audit
    const audit = new AuditLogPage(page);
    await audit.openFromNav();

    // Assert: both rows are on the first page, each with the name of its own booking, and the second booking is above the first
    await expect(audit.rowOfBooking(one)).toHaveCount(1);
    await expect(audit.rowOfBooking(two)).toHaveCount(1);
    await expect(audit.nameLinkIn(audit.rowOfBooking(one))).toHaveText(nameOne);
    await expect(audit.nameLinkIn(audit.rowOfBooking(two))).toHaveText(nameTwo);
    const positionOne = await audit.positionOfBooking(one);
    const positionTwo = await audit.positionOfBooking(two);
    expect(positionTwo).toBeGreaterThanOrEqual(0);
    expect(positionTwo).toBeLessThan(positionOne);
  },
);

// TC-18-08
// US-18/AK8: Když byla rezervace smazána, pak výpis u jejích záznamů ukáže místo jména „smazaná rezervace“. (zdroj: L-1, M-9/AK1)
test(
  'after the booking is deleted the entries show "smazaná rezervace" instead of the name',
  { tag: ['@US-18', '@US-18/AK8', '@L-1', '@TC-18-08'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testBookings, auditSeed }) => {
    // Arrange: a booking with a unique name and two entries of it
    const service = await newService(testServices);
    const day = await emptyOpenDay(db);
    const name = uniqueName('QA Audit smazani');
    const bookingId = await testBookings.insertOccupying({
      service,
      isoDay: day.iso,
      from: '10:00',
      to: '11:00',
      status: 'confirmed',
      location: 'studio',
      address: null,
      customerName: name,
      customerPhone: uniquePhone(),
    });
    await auditSeed.write({ action: 'booking.created', actor: 'client', entityId: bookingId, after: { status: 'pending' }, agoMinutes: 2 });
    await auditSeed.write({ action: 'booking.confirmed', actor: 'owner', entityId: bookingId, before: { status: 'pending' }, after: { status: 'confirmed' }, agoMinutes: 1 });
    await signInOwner(page, ownerPassword, testOwner);
    const audit = new AuditLogPage(page);

    // Act 1: the list filtered by the booking
    await audit.openFromNav();
    await audit.filterByBookingId(bookingId);

    // Assert 1: both rows show the name of the client
    await expect(audit.rows).toHaveCount(2);
    await expect(audit.cells('Co')).toHaveText([new RegExp(name), new RegExp(name)]);

    // Act 2 and 3: the booking is deleted, the same filter is opened again
    await auditSeed.deleteBooking(bookingId);
    await audit.open(`?rezervace=${bookingId}`);

    // Assert 2: both rows show "smazaná rezervace", the name is nowhere on the page, the entries stayed
    await expect(audit.rows).toHaveCount(2);
    await expect(audit.cells('Co')).toHaveText([new RegExp(DELETED_BOOKING_TEXT), new RegExp(DELETED_BOOKING_TEXT)]);
    await expect(audit.wholePage).not.toContainText(name);
    expect(await auditSeed.bookingExists(bookingId)).toBe(false);
    expect(await auditSeed.rowsOf(bookingId)).toHaveLength(2);
  },
);
