// US-12 AK24 and AK25 for the form "Zapsat rezervaci": an overlap with a pending or confirmed booking or with a block is refused at once and
// never saved, not even after a confirmation; a booking or a block that appears between the warning and the confirmation saves nothing.
// Test cases: docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md (TC-12-49, TC-12-50, TC-12-52, TC-12-53).
// The page is read only after the answer of the sending (the form keeps the message of the last sending until a new answer comes).
import { ADMIN_TEXT, CODE, VIOLATION } from '../../data/us12';
import { AUDIT_ACTION, PLACE_LABEL } from '../../data/us12-warn';
import { WarnManualForm } from '../../pages/us12-warn-forms';
import { clientAddressOf } from '../../support/audit';
import { openDayAfter } from '../../support/dates';
import { expect, test } from '../../support/us12-fixtures';
import { ActionCopy } from '../../support/us12-copies';
import { OwnerCopies } from '../../support/us12-capture';
import { detailPath, newWritten, startOwnerDay } from '../../support/us12-start';
import {
  asksFor,
  confirmOf,
  fingerprintOf,
  instantMs,
  lastSending,
  MOVED_TO_DETAIL,
  NOTHING,
  placeBooking,
  prepareDays,
  refusedWith,
  savedOf,
  shapeOf,
} from '../../support/us12-warn-flow';

// TC-12-49
// US-12/AK24: Když se ručně zapsaná nebo upravená rezervace překrývá s jinou čekající nebo potvrzenou rezervací, nebo s blokací, pak se neuloží ani po potvrzení upozornění. (zdroj: R-07/AK2)
test(
  'a booking that overlaps a pending booking is refused at once, also when it breaks the grid too',
  { tag: ['@US-12', '@US-12/AK24', '@R-07/AK2', '@TC-12-49', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: P is pending at the studio 10:00 to 11:00; the records of creation are counted before the first sending
    const env = { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 };
    const { day, service } = await startOwnerDay(env);
    const pending = await placeBooking(testBookings, service, { isoDay: day.iso, from: '10:00', to: '11:00', status: 'pending', location: 'studio' });
    const pendingBefore = await us12.booking(pending.id);
    const form = new WarnManualForm(page);
    const createdBefore = await us12.auditCount(AUDIT_ACTION.created);
    const partA = newWritten(us12);

    // Act: step 1 (10:30, overlap of 30 minutes, nothing else broken)
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: day.iso, time: '10:30', ...partA });
    const refusedA = await form.submit();

    // Assert: refused at once, no warning and no "Přesto uložit"
    expect(shapeOf(refusedA)).toEqual(refusedWith(CODE.slotTaken));
    await expect(form.alertWith(ADMIN_TEXT.slotTaken)).toBeVisible();
    await expect(form.warning).toHaveCount(0);
    await expect(form.saveAnywayButton).toHaveCount(0);
    expect(await savedOf(us12, partA)).toEqual(NOTHING);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore);
    expect(await us12.booking(pending.id)).toEqual(pendingBefore);

    // Act: step 2 (10:15, overlap and off the grid)
    const partB = newWritten(us12);
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: day.iso, time: '10:15', ...partB });
    const refusedB = await form.submit();

    // Assert: the overlap wins over the warning about the grid
    expect(shapeOf(refusedB)).toEqual(refusedWith(CODE.slotTaken));
    await expect(form.alertWith(ADMIN_TEXT.slotTaken)).toBeVisible();
    await expect(form.warning).toHaveCount(0);
    await expect(form.saveAnywayButton).toHaveCount(0);
    expect(await savedOf(us12, partB)).toEqual(NOTHING);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore);
    expect(await us12.booking(pending.id)).toEqual(pendingBefore);
  },
);

// TC-12-50
// US-12/AK24: Když se ručně zapsaná nebo upravená rezervace překrývá s jinou čekající nebo potvrzenou rezervací, nebo s blokací, pak se neuloží ani po potvrzení upozornění. (zdroj: R-07/AK2)
test(
  'copies of a valid write that overlap a confirmed booking or a block are refused and save nothing',
  { tag: ['@US-12', '@US-12/AK24', '@R-07/AK2', '@TC-12-50'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, testBlocks, us12, extraHTTPHeaders }) => {
    // Arrange: C is confirmed 10:00 to 11:30 on D, blocks 14:00 to 15:00 and 16:15 to 16:45 on D, a block of the whole day D2
    const env = { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 };
    const { day, service } = await startOwnerDay(env);
    const day2 = openDayAfter(day);
    await prepareDays(env, [day2]);
    const confirmed = await placeBooking(testBookings, service, { isoDay: day.iso, from: '10:00', to: '11:30', status: 'confirmed', location: 'studio' });
    const blockIds = [
      await testBlocks.insert({ isoDay: day.iso, from: '14:00', to: '15:00' }),
      await testBlocks.insert({ isoDay: day.iso, from: '16:15', to: '16:45' }),
      await testBlocks.insertWholeDay(day2.iso),
    ];
    const blocksBefore = await Promise.all(blockIds.map((id) => testBlocks.instantsOf(id)));
    const confirmedBefore = await us12.booking(confirmed.id);
    const form = new WarnManualForm(page);
    const sendings = form.watchSendings();
    const sample = newWritten(us12);

    // Act: step 1 (a valid write at 12:30 is the pattern of the copies)
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: day.iso, time: '12:30', ...sample });
    const savedSample = await form.submit();
    const sampleId = await form.waitForSavedBooking();

    // Assert: the pattern is saved
    expect(shapeOf(savedSample)).toEqual(MOVED_TO_DETAIL);
    expect(savedSample.redirect).toBe(detailPath(sampleId));
    expect((await us12.onlyBookingNamed(sample.name)).id).toBe(sampleId);
    const createdAfterSample = await us12.auditCount(AUDIT_ACTION.created);
    const copies = new OwnerCopies(await ActionCopy.of(lastSending(sendings), clientAddressOf(extraHTTPHeaders)), page.context().request, us12, sample);

    // Act and assert: steps 2 to 5, every copy is refused for the occupied time and saves nothing
    const attempts = [
      { what: 'the same start as C', isoDay: day.iso, time: '10:00' },
      { what: 'inside C', isoDay: day.iso, time: '10:30' },
      { what: 'ends inside C', isoDay: day.iso, time: '09:30' },
      { what: 'starts inside C', isoDay: day.iso, time: '11:00' },
      { what: 'the same start as a block', isoDay: day.iso, time: '14:00' },
      { what: 'inside a block', isoDay: day.iso, time: '14:30' },
      { what: 'ends inside a block', isoDay: day.iso, time: '13:30' },
      { what: 'a block lies whole inside the new booking', isoDay: day.iso, time: '16:00' },
      { what: 'a block of the whole day', isoDay: day2.iso, time: '10:00' },
    ];
    for (const attempt of attempts) {
      const client = copies.next();
      const reply = await copies.send(client, { date: attempt.isoDay, time: attempt.time });
      expect(shapeOf(reply), attempt.what).toEqual(refusedWith(CODE.slotTaken));
      expect(await savedOf(us12, client), attempt.what).toEqual(NOTHING);
      expect(await us12.auditCount(AUDIT_ACTION.created), attempt.what).toBe(createdAfterSample);
      expect(await us12.booking(confirmed.id), attempt.what).toEqual(confirmedBefore);
    }
    expect(await Promise.all(blockIds.map((id) => testBlocks.instantsOf(id)))).toEqual(blocksBefore);
  },
);

// TC-12-52
// US-12/AK24: Když se ručně zapsaná nebo upravená rezervace překrývá s jinou čekající nebo potvrzenou rezervací, nebo s blokací, pak se neuloží ani po potvrzení upozornění. (zdroj: R-07/AK2)
test(
  'a booking next to another one, on the time of a cancelled one or next to a block is saved at once',
  { tag: ['@US-12', '@US-12/AK24', '@R-07/AK2', '@TC-12-52'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, testBlocks, us12 }) => {
    // Arrange: P is pending 10:00 to 11:00, K is cancelled 13:00 to 14:00, the block is 15:00 to 16:00; the pause at the studio is 0
    const env = { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 };
    const { day, service } = await startOwnerDay(env);
    await placeBooking(testBookings, service, { isoDay: day.iso, from: '10:00', to: '11:00', status: 'pending', location: 'studio' });
    const cancelled = await placeBooking(testBookings, service, { isoDay: day.iso, from: '13:00', to: '14:00', status: 'cancelled', location: 'studio' });
    await testBlocks.insert({ isoDay: day.iso, from: '15:00', to: '16:00' });
    const cancelledBefore = await us12.booking(cancelled.id);
    const form = new WarnManualForm(page);
    const wanted = [
      { what: 'starts when P ends', time: '11:00', end: '12:00' },
      { what: 'takes the time of the cancelled K', time: '13:00', end: '14:00' },
      { what: 'ends when the block starts', time: '14:00', end: '15:00' },
    ];

    // Act and assert: steps 1 to 3, each is saved at once, without a warning and without an error
    for (const item of wanted) {
      const written = newWritten(us12);
      await form.open();
      await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: day.iso, time: item.time, ...written });
      const reply = await form.submit();
      const bookingId = await form.waitForSavedBooking();
      expect(shapeOf(reply), item.what).toEqual(MOVED_TO_DETAIL);
      expect(reply.redirect, item.what).toBe(detailPath(bookingId));
      const row = await us12.onlyBookingNamed(written.name);
      expect(row, item.what).toMatchObject({ id: bookingId, status: 'confirmed', source: 'owner' });
      expect(row.startsAtMs, item.what).toBe(instantMs(day.iso, item.time));
      expect(row.endsAtMs, item.what).toBe(instantMs(day.iso, item.end));
    }

    // Assert: the cancelled booking stayed as it was
    expect(await us12.booking(cancelled.id)).toEqual(cancelledBefore);
    expect(cancelledBefore.status).toBe('cancelled');
  },
);

// TC-12-53
// US-12/AK25: Když mezi zobrazením upozornění a jeho potvrzením přibude rezervace, která zapisovaný čas překryje, pak se neuloží nic. (zdroj: R-07/AK3)
test(
  'a booking or a block that appears between the warning and the confirmation saves nothing',
  { tag: ['@US-12', '@US-12/AK24', '@US-12/AK25', '@R-07/AK2', '@R-07/AK3', '@TC-12-53'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, testBlocks, us12 }) => {
    // Arrange: D and D2, a write at 9:15 (only the grid is broken); every sending of the page is watched
    const env = { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 };
    const { day, service } = await startOwnerDay(env);
    const day2 = openDayAfter(day);
    await prepareDays(env, [day2]);
    const form = new WarnManualForm(page);
    const sendings = form.watchSendings();
    const createdBefore = await us12.auditCount(AUDIT_ACTION.created);
    const partA = newWritten(us12);

    // Act: part A, step 1 (the warning), step 2 (a pending booking X 9:00 to 10:00 appears), step 3 (the confirmation)
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: day.iso, time: '09:15', ...partA });
    const warnedA = await form.submit();
    expect(shapeOf(warnedA)).toEqual(asksFor(VIOLATION.notOnGrid));
    const appeared = await placeBooking(testBookings, service, { isoDay: day.iso, from: '09:00', to: '10:00', status: 'pending', location: 'studio' });
    const appearedBefore = await us12.booking(appeared.id);
    const refusedA = await form.submitAnyway();

    // Assert: the confirmation carried the fingerprint of the warning and was refused for the occupied time
    expect(confirmOf(lastSending(sendings))).toBe(fingerprintOf(warnedA));
    expect(shapeOf(refusedA)).toEqual(refusedWith(CODE.slotTaken));
    await expect(form.alertWith(ADMIN_TEXT.slotTaken)).toBeVisible();
    expect(await savedOf(us12, partA)).toEqual(NOTHING);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore);
    expect(await us12.booking(appeared.id)).toEqual(appearedBefore);

    // Act: part B, step 4 (the warning on D2), step 5 (a block 9:30 to 10:30 appears), step 6 (the confirmation)
    const partB = newWritten(us12);
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: day2.iso, time: '09:15', ...partB });
    const warnedB = await form.submit();
    expect(shapeOf(warnedB)).toEqual(asksFor(VIOLATION.notOnGrid));
    const blockId = await testBlocks.insert({ isoDay: day2.iso, from: '09:30', to: '10:30' });
    const blockBefore = await testBlocks.instantsOf(blockId);
    const refusedB = await form.submitAnyway();

    // Assert: refused for the block, nothing saved, the block as it was
    expect(confirmOf(lastSending(sendings))).toBe(fingerprintOf(warnedB));
    expect(shapeOf(refusedB)).toEqual(refusedWith(CODE.slotTaken));
    await expect(form.alertWith(ADMIN_TEXT.slotTaken)).toBeVisible();
    expect(await savedOf(us12, partB)).toEqual(NOTHING);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore);
    expect(await testBlocks.instantsOf(blockId)).toEqual(blockBefore);
  },
);
