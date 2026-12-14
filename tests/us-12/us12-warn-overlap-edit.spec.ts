// US-12 AK24 and AK25 for the form "Upravit rezervaci": an edit that would overlap another booking or a block is refused and changes nothing,
// also when a booking or a block appears between the warning and the confirmation of the edit.
// Test cases: docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md (TC-12-51, TC-12-54).
// The page is read only after the answer of the sending (the form keeps the message of the last sending until a new answer comes).
import { ADMIN_TEXT, CODE, VIOLATION } from '../../data/us12';
import { WarnEditForm } from '../../pages/us12-warn-forms';
import { clientAddressOf } from '../../support/audit';
import { openDayAfter } from '../../support/dates';
import { ActionCopy } from '../../support/us12-copies';
import { expect, test } from '../../support/us12-fixtures';
import { startOwnerDay } from '../../support/us12-start';
import { asksFor, confirmOf, fingerprintOf, lastSending, placeBooking, prepareDays, refusedWith, shapeOf } from '../../support/us12-warn-flow';

// TC-12-51
// US-12/AK24: Když se ručně zapsaná nebo upravená rezervace překrývá s jinou čekající nebo potvrzenou rezervací, nebo s blokací, pak se neuloží ani po potvrzení upozornění. (zdroj: R-07/AK2)
test(
  'an edit that would overlap another booking or a block is refused and the booking stays where it was',
  { tag: ['@US-12', '@US-12/AK24', '@R-07/AK2', '@TC-12-51', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, testBlocks, us12, extraHTTPHeaders }) => {
    // Arrange: R is pending 10:00 to 11:00, P is confirmed 13:00 to 14:00, the block is 15:00 to 16:00 (all at the studio on D)
    const env = { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 };
    const { day, service } = await startOwnerDay(env);
    const edited = await placeBooking(testBookings, service, { isoDay: day.iso, from: '10:00', to: '11:00', status: 'pending', location: 'studio' });
    const other = await placeBooking(testBookings, service, { isoDay: day.iso, from: '13:00', to: '14:00', status: 'confirmed', location: 'studio' });
    const blockId = await testBlocks.insert({ isoDay: day.iso, from: '15:00', to: '16:00' });
    const editedBefore = await us12.booking(edited.id);
    const otherBefore = await us12.booking(other.id);
    const blockBefore = await testBlocks.instantsOf(blockId);
    const form = new WarnEditForm(page);
    const sendings = form.watchSendings();

    // Act: part A, step 1 (R on 13:30 through the form)
    await form.open(edited.id);
    await form.changeTime('13:30');
    const refusedA = await form.submit();

    // Assert: refused at once, without a warning and without "Přesto uložit"; nothing changed, no audit record
    expect(shapeOf(refusedA)).toEqual(refusedWith(CODE.slotTaken));
    await expect(form.alertWith(ADMIN_TEXT.slotTaken)).toBeVisible();
    await expect(form.warning).toHaveCount(0);
    await expect(form.saveAnywayButton).toHaveCount(0);
    expect(await us12.booking(edited.id)).toEqual(editedBefore);
    expect(await us12.auditOf(edited.id)).toEqual([]);

    // Act: parts B and C, steps 2 and 3 (copies of the request of step 1: on the block 15:00, and 13:15 which is off the grid too)
    const request = await ActionCopy.of(lastSending(sendings), clientAddressOf(extraHTTPHeaders));
    const api = page.context().request;
    const onBlock = await request.withFields({ time: '15:00' }).send(api);
    const afterBlock = await us12.booking(edited.id);
    const offGrid = await request.withFields({ time: '13:15' }).send(api);

    // Assert: both refused for the occupied time, the booking, the other booking and the block stayed as they were
    expect(shapeOf(onBlock)).toEqual(refusedWith(CODE.slotTaken));
    expect(afterBlock).toEqual(editedBefore);
    expect(shapeOf(offGrid)).toEqual(refusedWith(CODE.slotTaken));
    expect(await us12.booking(edited.id)).toEqual(editedBefore);
    expect(await us12.auditOf(edited.id)).toEqual([]);
    expect(await us12.booking(other.id)).toEqual(otherBefore);
    expect(await testBlocks.instantsOf(blockId)).toEqual(blockBefore);
  },
);

// TC-12-54
// US-12/AK25: Když mezi zobrazením upozornění a jeho potvrzením přibude rezervace, která zapisovaný čas překryje, pak se neuloží nic. (zdroj: R-07/AK3)
test(
  'a booking or a block that appears between the warning and the confirmation of an edit changes nothing',
  { tag: ['@US-12', '@US-12/AK25', '@R-07/AK3', '@TC-12-54'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, testBlocks, us12 }) => {
    // Arrange: R on D and R2 on D2 are pending at the studio 10:00 to 11:00; the edit moves each of them to 9:15 (only the grid is broken)
    const env = { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 };
    const { day, service } = await startOwnerDay(env);
    const day2 = openDayAfter(day);
    await prepareDays(env, [day2]);
    const first = await placeBooking(testBookings, service, { isoDay: day.iso, from: '10:00', to: '11:00', status: 'pending', location: 'studio' });
    const second = await placeBooking(testBookings, service, { isoDay: day2.iso, from: '10:00', to: '11:00', status: 'pending', location: 'studio' });
    const firstBefore = await us12.booking(first.id);
    const secondBefore = await us12.booking(second.id);
    const form = new WarnEditForm(page);
    const sendings = form.watchSendings();

    // Act: part A, step 1 (the warning), step 2 (a pending booking X 9:00 to 10:00 appears), step 3 (the confirmation)
    await form.open(first.id);
    await form.changeTime('09:15');
    const warnedA = await form.submit();
    expect(shapeOf(warnedA)).toEqual(asksFor(VIOLATION.notOnGrid));
    const appeared = await placeBooking(testBookings, service, { isoDay: day.iso, from: '09:00', to: '10:00', status: 'pending', location: 'studio' });
    const appearedBefore = await us12.booking(appeared.id);
    const refusedA = await form.submitAnyway();

    // Assert: the confirmation carried the fingerprint of the warning, was refused, and R stayed on 10:00 to 11:00
    expect(confirmOf(lastSending(sendings))).toBe(fingerprintOf(warnedA));
    expect(shapeOf(refusedA)).toEqual(refusedWith(CODE.slotTaken));
    await expect(form.alertWith(ADMIN_TEXT.slotTaken)).toBeVisible();
    expect(await us12.booking(first.id)).toEqual(firstBefore);
    expect(await us12.auditOf(first.id)).toEqual([]);
    expect(await us12.booking(appeared.id)).toEqual(appearedBefore);

    // Act: part B, step 4 (the warning on R2), step 5 (a block 9:00 to 9:45 appears), step 6 (the confirmation)
    await form.open(second.id);
    await form.changeTime('09:15');
    const warnedB = await form.submit();
    expect(shapeOf(warnedB)).toEqual(asksFor(VIOLATION.notOnGrid));
    const blockId = await testBlocks.insert({ isoDay: day2.iso, from: '09:00', to: '09:45' });
    const blockBefore = await testBlocks.instantsOf(blockId);
    const refusedB = await form.submitAnyway();

    // Assert: refused for the block, R2 stayed on 10:00 to 11:00, the block as it was
    expect(confirmOf(lastSending(sendings))).toBe(fingerprintOf(warnedB));
    expect(shapeOf(refusedB)).toEqual(refusedWith(CODE.slotTaken));
    await expect(form.alertWith(ADMIN_TEXT.slotTaken)).toBeVisible();
    expect(await us12.booking(second.id)).toEqual(secondBefore);
    expect(await us12.auditOf(second.id)).toEqual([]);
    expect(await testBlocks.instantsOf(blockId)).toEqual(blockBefore);
  },
);
