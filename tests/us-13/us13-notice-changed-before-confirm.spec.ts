// US-13 AK10: between the warning and the confirmation of a block the situation may change. A booking that comes into the range (or a
// change of the affected ones) makes the confirmation save nothing and the owner gets a new list; what does not change the list of
// the affected bookings does not stop the confirmation.
// Test cases: docs/test-cases/US-13-upozorneni-na-dotcene-rezervace.md (TC-13-23, TC-13-24, TC-13-28, TC-13-29, TC-13-34).
// The bookings that appear "meanwhile" are written by the test straight into the table (the client booked meanwhile is a precondition,
// not the behaviour under test). The page is read only after the answer of the very click.
import { AFFECTED_HEADING, AUDIT_BLOCK_CREATED, SAVED_TEXT } from '../../data/us13';
import { affectedLine } from '../../pages/us13-block-form';
import { expect, test } from '../../support/us13-notice-fixtures';
import { newClient, startNotice } from '../../support/us13-notice-start';

// TC-13-23
// US-13/AK10: Když mezi zobrazením upozornění na dotčené rezervace a potvrzením blokace v jejím rozsahu přibude další čekající nebo potvrzená rezervace, pak potvrzení blokaci potichu neuloží a majitelka dostane nový seznam dotčených rezervací. (zdroj: R-14/AK1)
test(
  'a booking that comes in between the warning and the confirmation stops the confirmation and the owner gets a new list',
  { tag: ['@US-13', '@US-13/AK10', '@R-14/AK1', '@TC-13-23'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, notice }) => {
    // Arrange: R1 pending 13:00-14:00; the block 13:00-15:00
    const { d, service, form } = await startNotice({ page, db, ownerPassword, testOwner, serverClock, rules, testServices });
    const c1 = newClient();
    const c2 = newClient();
    const r1 = await notice.insertBooking({ service, isoDay: d.iso, from: '13:00', to: '14:00', status: 'pending', customerName: c1.name, customerPhone: c1.phone, note: 'QA poznamka 1' });
    const blocksMark = await notice.markBlocks();
    const createdBefore = await notice.auditCount(AUDIT_BLOCK_CREATED.code);

    // Act: step 1
    await form.open();
    const warned = await form.submitBlock(d.iso, '13:00', '15:00');

    // Assert: the warning lists R1 only
    expect(warned.verdict).toBe('HTTP 200 confirm');
    expect(warned.state.names).toEqual([c1.name]);
    expect(warned.state.fingerprint).toBeTruthy();
    await expect(form.affectedLines).toHaveText([affectedLine(d.iso, '13:00', '14:00', { name: c1.name, phone: c1.phone })]);

    // Act: step 2 (the client booked meanwhile), then step 3
    const r2 = await notice.insertBooking({ service, isoDay: d.iso, from: '14:00', to: '15:00', status: 'pending', customerName: c2.name, customerPhone: c2.phone, note: 'QA poznamka 2' });
    const rowsBefore = await notice.snapshots([r1, r2]);
    const auditOfBookingsBefore = await notice.auditCountOfBookings([r1, r2]);
    const stopped = await form.confirm();

    // Assert: the confirmation of the old warning saved nothing, the new warning lists R1 and R2 by their start and has another code
    expect(stopped.verdict).toBe('HTTP 200 confirm');
    expect(stopped.sentField('confirm')).toBe(warned.state.fingerprint);
    expect(stopped.state.fingerprint).toBeTruthy();
    expect(stopped.state.fingerprint).not.toBe(warned.state.fingerprint);
    expect(stopped.state.names).toEqual([c1.name, c2.name]);
    await expect(form.affected).toContainText(AFFECTED_HEADING);
    await expect(form.affectedLines).toHaveText([
      affectedLine(d.iso, '13:00', '14:00', { name: c1.name, phone: c1.phone }),
      affectedLine(d.iso, '14:00', '15:00', { name: c2.name, phone: c2.phone }),
    ]);
    await expect(form.confirmButton).toBeVisible();
    expect(await notice.newBlocksSince(blocksMark)).toEqual([]);
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore);

    // Act: step 4
    const saved = await form.confirm();

    // Assert: saved with the new code; one block 13:00-15:00, the counter one higher, both bookings unchanged
    expect(saved.verdict).toBe('HTTP 200 saved');
    expect(saved.sentField('confirm')).toBe(stopped.state.fingerprint);
    await expect(form.status).toHaveText(SAVED_TEXT);
    const blocks = await notice.newBlocksSince(blocksMark);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatchObject({ startsOnDay: d.iso, from: '13:00', to: '15:00' });
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore + 1);
    expect(await notice.snapshots([r1, r2])).toEqual(rowsBefore);
    expect(await notice.auditCountOfBookings([r1, r2])).toBe(auditOfBookingsBefore);
  },
);

// TC-13-24 (a)
// US-13/AK10: Když mezi zobrazením upozornění na dotčené rezervace a potvrzením blokace v jejím rozsahu přibude další čekající nebo potvrzená rezervace, pak potvrzení blokaci potichu neuloží a majitelka dostane nový seznam dotčených rezervací. (zdroj: R-14/AK1)
test(
  'a confirmed booking that comes into the range between the warning and the confirmation changes the list and stops the confirmation',
  { tag: ['@US-13', '@US-13/AK10', '@R-14/AK1', '@TC-13-24'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, notice }) => {
    // Arrange: R1 pending 13:00-14:00; the block 13:00-15:00
    const { d, service, form } = await startNotice({ page, db, ownerPassword, testOwner, serverClock, rules, testServices });
    const c1 = newClient();
    const c2 = newClient();
    const r1 = await notice.insertBooking({ service, isoDay: d.iso, from: '13:00', to: '14:00', status: 'pending', customerName: c1.name, customerPhone: c1.phone, note: 'QA poznamka 1' });
    const blocksMark = await notice.markBlocks();
    const createdBefore = await notice.auditCount(AUDIT_BLOCK_CREATED.code);
    await form.open();
    const warned = await form.submitBlock(d.iso, '13:00', '15:00');
    expect(warned.verdict).toBe('HTTP 200 confirm');
    expect(warned.state.names).toEqual([c1.name]);

    // Act: a confirmed booking R2 14:00-15:00 comes in, the owner confirms
    const r2 = await notice.insertBooking({ service, isoDay: d.iso, from: '14:00', to: '15:00', status: 'confirmed', customerName: c2.name, customerPhone: c2.phone, note: 'QA poznamka 2' });
    const rowsBefore = await notice.snapshots([r1, r2]);
    const stopped = await form.confirm();

    // Assert: nothing is saved, the list now has R1 and R2
    expect(stopped.verdict).toBe('HTTP 200 confirm');
    expect(stopped.state.names).toEqual([c1.name, c2.name]);
    await expect(form.affectedLines).toHaveText([
      affectedLine(d.iso, '13:00', '14:00', { name: c1.name, phone: c1.phone }),
      affectedLine(d.iso, '14:00', '15:00', { name: c2.name, phone: c2.phone }),
    ]);
    expect(await notice.newBlocksSince(blocksMark)).toEqual([]);
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore);
    expect(await notice.snapshots([r1, r2])).toEqual(rowsBefore);
  },
);

// TC-13-24 (b)
// US-13/AK10: Když mezi zobrazením upozornění na dotčené rezervace a potvrzením blokace v jejím rozsahu přibude další čekající nebo potvrzená rezervace, pak potvrzení blokaci potichu neuloží a majitelka dostane nový seznam dotčených rezervací. (zdroj: R-14/AK1)
test(
  'a booking that starts exactly where the block ends does not stop the confirmation',
  { tag: ['@US-13', '@US-13/AK10', '@R-14/AK1', '@TC-13-24'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, notice }) => {
    // Arrange: R1 pending 13:00-14:00; the block 13:00-15:00
    const { d, service, form } = await startNotice({ page, db, ownerPassword, testOwner, serverClock, rules, testServices });
    const c1 = newClient();
    const c3 = newClient();
    const r1 = await notice.insertBooking({ service, isoDay: d.iso, from: '13:00', to: '14:00', status: 'pending', customerName: c1.name, customerPhone: c1.phone, note: 'QA poznamka 1' });
    const blocksMark = await notice.markBlocks();
    const createdBefore = await notice.auditCount(AUDIT_BLOCK_CREATED.code);
    await form.open();
    const warned = await form.submitBlock(d.iso, '13:00', '15:00');
    expect(warned.verdict).toBe('HTTP 200 confirm');

    // Act: a pending booking R3 15:00-16:00 comes in (outside the range), the owner confirms
    const r3 = await notice.insertBooking({ service, isoDay: d.iso, from: '15:00', to: '16:00', status: 'pending', customerName: c3.name, customerPhone: c3.phone, note: 'QA poznamka 3' });
    const rowsBefore = await notice.snapshots([r1, r3]);
    const saved = await form.confirm();

    // Assert: saved; one block 13:00-15:00, the counter one higher, both bookings unchanged
    expect(saved.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    const blocks = await notice.newBlocksSince(blocksMark);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatchObject({ startsOnDay: d.iso, from: '13:00', to: '15:00' });
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore + 1);
    expect(await notice.snapshots([r1, r3])).toEqual(rowsBefore);
  },
);

// TC-13-24 (c)
// US-13/AK10: Když mezi zobrazením upozornění na dotčené rezervace a potvrzením blokace v jejím rozsahu přibude další čekající nebo potvrzená rezervace, pak potvrzení blokaci potichu neuloží a majitelka dostane nový seznam dotčených rezervací. (zdroj: R-14/AK1)
test(
  'a cancelled booking that comes into the range does not stop the confirmation',
  { tag: ['@US-13', '@US-13/AK10', '@R-14/AK1', '@TC-13-24'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, notice }) => {
    // Arrange: R1 pending 13:00-14:00; the block 13:00-15:00
    const { d, service, form } = await startNotice({ page, db, ownerPassword, testOwner, serverClock, rules, testServices });
    const c1 = newClient();
    const c4 = newClient();
    const r1 = await notice.insertBooking({ service, isoDay: d.iso, from: '13:00', to: '14:00', status: 'pending', customerName: c1.name, customerPhone: c1.phone, note: 'QA poznamka 1' });
    const blocksMark = await notice.markBlocks();
    const createdBefore = await notice.auditCount(AUDIT_BLOCK_CREATED.code);
    await form.open();
    const warned = await form.submitBlock(d.iso, '13:00', '15:00');
    expect(warned.verdict).toBe('HTTP 200 confirm');

    // Act: a cancelled booking R4 14:00-15:00 comes in, the owner confirms
    const r4 = await notice.insertBooking({ service, isoDay: d.iso, from: '14:00', to: '15:00', status: 'cancelled', cancelledBy: 'owner', customerName: c4.name, customerPhone: c4.phone, note: 'QA poznamka 4' });
    const rowsBefore = await notice.snapshots([r1, r4]);
    const saved = await form.confirm();

    // Assert: saved; one block 13:00-15:00, the counter one higher, both bookings unchanged
    expect(saved.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    const blocks = await notice.newBlocksSince(blocksMark);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatchObject({ startsOnDay: d.iso, from: '13:00', to: '15:00' });
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore + 1);
    expect(await notice.snapshots([r1, r4])).toEqual(rowsBefore);
  },
);

// TC-13-24 (d)
// US-13/AK10: Když mezi zobrazením upozornění na dotčené rezervace a potvrzením blokace v jejím rozsahu přibude další čekající nebo potvrzená rezervace, pak potvrzení blokaci potichu neuloží a majitelka dostane nový seznam dotčených rezervací. (zdroj: R-14/AK1)
test(
  'when the only affected booking is cancelled between the warning and the confirmation the block is saved without asking again',
  { tag: ['@US-13', '@US-13/AK10', '@R-14/AK1', '@TC-13-24'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, notice }) => {
    // Arrange: R1 pending 13:00-14:00; the block 13:00-15:00
    const { d, service, form } = await startNotice({ page, db, ownerPassword, testOwner, serverClock, rules, testServices });
    const c1 = newClient();
    const r1 = await notice.insertBooking({ service, isoDay: d.iso, from: '13:00', to: '14:00', status: 'pending', customerName: c1.name, customerPhone: c1.phone, note: 'QA poznamka 1' });
    const blocksMark = await notice.markBlocks();
    const createdBefore = await notice.auditCount(AUDIT_BLOCK_CREATED.code);
    await form.open();
    const warned = await form.submitBlock(d.iso, '13:00', '15:00');
    expect(warned.verdict).toBe('HTTP 200 confirm');

    // Act: the owner cancels R1 meanwhile (no affected booking is left), then confirms
    await notice.cancelByOwner(r1);
    const rowAfterCancel = await notice.snapshot(r1);
    const saved = await form.confirm();

    // Assert: saved at once; one block 13:00-15:00, the counter one higher, R1 still the cancelled row
    expect(saved.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    const blocks = await notice.newBlocksSince(blocksMark);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatchObject({ startsOnDay: d.iso, from: '13:00', to: '15:00' });
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore + 1);
    expect(await notice.snapshot(r1)).toEqual(rowAfterCancel);
    expect(rowAfterCancel).toMatchObject({ status: 'cancelled', cancelled_by: 'owner' });
  },
);

// TC-13-28
// US-13/AK10: Když mezi zobrazením upozornění na dotčené rezervace a potvrzením blokace v jejím rozsahu přibude další čekající nebo potvrzená rezervace, pak potvrzení blokaci potichu neuloží a majitelka dostane nový seznam dotčených rezervací. (zdroj: R-14/AK1)
test(
  'a change of a still affected booking between the warning and the confirmation stops the confirmation, the old code is not valid',
  { tag: ['@US-13', '@US-13/AK10', '@R-14/AK1', '@TC-13-28'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, notice }) => {
    // Arrange: R1 pending 13:00-14:00 with a note; the block 13:00-15:00
    const { d, service, form } = await startNotice({ page, db, ownerPassword, testOwner, serverClock, rules, testServices });
    const c1 = newClient();
    const r1 = await notice.insertBooking({ service, isoDay: d.iso, from: '13:00', to: '14:00', status: 'pending', customerName: c1.name, customerPhone: c1.phone, note: 'QA poznamka puvodni' });
    const blocksMark = await notice.markBlocks();
    const rowOriginal = await notice.snapshot(r1);

    // Act: step 1
    await form.open();
    const warned = await form.submitBlock(d.iso, '13:00', '15:00');
    expect(warned.verdict).toBe('HTTP 200 confirm');
    expect(warned.state.names).toEqual([c1.name]);
    expect(warned.state.fingerprint).toBeTruthy();

    // Act: step 2, the note is changed and the version goes up, as an edit of the booking does it (a precondition: it must have worked)
    await notice.changeNote(r1, 'QA poznamka zmenena');
    const rowEdited = await notice.snapshot(r1);
    if (rowEdited.id !== rowOriginal.id || Number(rowEdited.version) !== Number(rowOriginal.version) + 1 || rowEdited.note !== 'QA poznamka zmenena') {
      throw new Error('BLOKOVÁNO: the preparation did not take: the booking has the same id, a higher version and the changed note');
    }
    const createdBefore = await notice.auditCount(AUDIT_BLOCK_CREATED.code);
    const auditOfR1Before = await notice.auditCountOfBookings([r1]);

    // Act: step 3
    const stopped = await form.confirm();

    // Assert: nothing is saved; the same booking is listed again, with a new code; the old code was sent
    expect(stopped.verdict).toBe('HTTP 200 confirm');
    expect(stopped.sentField('confirm')).toBe(warned.state.fingerprint);
    expect(stopped.state.fingerprint).toBeTruthy();
    expect(stopped.state.fingerprint).not.toBe(warned.state.fingerprint);
    expect(stopped.state.names).toEqual([c1.name]);
    await expect(form.affectedLines).toHaveText([affectedLine(d.iso, '13:00', '14:00', { name: c1.name, phone: c1.phone })]);
    expect(await notice.newBlocksSince(blocksMark)).toEqual([]);
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore);
    expect(await notice.auditCountOfBookings([r1])).toBe(auditOfR1Before);

    // Act: step 4
    const saved = await form.confirm();

    // Assert: saved with the new code; one block 13:00-15:00, the counter one higher; R1 pending with the note and the version of step 2, no record about it
    expect(saved.verdict).toBe('HTTP 200 saved');
    expect(saved.sentField('confirm')).toBe(stopped.state.fingerprint);
    await expect(form.status).toHaveText(SAVED_TEXT);
    const blocks = await notice.newBlocksSince(blocksMark);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatchObject({ startsOnDay: d.iso, from: '13:00', to: '15:00' });
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore + 1);
    expect(await notice.auditCountOfBookings([r1])).toBe(auditOfR1Before);
    expect(await notice.snapshot(r1)).toEqual(rowEdited);
    expect(rowEdited).toMatchObject({ status: 'pending', note: 'QA poznamka zmenena' });
  },
);

// TC-13-29
// US-13/AK10: Když mezi zobrazením upozornění na dotčené rezervace a potvrzením blokace v jejím rozsahu přibude další čekající nebo potvrzená rezervace, pak potvrzení blokaci potichu neuloží a majitelka dostane nový seznam dotčených rezervací. (zdroj: R-14/AK1)
test(
  'the code of the confirmation belongs to the range of the block: confirming another range with the same booking saves nothing',
  { tag: ['@US-13', '@US-13/AK10', '@R-14/AK1', '@TC-13-29'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, notice }) => {
    // Arrange: R1 pending 13:00-14:00; ranges 13:00-15:00, 13:00-14:30 and 13:30-14:30 all reach R1 and nothing else
    const { d, service, form } = await startNotice({ page, db, ownerPassword, testOwner, serverClock, rules, testServices });
    const c1 = newClient();
    const r1 = await notice.insertBooking({ service, isoDay: d.iso, from: '13:00', to: '14:00', status: 'pending', customerName: c1.name, customerPhone: c1.phone, note: 'QA poznamka 1' });
    const rowBefore = await notice.snapshot(r1);
    const auditOfR1Before = await notice.auditCountOfBookings([r1]);
    const blocksMark = await notice.markBlocks();
    const createdBefore = await notice.auditCount(AUDIT_BLOCK_CREATED.code);
    const r1Line = affectedLine(d.iso, '13:00', '14:00', { name: c1.name, phone: c1.phone });

    // Act: step 1
    await form.open();
    const warnedA = await form.submitBlock(d.iso, '13:00', '15:00');
    expect(warnedA.verdict).toBe('HTTP 200 confirm');
    expect(warnedA.state.names).toEqual([c1.name]);
    expect(warnedA.state.fingerprint).toBeTruthy();

    // Act: step 2, only "Do" is changed to 14:30 and the old code is confirmed
    await form.changeTo('14:30');
    const warnedB = await form.confirm();

    // Assert: the code of 13:00-15:00 does not confirm 13:00-14:30; the sent values are as meant
    expect(warnedB.sentField('confirm')).toBe(warnedA.state.fingerprint);
    expect(warnedB.sentField('to')).toBe('14:30');
    expect(warnedB.verdict).toBe('HTTP 200 confirm');
    expect(warnedB.state.fingerprint).toBeTruthy();
    expect(warnedB.state.fingerprint).not.toBe(warnedA.state.fingerprint);
    expect(warnedB.state.names).toEqual([c1.name]);
    await expect(form.affectedLines).toHaveText([r1Line]);

    // Act: step 3, only "Od" is changed to 13:30 and the code of step 2 is confirmed
    await form.changeFrom('13:30');
    const warnedC = await form.confirm();

    // Assert: the code of 13:00-14:30 does not confirm 13:30-14:30
    expect(warnedC.sentField('confirm')).toBe(warnedB.state.fingerprint);
    expect(warnedC.sentField('from')).toBe('13:30');
    expect(warnedC.verdict).toBe('HTTP 200 confirm');
    expect(warnedC.state.fingerprint).toBeTruthy();
    expect(warnedC.state.fingerprint).not.toBe(warnedB.state.fingerprint);
    expect(warnedC.state.names).toEqual([c1.name]);
    await expect(form.affectedLines).toHaveText([r1Line]);
    expect(await notice.newBlocksSince(blocksMark)).toEqual([]);
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore);

    // Act: step 4
    const saved = await form.confirm();

    // Assert: saved as the range sent last, 13:30-14:30; the counter one higher; R1 unchanged
    expect(saved.verdict).toBe('HTTP 200 saved');
    expect(saved.sentField('confirm')).toBe(warnedC.state.fingerprint);
    await expect(form.status).toHaveText(SAVED_TEXT);
    const blocks = await notice.newBlocksSince(blocksMark);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatchObject({ startsOnDay: d.iso, from: '13:30', to: '14:30' });
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore + 1);
    expect(await notice.snapshot(r1)).toEqual(rowBefore);
    expect(await notice.auditCountOfBookings([r1])).toBe(auditOfR1Before);
  },
);

// TC-13-34
// US-13/AK10: Když mezi zobrazením upozornění na dotčené rezervace a potvrzením blokace v jejím rozsahu přibude další čekající nebo potvrzená rezervace, pak potvrzení blokaci potichu neuloží a majitelka dostane nový seznam dotčených rezervací. (zdroj: R-14/AK1)
test(
  'a booking that replaces another one at the same time stops the confirmation and the owner gets the new one in the list',
  { tag: ['@US-13', '@US-13/AK10', '@R-14/AK1', '@TC-13-34'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, notice }) => {
    // Arrange: R1 pending 13:00-14:00; the block 13:00-15:00
    const { d, service, form } = await startNotice({ page, db, ownerPassword, testOwner, serverClock, rules, testServices });
    const c1 = newClient();
    const c2 = newClient();
    const r1 = await notice.insertBooking({ service, isoDay: d.iso, from: '13:00', to: '14:00', status: 'pending', customerName: c1.name, customerPhone: c1.phone, note: 'QA poznamka 1' });
    const versionOfR1 = (await notice.snapshot(r1)).version;
    const blocksMark = await notice.markBlocks();
    const createdBefore = await notice.auditCount(AUDIT_BLOCK_CREATED.code);

    // Act: step 1
    await form.open();
    const warned = await form.submitBlock(d.iso, '13:00', '15:00');
    expect(warned.verdict).toBe('HTTP 200 confirm');
    expect(warned.state.names).toEqual([c1.name]);

    // Act: step 2, the owner cancels R1 and another client takes the same time (R2 has the version R1 had at the start)
    const openBefore = await notice.openInRange(d.iso, '13:00', '15:00');
    await notice.cancelByOwner(r1);
    const r2 = await notice.insertBooking({ service, isoDay: d.iso, from: '13:00', to: '14:00', status: 'pending', customerName: c2.name, customerPhone: c2.phone, note: 'QA poznamka 2' });
    const rowsBefore = await notice.snapshots([r1, r2]);
    expect((await notice.snapshot(r2)).version).toBe(versionOfR1);
    expect(await notice.openInRange(d.iso, '13:00', '15:00')).toBe(openBefore);

    // Act: step 3
    const stopped = await form.confirm();

    // Assert: nothing is saved; the new list has R2 and not R1
    expect(stopped.verdict).toBe('HTTP 200 confirm');
    expect(stopped.sentField('confirm')).toBe(warned.state.fingerprint);
    expect(stopped.state.fingerprint).toBeTruthy();
    expect(stopped.state.fingerprint).not.toBe(warned.state.fingerprint);
    expect(stopped.state.names).toEqual([c2.name]);
    await expect(form.affectedLines).toHaveText([affectedLine(d.iso, '13:00', '14:00', { name: c2.name, phone: c2.phone })]);
    await expect(form.affected).not.toContainText(c1.name);
    await expect(form.affected).not.toContainText(c1.phone);
    expect(await notice.newBlocksSince(blocksMark)).toEqual([]);
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore);

    // Act: step 4
    const saved = await form.confirm();

    // Assert: saved with the new code; one block 13:00-15:00, the counter one higher; R1 cancelled and R2 pending as they were after step 2
    expect(saved.verdict).toBe('HTTP 200 saved');
    expect(saved.sentField('confirm')).toBe(stopped.state.fingerprint);
    await expect(form.status).toHaveText(SAVED_TEXT);
    const blocks = await notice.newBlocksSince(blocksMark);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatchObject({ startsOnDay: d.iso, from: '13:00', to: '15:00' });
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore + 1);
    const rowsAfter = await notice.snapshots([r1, r2]);
    expect(rowsAfter).toEqual(rowsBefore);
    expect(rowsAfter[0]).toMatchObject({ status: 'cancelled' });
    expect(rowsAfter[1]).toMatchObject({ status: 'pending' });
  },
);
