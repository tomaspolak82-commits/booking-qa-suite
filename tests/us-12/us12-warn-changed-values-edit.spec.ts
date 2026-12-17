// US-12 AK26 for the form "Upravit rezervaci": a value changed between the warning and the confirmation, or a new list of the broken rules, brings
// the warning again and changes nothing; only a confirmation of the last warning saves, and the audit record keeps no personal value.
// Test cases: docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md (TC-12-60).
// The page is read only after the answer of the sending (the form keeps the message of the last sending until a new answer comes).
import { VIOLATION } from '../../data/us12';
import { AUDIT_ACTION, NOTE, VIOLATION_TEXT } from '../../data/us12-warn';
import { WarnEditForm } from '../../pages/us12-warn-forms';
import { expect, test } from '../../support/us12-fixtures';
import { newWritten, startOwnerDay } from '../../support/us12-start';
import { asksFor, confirmOf, fingerprintOf, instantMs, lastSending, placeBooking, SAVED_EDIT, shapeOf } from '../../support/us12-warn-flow';

// TC-12-60
// US-12/AK26: Když se mezi zobrazením upozornění a jeho potvrzením změní seznam porušení (jiná pravidla nebo jiné odeslané hodnoty), pak aplikace upozornění ukáže znovu a neuloží nic. (zdroj: R-07/AK3)
test(
  'an edit with a changed value or a changed list of broken rules brings the warning again, the last confirmation saves',
  { tag: ['@US-12', '@US-12/AK26', '@R-07/AK3', '@TC-12-60'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: R is pending at the client on D 10:00 to 11:00 with a note; the edit moves it to 9:15 (only the grid is broken)
    const env = { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 };
    const { day, service } = await startOwnerDay(env);
    const booking = await placeBooking(testBookings, service, { isoDay: day.iso, from: '10:00', to: '11:00', status: 'pending', location: 'client_home', note: NOTE.original });
    const before = await us12.booking(booking.id);
    const other = newWritten(us12);
    const newAddress = 'QA Nova ulice 5, Brno';
    const form = new WarnEditForm(page);
    const sendings = form.watchSendings();

    // Act: step 1
    await form.open(booking.id);
    await form.changeTime('09:15');
    const warned = await form.submit();

    // Assert: the warning is about the grid, R is untouched
    expect(shapeOf(warned)).toEqual(asksFor(VIOLATION.notOnGrid));
    await expect(form.warning).toBeVisible();
    await expect(form.saveAnywayButton).toBeEnabled();
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.NOT_ON_GRID]);
    expect(await us12.booking(booking.id)).toEqual(before);
    expect(await us12.auditOf(booking.id)).toEqual([]);
    const fingerprints = [fingerprintOf(warned)];

    // Act and assert: steps 2 to 7, a value changes (steps 2 to 5), then only the list of the rules (step 6), then the time and the list (step 7)
    const changes = [
      { what: 'the note', apply: () => form.changeNote(NOTE.changed), violations: [VIOLATION.notOnGrid] },
      { what: 'the name', apply: () => form.changeName(other.name), violations: [VIOLATION.notOnGrid] },
      { what: 'the phone', apply: () => form.changePhone(other.phone), violations: [VIOLATION.notOnGrid] },
      { what: 'the address', apply: () => form.changeAddress(newAddress), violations: [VIOLATION.notOnGrid] },
      {
        what: 'a booking Q before R appears, no field changes',
        apply: async () => {
          await placeBooking(testBookings, service, { isoDay: day.iso, from: '08:00', to: '09:00', status: 'confirmed', location: 'client_home' });
        },
        violations: [VIOLATION.notOnGrid, VIOLATION.pause],
      },
      { what: 'the time moves to 16:45', apply: () => form.changeTime('16:45'), violations: [VIOLATION.notOnGrid, VIOLATION.outsideHours] },
    ];
    for (const change of changes) {
      await change.apply();
      const reply = await form.submitAnyway();
      expect(confirmOf(lastSending(sendings)), change.what).toBe(fingerprints.at(-1));
      expect(shapeOf(reply), change.what).toEqual(asksFor(...change.violations));
      // The button is disabled while the sending runs, so enabled again means that the page shows this answer
      await expect(form.saveAnywayButton, change.what).toBeEnabled();
      await expect(form.warning, change.what).toBeVisible();
      await expect(form.warningItems, change.what).toHaveText(change.violations.map((violation) => VIOLATION_TEXT[violation]));
      fingerprints.push(fingerprintOf(reply));
      expect(await us12.booking(booking.id), change.what).toEqual(before);
      expect(await us12.auditOf(booking.id), change.what).toEqual([]);
    }
    expect(new Set(fingerprints).size).toBe(fingerprints.length);

    // Act: step 8 (no change since the last warning)
    const saved = await form.submitAnyway();

    // Assert: the answer is "saved" (no move to another page), the confirmation carried the last fingerprint
    expect(confirmOf(lastSending(sendings))).toBe(fingerprints.at(-1));
    expect(shapeOf(saved)).toEqual(SAVED_EDIT);

    // Assert: R is 16:45 to 17:45 with the last values and version 2; one audit record names the changed fields, not their values
    await expect(form.saveAnywayButton).toHaveCount(0);
    const row = await us12.booking(booking.id);
    expect(row).toMatchObject({ version: 2, status: 'pending', customerName: other.name, customerPhone: other.phone, customerAddress: newAddress, note: NOTE.changed });
    expect(row.startsAtMs).toBe(instantMs(day.iso, '16:45'));
    expect(row.endsAtMs).toBe(instantMs(day.iso, '17:45'));
    const audit = await us12.auditOf(booking.id);
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({ action: AUDIT_ACTION.updated, actor: 'owner' });
    expect(audit[0].before).toEqual({ startsAt: new Date(before.startsAtMs).toISOString() });
    expect(audit[0].after).toEqual({
      startsAt: new Date(instantMs(day.iso, '16:45')).toISOString(),
      changedPersonal: 'customerName,customerPhone,customerAddress,note',
    });
    const written = JSON.stringify(audit[0]);
    for (const personal of [other.name, other.phone, newAddress, NOTE.changed]) expect(written).not.toContain(personal);
  },
);
