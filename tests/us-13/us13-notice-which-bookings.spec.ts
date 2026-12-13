// US-13 AK11, AK12, AK13: which bookings make the warning. A booking that ends exactly where the block starts (and, as the mirror case taken
// from the code, one that starts exactly where it ends) does not count, a cancelled one does not count, and a block that reaches no pending
// or confirmed booking is saved at once without a warning, also when there are bookings in that day or at the same hours of another day.
// Test cases: docs/test-cases/US-13-upozorneni-na-dotcene-rezervace.md (TC-13-25, TC-13-26, TC-13-27).
// Every sending is read from the answer of its own click; the page is read only after it.
import { AUDIT_BLOCK_CREATED, SAVED_TEXT } from '../../data/us13';
import { affectedLine } from '../../pages/us13-block-form';
import { expect, test } from '../../support/us13-notice-fixtures';
import { newClient, startNotice } from '../../support/us13-notice-start';

// TC-13-25
// US-13/AK11: Když blokace začíná přesně v čase, kdy končí rezervace (rezervace 10:00–11:00, blokace od 11:00), pak ji aplikace do seznamu dotčených rezervací nezařadí. (zdroj: R-14/AK1)
test(
  'a block that joins a booking to the minute is saved at once, one that is five minutes longer warns',
  { tag: ['@US-13', '@US-13/AK11', '@R-14/AK1', '@TC-13-25'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, notice }) => {
    // Arrange: RP pending 10:00-11:00 and RC confirmed 14:00-15:00 on day D
    const { d, service, form } = await startNotice({ page, db, ownerPassword, testOwner, serverClock, rules, testServices });
    const cp = newClient();
    const cc = newClient();
    const rp = await notice.insertBooking({ service, isoDay: d.iso, from: '10:00', to: '11:00', status: 'pending', customerName: cp.name, customerPhone: cp.phone, note: 'QA poznamka P' });
    const rc = await notice.insertBooking({ service, isoDay: d.iso, from: '14:00', to: '15:00', status: 'confirmed', customerName: cc.name, customerPhone: cc.phone, note: 'QA poznamka C' });
    const rowsBefore = await notice.snapshots([rp, rc]);
    const blocksMark = await notice.markBlocks();
    const createdBefore = await notice.auditCount(AUDIT_BLOCK_CREATED.code);

    // Act: steps 1 to 4, the blocks that join the bookings on one side: each is saved at the first sending, with no warning
    await form.open();
    for (const [from, to] of [
      ['11:00', '12:00'],
      ['09:00', '10:00'],
      ['15:00', '16:00'],
      ['13:00', '14:00'],
    ]) {
      const reply = await form.submitBlock(d.iso, from, to);
      expect(reply.verdict).toBe('HTTP 200 saved');
      await expect(form.status).toHaveText(SAVED_TEXT);
      await expect(form.affected).toHaveCount(0);
      await expect(form.rowOfBlock(d.iso, from, to)).toBeVisible();
    }

    // Assert: exactly these four blocks and four records
    const joined = await notice.newBlocksSince(blocksMark);
    expect(joined.map((block) => `${block.startsOnDay} ${block.from}-${block.to}`)).toEqual([
      `${d.iso} 09:00-10:00`,
      `${d.iso} 11:00-12:00`,
      `${d.iso} 13:00-14:00`,
      `${d.iso} 15:00-16:00`,
    ]);
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore + 4);

    // Act + Assert: steps 5 to 7, five minutes into a booking: the warning lists only the booking that is reached, nothing is saved
    const reaches = [
      { from: '10:55', to: '12:00', booking: cp, start: '10:00', end: '11:00' },
      { from: '09:00', to: '10:05', booking: cp, start: '10:00', end: '11:00' },
      { from: '14:55', to: '16:00', booking: cc, start: '14:00', end: '15:00' },
    ];
    for (const reach of reaches) {
      const reply = await form.submitBlock(d.iso, reach.from, reach.to);
      expect(reply.verdict).toBe('HTTP 200 confirm');
      expect(reply.state.fingerprint).toBeTruthy();
      expect(reply.state.names).toEqual([reach.booking.name]);
      await expect(form.affectedLines).toHaveText([affectedLine(d.iso, reach.start, reach.end, reach.booking)]);
    }
    expect(await notice.newBlocksSince(blocksMark)).toHaveLength(4);
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore + 4);
    expect(await notice.snapshots([rp, rc])).toEqual(rowsBefore);
  },
);

// TC-13-26
// US-13/AK12: Když dotčená rezervace je zrušená, pak ji aplikace do seznamu dotčených rezervací nezařadí. (zdroj: R-14/AK1)
test(
  'a cancelled booking is not listed in the warning',
  { tag: ['@US-13', '@US-13/AK12', '@R-14/AK1', '@TC-13-26'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, notice }) => {
    // Arrange: RX cancelled by the owner 13:00-14:00 on day D; RP is added in the middle of the test
    const { d, service, form } = await startNotice({ page, db, ownerPassword, testOwner, serverClock, rules, testServices });
    const cx = newClient();
    const cp = newClient();
    const rx = await notice.insertBooking({ service, isoDay: d.iso, from: '13:00', to: '14:00', status: 'cancelled', cancelledBy: 'owner', customerName: cx.name, customerPhone: cx.phone, note: 'QA poznamka X' });
    const rxBefore = await notice.snapshot(rx);
    const blocksMark = await notice.markBlocks();
    const createdStart = await notice.auditCount(AUDIT_BLOCK_CREATED.code);

    // Act: step 1, part (1): the only booking in the range is cancelled
    await form.open();
    const first = await form.submitBlock(d.iso, '13:00', '15:00');

    // Assert: saved at once, no warning
    expect(first.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    await expect(form.affected).toHaveCount(0);
    const firstBlocks = await notice.newBlocksSince(blocksMark);
    expect(firstBlocks).toHaveLength(1);
    expect(firstBlocks[0]).toMatchObject({ startsOnDay: d.iso, from: '13:00', to: '15:00' });
    const createdAfterFirst = await notice.auditCount(AUDIT_BLOCK_CREATED.code);
    expect(createdAfterFirst).toBe(createdStart + 1);

    // Act: step 2, the block of part (1) is removed and RP is added
    await notice.removeBlock(firstBlocks[0].id);
    const rp = await notice.insertBooking({ service, isoDay: d.iso, from: '14:00', to: '15:00', status: 'pending', customerName: cp.name, customerPhone: cp.phone, note: 'QA poznamka P' });
    const rowsBefore = await notice.snapshots([rx, rp]);
    const markAfterRemoval = await notice.markBlocks();

    // Act: step 3, part (2)
    const second = await form.submitBlock(d.iso, '13:00', '15:00');

    // Assert: the warning lists RP and nothing of RX, in the answer and on the page
    expect(second.verdict).toBe('HTTP 200 confirm');
    expect(second.state.names).toEqual([cp.name]);
    expect(second.state.phones).toEqual([cp.phone]);
    await expect(form.affectedLines).toHaveText([affectedLine(d.iso, '14:00', '15:00', cp)]);
    await expect(form.affected).not.toContainText(cx.name);
    await expect(form.affected).not.toContainText(cx.phone);
    expect(await notice.newBlocksSince(markAfterRemoval)).toEqual([]);
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdAfterFirst);

    // Act: step 4
    const third = await form.confirm();

    // Assert: saved; RX is still cancelled and RP pending, both the rows written
    expect(third.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    const secondBlocks = await notice.newBlocksSince(markAfterRemoval);
    expect(secondBlocks).toHaveLength(1);
    expect(secondBlocks[0]).toMatchObject({ startsOnDay: d.iso, from: '13:00', to: '15:00' });
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdAfterFirst + 1);
    const rowsAfter = await notice.snapshots([rx, rp]);
    expect(rowsAfter).toEqual(rowsBefore);
    expect(rowsAfter[0]).toEqual(rxBefore);
    expect(rowsAfter[0]).toMatchObject({ status: 'cancelled' });
    expect(rowsAfter[1]).toMatchObject({ status: 'pending' });
  },
);

// TC-13-27
// US-13/AK13: Když blokace nezasahuje do žádné čekající ani potvrzené rezervace, pak se uloží bez upozornění. (zdroj: R-14/AK1)
test(
  'a block that reaches no pending or confirmed booking is saved without a warning, a whole day over a booking warns',
  { tag: ['@US-13', '@US-13/AK13', '@R-14/AK1', '@TC-13-27'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, notice }) => {
    // Arrange: RA pending 9:00-10:00 on day D, RB confirmed 13:00-14:00 on day D2 (the hours of the block below, another day), nothing on day D3
    const { d, d2, d3, service, form } = await startNotice({ page, db, ownerPassword, testOwner, serverClock, rules, testServices }, 3);
    const ca = newClient();
    const cb = newClient();
    const ra = await notice.insertBooking({ service, isoDay: d.iso, from: '09:00', to: '10:00', status: 'pending', customerName: ca.name, customerPhone: ca.phone, note: 'QA poznamka A' });
    const rb = await notice.insertBooking({ service, isoDay: d2.iso, from: '13:00', to: '14:00', status: 'confirmed', customerName: cb.name, customerPhone: cb.phone, note: 'QA poznamka B' });
    const rowsBefore = await notice.snapshots([ra, rb]);
    const blocksMark = await notice.markBlocks();
    const createdBefore = await notice.auditCount(AUDIT_BLOCK_CREATED.code);
    const wholeDayD3 = await notice.wholeDayInstants(d3.iso);

    // Act: step 1, a block in day D outside the booking
    await form.open();
    const first = await form.submitBlock(d.iso, '13:00', '15:00');

    // Assert: saved at once, no warning
    expect(first.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    await expect(form.affected).toHaveCount(0);

    // Act: step 2, the whole day D3 without bookings
    const second = await form.submitWholeDay(d3.iso);

    // Assert: saved at once, no warning
    expect(second.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    await expect(form.affected).toHaveCount(0);
    const saved = await notice.newBlocksSince(blocksMark);
    expect(saved).toHaveLength(2);
    expect(saved[0]).toMatchObject({ startsOnDay: d.iso, from: '13:00', to: '15:00' });
    expect(saved[1]).toMatchObject({ startsAtMs: wholeDayD3.startsAtMs, endsAtMs: wholeDayD3.endsAtMs });
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore + 2);

    // Act: step 3 (control), the whole day D2 with RB in it
    const third = await form.submitWholeDay(d2.iso);

    // Assert: the warning lists RB, nothing is saved
    expect(third.verdict).toBe('HTTP 200 confirm');
    expect(third.state.fingerprint).toBeTruthy();
    expect(third.state.names).toEqual([cb.name]);
    await expect(form.affectedLines).toHaveText([affectedLine(d2.iso, '13:00', '14:00', cb)]);
    expect(await notice.newBlocksSince(blocksMark)).toHaveLength(2);
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBefore + 2);
    expect(await notice.snapshots([ra, rb])).toEqual(rowsBefore);
  },
);
