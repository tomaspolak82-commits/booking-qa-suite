// US-18 AK17 to AK19: the history of a client in the audit (the card, its notes and the bookings assigned to it now).
// Test cases: docs/test-cases/US-18-strankovani-a-filtry.md (TC-18-59, TC-18-60, TC-18-61, TC-18-62).
import { DELETED_BOOKING_TEXT } from '../../data/us18';
import { AuditLogPage } from '../../pages/audit-log-page';
import { OwnerBookingDetailPage } from '../../pages/owner-booking-detail-page';
import { OwnerClientCardPage } from '../../pages/owner-client-card-page';
import { signInOwner } from '../../support/overview-session';
import { newEntityId, oneTo, whenPattern } from '../../support/us18-audit';
import { expect, test } from '../../support/us18-pipeline-fixtures';
import { emptyOpenDay, newService } from '../../support/us18-prepare';

const noteValues = (changed?: string): Record<string, string> => ({ noteId: newEntityId(), noteDate: '2026-12-01', ...(changed ? { changed } : {}) });

// TC-18-59
// US-18/AK17: Když majitelka otevře historii klienta v auditu (filtr podle klienta), pak ukáže záznamy jeho karty, jeho poznámek (i smazaných) a rezervací, které jsou k němu přiřazené právě teď, v pořadí nejnovější první a po 50 záznamech na stránku. (zdroj: L-3/AK2)
test(
  'the history of a client has its card, its notes and its bookings, the newest first',
  { tag: ['@US-18', '@US-18/AK17', '@L-3/AK2', '@TC-18-59'] },
  async ({ page, db, ownerPassword, testOwner, testServices, clientCards, auditSeed }) => {
    // Arrange: clients K and L; booking R1 of K, R2 of nobody, R3 of L
    const service = await newService(testServices);
    const day = await emptyOpenDay(db);
    const k = await clientCards.create();
    const l = await clientCards.create();
    const r1 = await clientCards.addBooking({ service, clientId: k.id, isoDay: day.iso, from: '08:00', to: '09:00', status: 'confirmed' });
    const r2 = await clientCards.addBooking({ service, clientId: null, isoDay: day.iso, from: '10:00', to: '11:00', status: 'pending' });
    const r3 = await clientCards.addBooking({ service, clientId: l.id, isoDay: day.iso, from: '12:00', to: '13:00', status: 'pending' });
    // The entries, the oldest first (the minutes ago): the card of K, a note added, changed, deleted; R1 new, confirmed, assigned
    await auditSeed.write({ action: 'client.created', actor: 'owner', entityId: k.id, agoMinutes: 10 });
    await auditSeed.write({ action: 'note.created', actor: 'owner', entityId: k.id, after: noteValues(), agoMinutes: 9 });
    await auditSeed.write({ action: 'note.updated', actor: 'owner', entityId: k.id, after: noteValues('text'), agoMinutes: 8 });
    await auditSeed.write({ action: 'note.deleted', actor: 'owner', entityId: k.id, before: noteValues(), agoMinutes: 7 });
    await auditSeed.write({ action: 'booking.created', actor: 'client', entityId: r1.id, after: { status: 'pending' }, agoMinutes: 6 });
    await auditSeed.write({ action: 'booking.confirmed', actor: 'owner', entityId: r1.id, before: { status: 'pending' }, after: { status: 'confirmed' }, agoMinutes: 5 });
    await auditSeed.write({ action: 'booking.client_assigned', actor: 'owner', entityId: r1.id, after: { clientId: k.id }, agoMinutes: 4 });
    await auditSeed.write({ action: 'booking.created', actor: 'client', entityId: r2.id, after: { status: 'pending' }, agoMinutes: 3 });
    await auditSeed.write({ action: 'client.created', actor: 'owner', entityId: l.id, agoMinutes: 2 });
    await auditSeed.write({ action: 'booking.created', actor: 'client', entityId: r3.id, after: { status: 'pending' }, agoMinutes: 1 });
    await signInOwner(page, ownerPassword, testOwner);

    // Act: the card of K and its link "Historie klienta v auditu"
    await new OwnerClientCardPage(page).open(k.id);
    const audit = new AuditLogPage(page);
    await audit.followClientHistory();

    // Assert: seven entries, the newest first; nothing of R2, of L or of R3
    await expect(audit.rows).toHaveCount(7);
    await expect(audit.cells('Co')).toHaveText([
      /^Rezervace přiřazena klientovi/,
      /^Rezervace potvrzena/,
      /^Nová rezervace/,
      /^Poznámka smazána/,
      /^Poznámka změněna/,
      /^Poznámka přidána/,
      /^Nový klient v kartotéce/,
    ]);
    await expect(audit.rowWith(r2.customerName)).toHaveCount(0);
    await expect(audit.rowWith(r3.customerName)).toHaveCount(0);
    await expect(audit.rowWith(l.name)).toHaveCount(0);

    // Assert: the database holds ten entries, seven of K and R1
    const ofK = (await auditSeed.rowsOf(k.id)).length + (await auditSeed.rowsOf(r1.id)).length;
    const others = (await auditSeed.rowsOf(l.id)).length + (await auditSeed.rowsOf(r2.id)).length + (await auditSeed.rowsOf(r3.id)).length;
    expect(ofK).toBe(7);
    expect(others).toBe(3);
  },
);

// TC-18-60
// US-18/AK17: Když majitelka otevře historii klienta v auditu (filtr podle klienta), pak ukáže záznamy jeho karty, jeho poznámek (i smazaných) a rezervací, které jsou k němu přiřazené právě teď, v pořadí nejnovější první a po 50 záznamech na stránku. (zdroj: L-3/AK2)
test(
  'the history of a client has 50 entries a page',
  { tag: ['@US-18', '@US-18/AK17', '@L-3/AK2', '@TC-18-60'] },
  async ({ page, db, ownerPassword, testOwner, testServices, clientCards, auditSeed }) => {
    // Arrange: client K with booking R; 51 entries alternating between the card of K (26, odd) and R (25, even), a minute apart
    const service = await newService(testServices);
    const day = await emptyOpenDay(db);
    const k = await clientCards.create();
    const r = await clientCards.addBooking({ service, clientId: k.id, isoDay: day.iso, from: '10:00', to: '11:00', status: 'confirmed' });
    const base = await auditSeed.minuteBase();
    const instantOf = (minutesAgo: number): Date => new Date(base.getTime() - minutesAgo * 60_000);
    for (const minutesAgo of oneTo(51)) {
      const at = instantOf(minutesAgo);
      if (minutesAgo % 2 === 1) await auditSeed.write({ action: 'note.updated', actor: 'owner', entityId: k.id, after: noteValues('text'), at });
      else await auditSeed.write({ action: 'booking.updated', actor: 'owner', entityId: r.id, after: { changedPersonal: 'note' }, at });
    }
    await signInOwner(page, ownerPassword, testOwner);

    // Act 1: the card of K and its history
    await new OwnerClientCardPage(page).open(k.id);
    const audit = new AuditLogPage(page);
    await audit.followClientHistory();

    // Assert 1: the 50 newest entries, the newest first, and a link to older entries
    await expect(audit.rows).toHaveCount(50);
    await expect(audit.cells('Kdy')).toHaveText(oneTo(50).map((minutesAgo) => whenPattern(instantOf(minutesAgo))));
    await expect(audit.olderLink).toBeVisible();

    // Act 2: older entries
    await audit.followOlder();

    // Assert 2: the one oldest entry, a link to newer entries and none to older
    await expect(audit.rows).toHaveCount(1);
    await expect(audit.cells('Kdy')).toHaveText([whenPattern(instantOf(51))]);
    await expect(audit.pageNumber(2)).toBeVisible();
    await expect(audit.newerLink).toBeVisible();
    await expect(audit.olderLink).toHaveCount(0);

    // Assert: the database holds 51 entries at 51 different times
    expect((await auditSeed.rowsOf(k.id)).length + (await auditSeed.rowsOf(r.id)).length).toBe(51);
  },
);

// TC-18-61
// US-18/AK18: Když majitelka přeřadí rezervaci z klienta A na klienta B, pak se celá historie té rezervace (i záznamy z doby před přeřazením) ukáže ve filtru klienta B a ve filtru klienta A už ne. (zdroj: L-3/AK2)
test(
  'after a booking is assigned to another client its whole history goes with it',
  { tag: ['@US-18', '@US-18/AK18', '@L-3/AK2', '@TC-18-61'] },
  async ({ page, db, ownerPassword, testOwner, testServices, clientCards, auditSeed }) => {
    // Arrange: clients A and B; confirmed booking R of A with the entries "new" and "confirmed"; a note of A, the card of B
    const service = await newService(testServices);
    const day = await emptyOpenDay(db);
    const a = await clientCards.create();
    const b = await clientCards.create();
    const r = await clientCards.addBooking({ service, clientId: a.id, isoDay: day.iso, from: '10:00', to: '11:00', status: 'confirmed' });
    await auditSeed.write({ action: 'booking.created', actor: 'client', entityId: r.id, after: { status: 'pending' }, agoMinutes: 5 });
    const confirmedValues = { status: 'confirmed', clientId: a.id };
    await auditSeed.write({ action: 'booking.confirmed', actor: 'owner', entityId: r.id, before: { status: 'pending' }, after: confirmedValues, agoMinutes: 4 });
    await auditSeed.write({ action: 'note.created', actor: 'owner', entityId: a.id, after: noteValues(), agoMinutes: 3 });
    await auditSeed.write({ action: 'client.created', actor: 'owner', entityId: b.id, agoMinutes: 2 });
    await signInOwner(page, ownerPassword, testOwner);

    // Act 1 and 2: the detail of R, the client B chosen and saved
    const detail = new OwnerBookingDetailPage(page);
    await detail.open(r.id);
    await detail.chooseClient(r.customerName, b.id);
    const { answer } = await detail.startAssign();
    await answer;
    await expect.poll(async () => (await clientCards.bookingState(r.id))?.clientId).toBe(b.id);

    // Act 3: the history of B
    const card = new OwnerClientCardPage(page);
    await card.open(b.id);
    const audit = new AuditLogPage(page);
    await audit.followClientHistory();

    // Assert 3: the new entry of the assignment, the card of B and the two old entries of R
    await expect(audit.rows).toHaveCount(4);
    await expect(audit.cells('Co')).toHaveText([/^Rezervace přiřazena klientovi/, /^Nový klient v kartotéce/, /^Rezervace potvrzena/, /^Nová rezervace/]);

    // Act 4: the history of A
    await card.open(a.id);
    await audit.followClientHistory();

    // Assert 4: only the note of A, nothing of R
    await expect(audit.rows).toHaveCount(1);
    await expect(audit.cells('Co')).toHaveText([/^Poznámka přidána/]);
    await expect(audit.rowWith(r.customerName)).toHaveCount(0);

    // Assert: the database: R belongs to B and exactly one entry of the assignment was added
    expect((await clientCards.bookingState(r.id))?.clientId).toBe(b.id);
    const assigned = (await auditSeed.rowsOf(r.id)).filter((row) => row.action === 'booking.client_assigned');
    expect(assigned).toHaveLength(1);
    expect(assigned[0].before?.clientId).toBe(a.id);
    expect(assigned[0].after?.clientId).toBe(b.id);
  },
);

// TC-18-62
// US-18/AK19: Když byla rezervace smazána, pak ji filtr podle klienta nenajde, i když k němu dříve patřila. (zdroj: L-3/AK2)
test(
  'the filter by client does not find a deleted booking',
  { tag: ['@US-18', '@US-18/AK19', '@L-3/AK2', '@TC-18-62'] },
  async ({ page, db, ownerPassword, testOwner, testServices, clientCards, auditSeed }) => {
    // Arrange: client K with booking R; entries "new" and "confirmed" of R and "new client" of K
    const service = await newService(testServices);
    const day = await emptyOpenDay(db);
    const k = await clientCards.create();
    const r = await clientCards.addBooking({ service, clientId: k.id, isoDay: day.iso, from: '10:00', to: '11:00', status: 'confirmed' });
    await auditSeed.write({ action: 'booking.created', actor: 'client', entityId: r.id, after: { status: 'pending' }, agoMinutes: 3 });
    await auditSeed.write({ action: 'booking.confirmed', actor: 'owner', entityId: r.id, before: { status: 'pending' }, after: { status: 'confirmed' }, agoMinutes: 2 });
    await auditSeed.write({ action: 'client.created', actor: 'owner', entityId: k.id, agoMinutes: 1 });
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);
    const audit = new AuditLogPage(page);

    // Act 1 and assert: the history of K has three entries
    await card.open(k.id);
    await audit.followClientHistory();
    await expect(audit.rows).toHaveCount(3);
    await expect(audit.cells('Co')).toHaveText([/^Nový klient v kartotéce/, /^Rezervace potvrzena/, /^Nová rezervace/]);

    // Act 2 and 3: R is deleted, the history of K is opened again
    await auditSeed.deleteBooking(r.id);
    await card.open(k.id);
    await audit.followClientHistory();

    // Assert 3: only the card of K, nothing of R
    await expect(audit.rows).toHaveCount(1);
    await expect(audit.cells('Co')).toHaveText([/^Nový klient v kartotéce/]);
    await expect(audit.rowWith(r.customerName)).toHaveCount(0);

    // Act 4: the filter of the client is cancelled and the ID of R is written
    await audit.followAnyClient();
    await audit.filterByBookingId(r.id);

    // Assert 4: the entries of R are still there and show "smazaná rezervace" instead of a name
    await expect(audit.rows).toHaveCount(2);
    await expect(audit.cells('Co')).toHaveText([new RegExp(DELETED_BOOKING_TEXT), new RegExp(DELETED_BOOKING_TEXT)]);
    await expect(audit.wholePage).not.toContainText(r.customerName);
    expect(await auditSeed.bookingExists(r.id)).toBe(false);
    expect(await auditSeed.rowsOf(r.id)).toHaveLength(2);
  },
);
