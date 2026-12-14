// US-13 AK9: a block that reaches into a pending or confirmed booking saves nothing at first, lists the affected bookings (name, time,
// phone) and is saved only after the confirmation; the bookings stay as they are.
// Test cases: docs/test-cases/US-13-upozorneni-na-dotcene-rezervace.md (TC-13-21, TC-13-30, TC-13-31, TC-13-33).
// The page is read only after the answer of the very click (the form keeps the last message until a new answer comes), and a booking
// "stays as it is" is proven by its whole row and by the audit log (docs "Rezervace po uložení beze změny").
import { AFFECTED_HEADING, AUDIT_BLOCK_CREATED, SAVED_TEXT } from '../../data/us13';
import { affectedLine } from '../../pages/us13-block-form';
import { expect, test } from '../../support/us13-notice-fixtures';
import { newClient, startNotice } from '../../support/us13-notice-start';

// TC-13-21
// US-13/AK9: Když blokace zasahuje do čekající nebo potvrzené rezervace, pak aplikace před uložením upozorní a vypíše dotčené rezervace (jméno, čas, telefon); po potvrzení se blokace uloží a rezervace zůstanou beze změny. (zdroj: R-14, R-14/AK1)
test(
  'a block over a pending and a confirmed booking saves nothing at first, lists both and is saved on confirmation with the bookings unchanged',
  { tag: ['@US-13', '@US-13/AK9', '@R-14/AK1', '@TC-13-21', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, notice }) => {
    // Arrange: R1 pending 13:00-14:00, R2 confirmed 14:00-15:00, R3 pending 15:00-16:00, each with a note; the block 13:30-14:30 reaches R1 and R2 only
    const { d, service, form } = await startNotice({ page, db, ownerPassword, testOwner, serverClock, rules, testServices });
    const c1 = newClient();
    const c2 = newClient();
    const c3 = newClient();
    const r1 = await notice.insertBooking({ service, isoDay: d.iso, from: '13:00', to: '14:00', status: 'pending', customerName: c1.name, customerPhone: c1.phone, note: 'QA poznamka 1' });
    const r2 = await notice.insertBooking({ service, isoDay: d.iso, from: '14:00', to: '15:00', status: 'confirmed', customerName: c2.name, customerPhone: c2.phone, note: 'QA poznamka 2' });
    const r3 = await notice.insertBooking({ service, isoDay: d.iso, from: '15:00', to: '16:00', status: 'pending', customerName: c3.name, customerPhone: c3.phone, note: 'QA poznamka 3' });
    const rowsBefore = await notice.snapshots([r1, r2, r3]);
    const auditOfBookingsBefore = await notice.auditCountOfBookings([r1, r2, r3]);
    const blocksMark = await notice.markBlocks();
    const createdBefore = await notice.auditCount(AUDIT_BLOCK_CREATED.code);

    // Act: step 1
    await form.open();
    const first = await form.submitBlock(d.iso, '13:30', '14:30');

    // Assert: the answer asks, with a fingerprint and the names and phones of R1 and R2 in the order of their start, and without R3
    expect(first.verdict).toBe('HTTP 200 confirm');
    expect(first.state.fingerprint).toBeTruthy();
    expect(first.state.names).toEqual([c1.name, c2.name]);
    expect(first.state.phones).toEqual([c1.phone, c2.phone]);
    // Assert: the form shows the sentence, exactly the two lines and the button
    await expect(form.affected).toContainText(AFFECTED_HEADING);
    await expect(form.affectedLines).toHaveText([affectedLine(d.iso, '13:00', '14:00', { name: c1.name, phone: c1.phone }), affectedLine(d.iso, '14:00', '15:00', { name: c2.name, phone: c2.phone })]);
    await expect(form.confirmButton).toBeVisible();
    // Assert: nothing was saved and nothing of the bookings changed
    expect(await notice.newBlocksSince(blocksMark)).toEqual([]);
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore);
    expect(await notice.snapshots([r1, r2, r3])).toEqual(rowsBefore);

    // Act: step 2
    const second = await form.confirm();

    // Assert: saved, the status text and the row of the list
    expect(second.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    await expect(form.affected).toHaveCount(0);
    await expect(form.rowOfBlock(d.iso, '13:30', '14:30')).toBeVisible();
    // Assert: the database has one new block 13:30-14:30 and one more audit record; R1, R2 and R3 are the same row for row and have no record
    const blocks = await notice.newBlocksSince(blocksMark);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatchObject({ startsOnDay: d.iso, from: '13:30', to: '14:30' });
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore + 1);
    expect(await notice.snapshots([r1, r2, r3])).toEqual(rowsBefore);
    expect(await notice.auditCountOfBookings([r1, r2, r3])).toBe(auditOfBookingsBefore);
  },
);

// TC-13-30
// US-13/AK9: Když blokace zasahuje do čekající nebo potvrzené rezervace, pak aplikace před uložením upozorní a vypíše dotčené rezervace (jméno, čas, telefon); po potvrzení se blokace uloží a rezervace zůstanou beze změny. (zdroj: R-14, R-14/AK1)
test(
  'a block that lies wholly inside a longer booking reaches it and warns',
  { tag: ['@US-13', '@US-13/AK9', '@R-14/AK1', '@TC-13-30'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, notice }) => {
    // Arrange: R pending 13:00-14:00; the block 13:20-13:40 touches neither edge of it
    const { d, service, form } = await startNotice({ page, db, ownerPassword, testOwner, serverClock, rules, testServices });
    const client = newClient();
    const r = await notice.insertBooking({ service, isoDay: d.iso, from: '13:00', to: '14:00', status: 'pending', customerName: client.name, customerPhone: client.phone, note: 'QA poznamka' });
    const rowBefore = await notice.snapshot(r);
    const auditOfBookingBefore = await notice.auditCountOfBookings([r]);
    const blocksMark = await notice.markBlocks();
    const createdBefore = await notice.auditCount(AUDIT_BLOCK_CREATED.code);

    // Act: step 1
    await form.open();
    const first = await form.submitBlock(d.iso, '13:20', '13:40');

    // Assert: asks and lists exactly R; nothing is saved
    expect(first.verdict).toBe('HTTP 200 confirm');
    expect(first.state.fingerprint).toBeTruthy();
    expect(first.state.names).toEqual([client.name]);
    await expect(form.affectedLines).toHaveText([affectedLine(d.iso, '13:00', '14:00', { name: client.name, phone: client.phone })]);
    expect(await notice.newBlocksSince(blocksMark)).toEqual([]);
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore);

    // Act: step 2
    const second = await form.confirm();

    // Assert: saved as 13:20-13:40, R is the same row
    expect(second.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    await expect(form.rowOfBlock(d.iso, '13:20', '13:40')).toBeVisible();
    const blocks = await notice.newBlocksSince(blocksMark);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatchObject({ startsOnDay: d.iso, from: '13:20', to: '13:40' });
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore + 1);
    expect(await notice.snapshot(r)).toEqual(rowBefore);
    expect(await notice.auditCountOfBookings([r])).toBe(auditOfBookingBefore);
  },
);

// TC-13-31
// US-13/AK9: Když blokace zasahuje do čekající nebo potvrzené rezervace, pak aplikace před uložením upozorní a vypíše dotčené rezervace (jméno, čas, telefon); po potvrzení se blokace uloží a rezervace zůstanou beze změny. (zdroj: R-14, R-14/AK1)
test(
  'a whole-day block over a booking keeps the whole-day choice in the warning and is saved as a whole day',
  { tag: ['@US-13', '@US-13/AK9', '@R-14/AK1', '@TC-13-31'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, notice }) => {
    // Arrange: R confirmed 9:00-10:00 on day D
    const { d, service, form } = await startNotice({ page, db, ownerPassword, testOwner, serverClock, rules, testServices });
    const client = newClient();
    const r = await notice.insertBooking({ service, isoDay: d.iso, from: '09:00', to: '10:00', status: 'confirmed', customerName: client.name, customerPhone: client.phone, note: 'QA poznamka' });
    const rowBefore = await notice.snapshot(r);
    const auditOfBookingBefore = await notice.auditCountOfBookings([r]);
    const blocksMark = await notice.markBlocks();
    const createdBefore = await notice.auditCount(AUDIT_BLOCK_CREATED.code);
    const wholeDay = await notice.wholeDayInstants(d.iso);

    // Act: step 1 (the day and "Celý den", no times)
    await form.open();
    const first = await form.submitWholeDay(d.iso);

    // Assert: asks and lists R; the form still has "Celý den" checked and empty times
    expect(first.verdict).toBe('HTTP 200 confirm');
    expect(first.state.names).toEqual([client.name]);
    await expect(form.affectedLines).toHaveText([affectedLine(d.iso, '09:00', '10:00', { name: client.name, phone: client.phone })]);
    await expect(form.wholeDayCheckbox).toBeChecked();
    await expect(form.fromField).toHaveValue('');
    await expect(form.toField).toHaveValue('');
    expect(await notice.newBlocksSince(blocksMark)).toEqual([]);
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore);

    // Act: step 2
    const second = await form.confirm();

    // Assert: saved (not an error about missing times), shown as a whole day, from midnight of D to midnight of the day after
    expect(second.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    await expect(form.rowOfWholeDay(d.iso)).toBeVisible();
    const blocks = await notice.newBlocksSince(blocksMark);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatchObject({ startsAtMs: wholeDay.startsAtMs, endsAtMs: wholeDay.endsAtMs });
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore + 1);
    expect(await notice.snapshot(r)).toEqual(rowBefore);
    expect(await notice.auditCountOfBookings([r])).toBe(auditOfBookingBefore);
  },
);

// TC-13-33
// US-13/AK11, AK12: Když blokace začíná přesně v čase, kdy končí rezervace, nebo je rezervace zrušená, pak ji aplikace do seznamu dotčených rezervací nezařadí. (zdroj: R-14/AK1)
test(
  'of the bookings around a block the warning lists only the one that reaches into it',
  { tag: ['@US-13', '@US-13/AK11', '@US-13/AK12', '@R-14/AK1', '@TC-13-33'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, notice }) => {
    // Arrange: RA pending 10-11 (ends where the block starts), RB confirmed 11-12, RC pending 12-13 (starts where the block ends), RZ cancelled by the client 11-12
    const { d, service, form } = await startNotice({ page, db, ownerPassword, testOwner, serverClock, rules, testServices });
    const ca = newClient();
    const cb = newClient();
    const cc = newClient();
    const cz = newClient();
    const ra = await notice.insertBooking({ service, isoDay: d.iso, from: '10:00', to: '11:00', status: 'pending', customerName: ca.name, customerPhone: ca.phone, note: 'QA poznamka A' });
    const rb = await notice.insertBooking({ service, isoDay: d.iso, from: '11:00', to: '12:00', status: 'confirmed', customerName: cb.name, customerPhone: cb.phone, note: 'QA poznamka B' });
    const rc = await notice.insertBooking({ service, isoDay: d.iso, from: '12:00', to: '13:00', status: 'pending', customerName: cc.name, customerPhone: cc.phone, note: 'QA poznamka C' });
    const rz = await notice.insertBooking({ service, isoDay: d.iso, from: '11:00', to: '12:00', status: 'cancelled', cancelledBy: 'client', customerName: cz.name, customerPhone: cz.phone, note: 'QA poznamka Z' });
    const all = [ra, rb, rc, rz];
    const rowsBefore = await notice.snapshots(all);
    const blocksMark = await notice.markBlocks();
    const createdBefore = await notice.auditCount(AUDIT_BLOCK_CREATED.code);

    // Act: step 1
    await form.open();
    const first = await form.submitBlock(d.iso, '11:00', '12:00');

    // Assert: exactly RB in the answer and on the page, no name or phone of RA, RC or RZ anywhere
    expect(first.verdict).toBe('HTTP 200 confirm');
    expect(first.state.names).toEqual([cb.name]);
    expect(first.state.phones).toEqual([cb.phone]);
    await expect(form.affectedLines).toHaveText([affectedLine(d.iso, '11:00', '12:00', { name: cb.name, phone: cb.phone })]);
    for (const other of [ca, cc, cz]) {
      await expect(form.affected).not.toContainText(other.name);
      await expect(form.affected).not.toContainText(other.phone);
    }
    expect(await notice.newBlocksSince(blocksMark)).toEqual([]);
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore);

    // Act: step 2
    const second = await form.confirm();

    // Assert: saved as 11:00-12:00; all four bookings are the same row for row, RZ is still cancelled by the client
    expect(second.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    const blocks = await notice.newBlocksSince(blocksMark);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatchObject({ startsOnDay: d.iso, from: '11:00', to: '12:00' });
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore + 1);
    const rowsAfter = await notice.snapshots(all);
    expect(rowsAfter).toEqual(rowsBefore);
    expect(rowsAfter[3]).toMatchObject({ status: 'cancelled', cancelled_by: 'client' });
  },
);
