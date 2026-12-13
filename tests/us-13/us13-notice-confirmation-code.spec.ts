// US-13 AK9: a block over a booking is saved only with the confirmation of the warning, not by sending it again, and not with a wrong,
// foreign or empty code. The code (the fingerprint) is not a secret, a false one only makes the server ask again (contracts of the
// application, label: kód), so the requests are copies of the owner's own requests sent from outside the browser.
// Test case: docs/test-cases/US-13-upozorneni-na-dotcene-rezervace.md (TC-13-22).
import { AUDIT_BLOCK_CREATED } from '../../data/us13';
import { clientAddressOf } from '../../support/audit';
import { captureOf, sendCopy } from '../../support/us13-notice-copies';
import { expect, test } from '../../support/us13-notice-fixtures';
import { newClient, startNotice } from '../../support/us13-notice-start';

// TC-13-22
// US-13/AK9: Když blokace zasahuje do čekající nebo potvrzené rezervace, pak aplikace před uložením upozorní a vypíše dotčené rezervace (jméno, čas, telefon); po potvrzení se blokace uloží a rezervace zůstanou beze změny. (zdroj: R-14, R-14/AK1)
test(
  'a block over a booking is not saved by a repeated sending, nor with a wrong, foreign or empty code, only with the right one',
  { tag: ['@US-13', '@US-13/AK9', '@R-14/AK1', '@TC-13-22'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, notice, extraHTTPHeaders }) => {
    // Arrange: R pending 13:00-14:00 on day D, S pending 13:00-14:00 on day D2
    const { d, d2, service, form } = await startNotice({ page, db, ownerPassword, testOwner, serverClock, rules, testServices }, 2);
    const clientAddress = clientAddressOf(extraHTTPHeaders);
    const cr = newClient();
    const cs = newClient();
    const r = await notice.insertBooking({ service, isoDay: d.iso, from: '13:00', to: '14:00', status: 'pending', customerName: cr.name, customerPhone: cr.phone, note: 'QA poznamka R' });
    await notice.insertBooking({ service, isoDay: d2.iso, from: '13:00', to: '14:00', status: 'pending', customerName: cs.name, customerPhone: cs.phone, note: 'QA poznamka S' });
    const rowBefore = await notice.snapshot(r);
    const auditOfRBefore = await notice.auditCountOfBookings([r]);
    const markBeforePreparation = await notice.markBlocks();
    const createdBeforePreparation = await notice.auditCount(AUDIT_BLOCK_CREATED.code);

    // Act: step 1, the preparation on day D2: the warning and its confirmation, both requests captured; then the block of D2 is lifted
    await form.open();
    const preparedFirst = await form.submitBlock(d2.iso, '13:00', '15:00');
    expect(preparedFirst.verdict).toBe('HTTP 200 confirm');
    const fingerprintOfD2 = preparedFirst.state.fingerprint;
    expect(fingerprintOfD2).toBeTruthy();
    const firstRequest = await captureOf(preparedFirst, clientAddress);
    const preparedConfirm = await form.confirm();
    expect(preparedConfirm.verdict).toBe('HTTP 200 saved');
    expect(preparedConfirm.sentField('confirm')).toBe(fingerprintOfD2);
    const confirmRequest = await captureOf(preparedConfirm, clientAddress);
    const prepared = await notice.newBlocksSince(markBeforePreparation);
    expect(prepared).toHaveLength(1);
    expect(prepared[0]).toMatchObject({ startsOnDay: d2.iso, from: '13:00', to: '15:00' });
    await notice.removeBlock(prepared[0].id);
    // The counter is proven to work: the preparation raised it by one; the count from here on is the base of "no new block"
    const createdBase = await notice.auditCount(AUDIT_BLOCK_CREATED.code);
    expect(createdBase).toBe(createdBeforePreparation + 1);
    const markBase = await notice.markBlocks();

    // Act: step 2, the owner asks for day D in the browser and gets the warning with the code of this very block
    const warned = await form.submitBlock(d.iso, '13:00', '15:00');
    expect(warned.verdict).toBe('HTTP 200 confirm');
    expect(warned.state.names).toEqual([cr.name]);
    const rightCode = warned.state.fingerprint;
    expect(rightCode).toBeTruthy();
    expect(rightCode).not.toBe(fingerprintOfD2);
    if (rightCode === undefined) throw new Error('the warning of step 2 carries no code');

    // Act: step 3, the first request (without the field "confirm") copied for day D, twice in a row
    const withoutConfirm = firstRequest.withFields({ date: d.iso, from: '13:00', to: '15:00' });
    expect(withoutConfirm.fieldValue('confirm')).toBeUndefined();
    const repeated = [await sendCopy(withoutConfirm, page), await sendCopy(withoutConfirm, page)];

    // Assert: both are asked again with the list of R and a code
    for (const reply of repeated) {
      expect(reply.verdict).toBe('HTTP 200 confirm');
      expect(reply.state.fingerprint).toBeTruthy();
      expect(reply.state.names).toEqual([cr.name]);
    }

    // Act: step 4, the confirming request copied for day D with (a) the code "x", (b) the code of day D2 left as it is, (c) an empty code
    const wrongCodeX = confirmRequest.withFields({ date: d.iso, from: '13:00', to: '15:00', confirm: 'x' });
    const codeOfOtherDay = confirmRequest.withFields({ date: d.iso, from: '13:00', to: '15:00' });
    const emptyCode = confirmRequest.withFields({ date: d.iso, from: '13:00', to: '15:00', confirm: '' });
    expect(wrongCodeX.fieldValue('confirm')).toBe('x');
    expect(codeOfOtherDay.fieldValue('confirm')).toBe(fingerprintOfD2);
    expect(emptyCode.fieldValue('confirm')).toBe('');
    const refused = [await sendCopy(wrongCodeX, page), await sendCopy(codeOfOtherDay, page), await sendCopy(emptyCode, page)];

    // Assert: each is asked again, nothing is saved, no audit record, R is the same row
    for (const reply of refused) {
      expect(reply.verdict).toBe('HTTP 200 confirm');
      expect(reply.state.fingerprint).toBeTruthy();
      expect(reply.state.names).toEqual([cr.name]);
    }
    expect(await notice.newBlocksSince(markBase)).toEqual([]);
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBase);

    // Act: step 5 (control), the same request with the right code of the warning of step 2
    const rightRequest = confirmRequest.withFields({ date: d.iso, from: '13:00', to: '15:00', confirm: rightCode });
    expect(rightRequest.fieldValue('confirm')).toBe(rightCode);
    const control = await sendCopy(rightRequest, page);

    // Assert: saved, one block 13:00-15:00 on day D, the counter one higher, R unchanged
    expect(control.verdict).toBe('HTTP 200 saved');
    const saved = await notice.newBlocksSince(markBase);
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ startsOnDay: d.iso, from: '13:00', to: '15:00' });
    expect(await notice.auditCount(AUDIT_BLOCK_CREATED.code)).toBe(createdBase + 1);
    expect(await notice.snapshot(r)).toEqual(rowBefore);
    expect(await notice.auditCountOfBookings([r])).toBe(auditOfRBefore);
  },
);
