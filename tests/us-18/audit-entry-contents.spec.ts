// US-18 AK3 to AK6: what the entries of the audit say about a confirmation, the working hours, a note and a personal value.
// Test cases: docs/test-cases/US-18-vypis-a-obsah-zaznamu.md (TC-18-03 to TC-18-06).
import {
  ACTION_TEXT,
  ACTOR_TEXT,
  PERSONAL_CHANGED_PREFIX,
  PERSONAL_FIELD,
  SAVED_TEXT,
  STATUS_CHANGE_LINE,
  WEEKDAY_NAMES,
} from '../../data/us18';
import { AuditBookingEdit } from '../../pages/audit-booking-edit';
import { AuditLogPage } from '../../pages/audit-log-page';
import { OwnerBookingDetailPage } from '../../pages/owner-booking-detail-page';
import { OwnerClientCardPage } from '../../pages/owner-client-card-page';
import { OwnerOverviewPage } from '../../pages/owner-overview-page';
import { OwnerSettingsPage } from '../../pages/owner-settings-page';
import { signInOwner } from '../../support/overview-session';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { nextWednesday } from '../../support/us18-audit';
import { expect, test } from '../../support/us18-pipeline-fixtures';
import { emptyOpenDay, newService } from '../../support/us18-prepare';

// TC-18-03
// US-18/AK3: Když majitelka potvrdí čekající rezervaci, pak ve výpisu přibude česky srozumitelný záznam o potvrzení (např. „Rezervace potvrzena“) od majitelky se změnou stavu „čeká na potvrzení → potvrzená“. (zdroj: M-9/AK1, L-1, L-1/AK2)
test(
  'confirming a pending booking adds an entry by the owner with the change of the state',
  { tag: ['@US-18', '@US-18/AK3', '@L-1/AK2', '@TC-18-03'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testBookings, clientCards, auditSeed }) => {
    // Arrange: a pending booking at the studio with a unique name and phone, nobody in the card file with them
    const service = await newService(testServices);
    const day = await emptyOpenDay(db);
    const name = uniqueName('QA Audit potvrzeni');
    const phone = uniquePhone();
    const bookingId = await testBookings.insertOccupying({
      service,
      isoDay: day.iso,
      from: '10:00',
      to: '11:00',
      status: 'pending',
      location: 'studio',
      address: null,
      customerName: name,
      customerPhone: phone,
    });
    auditSeed.track(bookingId);
    auditSeed.trackClientPhone(phone);
    expect(await auditSeed.rowsOf(bookingId)).toHaveLength(0);
    await signInOwner(page, ownerPassword, testOwner);

    // Act 1: confirm in the bar of pending bookings, the client left as offered ("Nový klient")
    const overview = new OwnerOverviewPage(page);
    await overview.open();
    await overview.confirmFromBar(name);
    await expect(overview.pendingRow(name)).toHaveCount(0);

    // Act 2 and 3: the detail of the booking and its history in the audit
    await new OwnerBookingDetailPage(page).open(bookingId);
    const audit = new AuditLogPage(page);
    await audit.followBookingHistory();

    // Assert: one new entry of the booking, by the owner, with the change of the state
    await expect(audit.rows).toHaveCount(1);
    await expect(audit.cell(audit.rows, 'Co')).toContainText(ACTION_TEXT['booking.confirmed']);
    await expect(audit.cell(audit.rows, 'Kdo')).toHaveText(ACTOR_TEXT.owner);
    await expect(audit.changeLine(audit.rows, STATUS_CHANGE_LINE)).toHaveCount(1);

    // Assert: the database: the booking is confirmed, belongs to the new card and has exactly one entry of the confirmation by the owner
    const state = await clientCards.bookingState(bookingId);
    expect(state?.status).toBe('confirmed');
    if (!state?.clientId) throw new Error('the confirmed booking has no card of a client');
    expect((await clientCards.requireCard(state.clientId)).phone).toBe(phone);
    const stored = await auditSeed.rowsOf(bookingId);
    expect(stored.map((entry) => [entry.action, entry.actor])).toEqual([['booking.confirmed', 'owner']]);
  },
);

// TC-18-04
// US-18/AK4: Když majitelka změní pracovní dobu středy z 9:00–17:00 na 10:00–18:00, pak záznam ve výpisu obsahuje den (středa) a původní i nové časy před → po; přesné znění záznamu se nekontroluje, jen den a hodnoty před → po. (zdroj: L-1, M-9/AK1)
test(
  'changing the working hours of Wednesday is in the list with the day and the times before and after',
  { tag: ['@US-18', '@US-18/AK4', '@M-9/AK1', '@TC-18-04'] },
  async ({ page, ownerPassword, testOwner, testSettings, auditSeed }) => {
    // Arrange: Wednesday is open from 9:00 to 17:00; the highest id of the log is remembered for the cleanup
    await testSettings.setWeekday(nextWednesday().iso, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const mark = await auditSeed.markSchedule();
    await signInOwner(page, ownerPassword, testOwner);

    // Act 1 to 3: change the hours of Wednesday and save the schedule
    const settings = new OwnerSettingsPage(page);
    await settings.open();
    await settings.fillDay(3, { from: '10:00', to: '18:00' });
    await settings.saveSchedule();
    await expect(settings.scheduleStatus).toHaveText(SAVED_TEXT);

    // Act 4: the page Audit, entries of the type "Změněna pracovní doba"
    const audit = new AuditLogPage(page);
    await audit.openFromNav();
    await audit.filterByActionOnly(ACTION_TEXT['schedule.updated']);

    // Assert: the newest entry of the working hours (the list runs from the newest) has the day and both changes, and no other day.
    // Wednesday is looked for in "Co" (where the test case puts the day), other days in "Co" and "Změna":
    // the time in "Kdy" names the day of the run.
    await expect(page).toHaveURL(/[?&]typ=schedule\.updated/);
    const row = audit.rows.first();
    await expect(row).toBeVisible();
    await expect(audit.cell(row, 'Co')).toContainText(ACTION_TEXT['schedule.updated']);
    await expect(audit.cell(row, 'Co')).toContainText(new RegExp(WEEKDAY_NAMES[2], 'i'));
    await expect(audit.changeLine(row, /(?<![\d:])0?9:00(:00)? → 0?10:00(:00)?(?![\d:])/)).toHaveCount(1);
    await expect(audit.changeLine(row, /(?<![\d:])17:00(:00)? → 18:00(:00)?(?![\d:])/)).toHaveCount(1);
    await expect(audit.contentCells(row).filter({ hasText: /pondělí|úterý|čtvrtek|pátek|sobota|neděle/i })).toHaveCount(0);

    // Assert: the database: Wednesday has the new hours and the only new entry of the schedule is the one of Wednesday
    expect(await auditSeed.weekday(3)).toEqual({ closed: false, opensAt: '10:00', closesAt: '18:00' });
    expect(await auditSeed.scheduleEntitiesAfter(mark)).toEqual(['3']);
  },
);

// TC-18-05
// US-18/AK5: Když majitelka přidá, změní nebo smaže soukromou poznámku klienta, pak ve výpisu přibude srozumitelný český záznam o změně poznámky a text poznámky v něm není. (zdroj: L-1)
test(
  'adding, changing and deleting a note is in the list without the text of the note',
  { tag: ['@US-18', '@US-18/AK5', '@L-1', '@TC-18-05', '@core'] },
  async ({ page, ownerPassword, testOwner, clientCards, auditSeed }) => {
    // Arrange: a card without notes, two unique sentences
    const client = await clientCards.create();
    auditSeed.track(client.id);
    const firstText = uniqueName('QA Prvni veta poznamky');
    const secondText = uniqueName('QA Druha veta poznamky');
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);

    // Act 1: add a note
    await card.addNote(firstText);
    await expect(card.newNoteSaved).toHaveText(SAVED_TEXT);
    const [note] = await clientCards.notes(client.id);
    expect(note.text).toBe(firstText);

    // Act 2: change its text
    await card.saveNote(note.id, { text: secondText });
    await expect(card.noteSaved(note.id)).toHaveText(SAVED_TEXT);

    // Act 3: delete it
    await card.deleteNote(note.id);
    await expect(card.note(note.id)).toHaveCount(0);

    // Act 4: the history of the client in the audit
    const audit = new AuditLogPage(page);
    await audit.followClientHistory();

    // Assert: three entries about a note, the newest on top (deleted, changed, added), and neither sentence anywhere on the page
    await expect(audit.rows).toHaveCount(3);
    await expect(audit.cells('Co')).toHaveText([/Poznámka smazána/, /Poznámka změněna/, /Poznámka přidána/]);
    for (const text of await audit.cells('Co').allInnerTexts()) expect(text.toLowerCase()).toContain('poznámk');
    await expect(audit.wholePage).not.toContainText(firstText);
    await expect(audit.wholePage).not.toContainText(secondText);

    // Assert: the database: three entries about the note and the text in none of them
    const stored = await auditSeed.rowsOf(client.id);
    expect(stored.map((row) => row.action)).toEqual(['note.created', 'note.updated', 'note.deleted']);
    for (const row of stored) {
      expect(row.content).not.toContain(firstText);
      expect(row.content).not.toContain(secondText);
    }
  },
);

// TC-18-06
// US-18/AK6: Když se změní osobní údaj v rezervaci (jméno, telefon, adresa nebo poznámka klienta), pak záznam ve výpisu uvede jen, že se dané pole změnilo (např. „telefon změněn“), bez původní i nové hodnoty. (zdroj: L-1)
test(
  'a changed personal value names the field and holds neither the old nor the new value',
  { tag: ['@US-18', '@US-18/AK6', '@L-1', '@TC-18-06', '@core'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testBookings, auditSeed }) => {
    // Arrange: a confirmed booking at the client's with name, phone, address and note; the new values are unique too
    const service = await newService(testServices);
    const day = await emptyOpenDay(db);
    const old = { name: uniqueName('QA Stare jmeno'), phone: uniquePhone(), address: `${uniqueName('QA Stara ulice')} 5, Praha`, note: uniqueName('QA Stara poznamka') };
    const next = { name: uniqueName('QA Nove jmeno'), phone: uniquePhone(), address: `${uniqueName('QA Nova ulice')} 7, Brno`, note: uniqueName('QA Nova poznamka') };
    testBookings.track(next.name);
    const bookingId = await testBookings.insertOccupying({
      service,
      isoDay: day.iso,
      from: '10:00',
      to: '11:00',
      status: 'confirmed',
      location: 'client_home',
      address: old.address,
      customerName: old.name,
      customerPhone: old.phone,
      note: old.note,
    });
    auditSeed.track(bookingId);
    await signInOwner(page, ownerPassword, testOwner);
    const edit = new AuditBookingEdit(page);
    await edit.open(bookingId);

    // Act 1 and 2: change only the phone and save
    await edit.fill({ phone: next.phone });
    expect((await (await edit.save()).state())?.status).toBe('saved');
    await expect(edit.savedValue('Telefon')).toHaveText(next.phone);

    // Act 3 and 4: change the name, the address and the note and save
    await edit.fill({ name: next.name, address: next.address, note: next.note });
    expect((await (await edit.save()).state())?.status).toBe('saved');
    await expect(edit.savedValue('Jméno')).toHaveText(next.name);

    // Act 5: the history of the booking
    const audit = new AuditLogPage(page);
    await audit.followBookingHistory();

    // Assert: two entries of an edit; the older names only the phone, the newer the name, the address and the note, not the phone
    await expect(audit.rows).toHaveCount(2);
    await expect(audit.cells('Co')).toHaveText([new RegExp(ACTION_TEXT['booking.updated']), new RegExp(ACTION_TEXT['booking.updated'])]);
    const newer = audit.rows.first();
    const older = audit.rows.last();
    await expect(audit.changeLine(older, PERSONAL_CHANGED_PREFIX + PERSONAL_FIELD.phone)).toHaveCount(1);
    await expect(audit.changeLines(older)).toHaveCount(1);
    const newerLine = audit.changeLine(newer, PERSONAL_CHANGED_PREFIX);
    await expect(newerLine).toHaveCount(1);
    for (const field of [PERSONAL_FIELD.name, PERSONAL_FIELD.address, PERSONAL_FIELD.note]) await expect(newerLine).toContainText(field);
    await expect(newerLine).not.toContainText(PERSONAL_FIELD.phone);

    // Assert: no value in the column Změna, and no value of the phone, address or note anywhere on the page
    const values = [old.phone, next.phone, old.address, next.address, old.note, next.note];
    const changeTexts = (await audit.cells('Změna').allInnerTexts()).join(' ');
    for (const value of [old.name, next.name, ...values]) expect(changeTexts).not.toContain(value);
    for (const value of values) await expect(audit.wholePage).not.toContainText(value, { useInnerText: true });

    // Assert: the database: two entries of an edit that name only the fields
    const stored = await auditSeed.rowsOf(bookingId);
    expect(stored.map((row) => row.action)).toEqual(['booking.updated', 'booking.updated']);
    expect(stored[0].after?.changedPersonal).toBe('customerPhone');
    expect(new Set(stored[1].after?.changedPersonal?.split(','))).toEqual(new Set(['customerName', 'customerAddress', 'note']));
    for (const row of stored) {
      expect(row.before).toEqual({});
      for (const value of [old.name, next.name, ...values]) expect(row.content).not.toContain(value);
    }
  },
);
