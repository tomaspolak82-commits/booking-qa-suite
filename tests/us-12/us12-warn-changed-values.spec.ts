// US-12 AK26 for the form "Zapsat rezervaci": a value the owner changes between the warning and the confirmation, or a change of the list of the
// broken rules or of the service, brings the warning again and saves nothing; only a confirmation of the last warning saves.
// Test cases: docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md (TC-12-55, TC-12-56).
// The page is read only after the answer of the sending (the form keeps the message of the last sending until a new answer comes).
import { PLACE, VIOLATION } from '../../data/us12';
import { AUDIT_ACTION, CLIENT_ADDRESS, NOTE, PLACE_LABEL, VIOLATION_TEXT } from '../../data/us12-warn';
import { WarnManualForm } from '../../pages/us12-warn-forms';
import { openDayAfter } from '../../support/dates';
import { uniqueName } from '../../support/services';
import { expect, test } from '../../support/us12-fixtures';
import { createService, detailPath, newWritten, SERVICE_B, startOwnerDay } from '../../support/us12-start';
import { asksFor, confirmOf, fingerprintOf, instantMs, lastSending, MOVED_TO_DETAIL, NOTHING, placeBooking, prepareDays, savedOf, shapeOf } from '../../support/us12-warn-flow';

// TC-12-55
// US-12/AK26: Když se mezi zobrazením upozornění a jeho potvrzením změní seznam porušení (jiná pravidla nebo jiné odeslané hodnoty), pak aplikace upozornění ukáže znovu a neuloží nic. (zdroj: R-07/AK3)
test(
  'a change of any sent value between the warning and the confirmation brings the warning again, the last confirmation saves the last values',
  { tag: ['@US-12', '@US-12/AK26', '@R-07/AK3', '@TC-12-55'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 }) => {
    // Arrange: services A (60 minutes) and B (90 minutes, 1 200 CZK), D, at the client from 9:15 (only the grid is broken)
    const env = { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 };
    const { day, service } = await startOwnerDay(env);
    const serviceB = await createService(env, 'QA Zapis sluzba B', SERVICE_B);
    const form = new WarnManualForm(page);
    const sendings = form.watchSendings();
    const first = newWritten(us12);
    const other = newWritten(us12);
    const newAddress = 'QA Nova ulice 5, Brno';
    const createdBefore = await us12.auditCount(AUDIT_ACTION.created);

    // Act: step 1
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.clientHome, isoDay: day.iso, time: '09:15', ...first, address: CLIENT_ADDRESS, note: NOTE.original });
    const warned = await form.submit();
    expect(shapeOf(warned)).toEqual(asksFor(VIOLATION.notOnGrid));
    const fingerprints = [fingerprintOf(warned)];

    // Act and assert: steps 2 to 7, one value changes at a time and the confirmation of the previous warning is not enough
    const changes = [
      { what: 'the note', apply: () => form.changeNote(NOTE.changed) },
      { what: 'the name', apply: () => form.changeName(other.name) },
      { what: 'the phone', apply: () => form.changePhone(other.phone) },
      { what: 'the address', apply: () => form.changeAddress(newAddress) },
      { what: 'the service', apply: () => form.changeService(serviceB.name) },
      { what: 'the time', apply: () => form.changeTime('09:45') },
    ];
    for (const change of changes) {
      await change.apply();
      const reply = await form.submitAnyway();
      expect(confirmOf(lastSending(sendings)), change.what).toBe(fingerprints.at(-1));
      expect(shapeOf(reply), change.what).toEqual(asksFor(VIOLATION.notOnGrid));
      fingerprints.push(fingerprintOf(reply));
      await expect(form.warningItems, change.what).toHaveText([VIOLATION_TEXT.NOT_ON_GRID]);
      expect(await savedOf(us12, first), change.what).toEqual(NOTHING);
      expect(await savedOf(us12, other), change.what).toEqual(NOTHING);
      expect(await us12.auditCount(AUDIT_ACTION.created), change.what).toBe(createdBefore);
    }
    expect(new Set(fingerprints).size).toBe(fingerprints.length);

    // Act: step 8 (no change since the last warning)
    const saved = await form.submitAnyway();
    const bookingId = await form.waitForSavedBooking();

    // Assert: the confirmation carried the last fingerprint and saved the last values, with service B from 9:45 to 11:15
    expect(confirmOf(lastSending(sendings))).toBe(fingerprints.at(-1));
    expect(shapeOf(saved)).toEqual(MOVED_TO_DETAIL);
    expect(saved.redirect).toBe(detailPath(bookingId));
    const row = await us12.onlyBookingNamed(other.name);
    expect(row).toMatchObject({
      id: bookingId,
      status: 'confirmed',
      source: 'owner',
      location: PLACE.clientHome,
      customerPhone: other.phone,
      customerAddress: newAddress,
      note: NOTE.changed,
      serviceId: serviceB.id,
      serviceName: serviceB.name,
      durationMinutes: 90,
      priceCzk: 1200,
    });
    expect(row.startsAtMs).toBe(instantMs(day.iso, '09:45'));
    expect(row.endsAtMs).toBe(instantMs(day.iso, '11:15'));
    expect(await us12.bookingsNamed(first.name)).toEqual([]);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore + 1);
  },
);

// TC-12-56
// US-12/AK26: Když se mezi zobrazením upozornění a jeho potvrzením změní seznam porušení (jiná pravidla nebo jiné odeslané hodnoty), pak aplikace upozornění ukáže znovu a neuloží nic. (zdroj: R-07/AK3)
test(
  'a new list of broken rules or a renamed service between the warning and the confirmation brings the warning again; no rule left saves at once',
  { tag: ['@US-12', '@US-12/AK26', '@R-07/AK3', '@TC-12-56'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: grid 30, travel pause 30; D, D2 and D3 are open 9:00 to 17:00; the writes are at the client
    const env = { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 };
    const { day, service } = await startOwnerDay(env);
    const day2 = openDayAfter(day);
    const day3 = openDayAfter(day2);
    await prepareDays(env, [day2, day3]);
    const form = new WarnManualForm(page);
    const sendings = form.watchSendings();
    const createdBefore = await us12.auditCount(AUDIT_ACTION.created);

    // Act: part A, step 1 (D 11:15: the grid), step 2 (P at the client 10:00 to 11:00 appears), step 3 (the confirmation)
    const partA = newWritten(us12);
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.clientHome, isoDay: day.iso, time: '11:15', address: CLIENT_ADDRESS, ...partA });
    const warnedA = await form.submit();
    expect(shapeOf(warnedA)).toEqual(asksFor(VIOLATION.notOnGrid));
    await placeBooking(testBookings, service, { isoDay: day.iso, from: '10:00', to: '11:00', status: 'confirmed', location: 'client_home' });
    const newListA = await form.submitAnyway();

    // Assert: the list now has the grid and the pause, the fingerprint is another one, nothing is saved
    expect(confirmOf(lastSending(sendings))).toBe(fingerprintOf(warnedA));
    expect(shapeOf(newListA)).toEqual(asksFor(VIOLATION.notOnGrid, VIOLATION.pause));
    expect(fingerprintOf(newListA)).not.toBe(fingerprintOf(warnedA));
    // The button is disabled while the sending runs, so enabled again means that the page shows this answer
    await expect(form.saveAnywayButton).toBeEnabled();
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.NOT_ON_GRID, VIOLATION_TEXT.PAUSE]);
    expect(await savedOf(us12, partA)).toEqual(NOTHING);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore);

    // Act: part A, step 4 (the confirmation of the new warning)
    const savedA = await form.submitAnyway();
    const bookingA = await form.waitForSavedBooking();

    // Assert: confirmed on D from 11:15 to 12:15 at the client
    expect(confirmOf(lastSending(sendings))).toBe(fingerprintOf(newListA));
    expect(savedA.redirect).toBe(detailPath(bookingA));
    const rowA = await us12.onlyBookingNamed(partA.name);
    expect(rowA).toMatchObject({ id: bookingA, status: 'confirmed', source: 'owner', location: PLACE.clientHome });
    expect(rowA.startsAtMs).toBe(instantMs(day.iso, '11:15'));
    expect(rowA.endsAtMs).toBe(instantMs(day.iso, '12:15'));

    // Act: part B, step 5 (D2 11:15: the grid), step 6 (the service is renamed), step 7 (the confirmation)
    const partB = newWritten(us12);
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.clientHome, isoDay: day2.iso, time: '11:15', address: CLIENT_ADDRESS, ...partB });
    const warnedB = await form.submit();
    expect(shapeOf(warnedB)).toEqual(asksFor(VIOLATION.notOnGrid));
    const renamed = uniqueName('QA Zapis sluzba prejmenovana');
    await testServices.edit(service.id, { name: renamed, durationMinutes: service.durationMinutes, priceCzk: service.priceCzk });
    const newServiceB = await form.submitAnyway();

    // Assert: the same rule, but another fingerprint (the service reads differently now), nothing is saved
    expect(confirmOf(lastSending(sendings))).toBe(fingerprintOf(warnedB));
    expect(shapeOf(newServiceB)).toEqual(asksFor(VIOLATION.notOnGrid));
    expect(fingerprintOf(newServiceB)).not.toBe(fingerprintOf(warnedB));
    await expect(form.saveAnywayButton).toBeEnabled();
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.NOT_ON_GRID]);
    expect(await savedOf(us12, partB)).toEqual(NOTHING);

    // Act: part B, step 8 (the confirmation, then the service gets its name back)
    const savedB = await form.submitAnyway();
    await form.waitForSavedBooking();
    await testServices.edit(service.id, { name: service.name, durationMinutes: service.durationMinutes, priceCzk: service.priceCzk });

    // Assert: the booking carries the new name of the service in its snapshot
    expect(confirmOf(lastSending(sendings))).toBe(fingerprintOf(newServiceB));
    expect(shapeOf(savedB)).toEqual(MOVED_TO_DETAIL);
    const rowB = await us12.onlyBookingNamed(partB.name);
    expect(rowB).toMatchObject({ status: 'confirmed', source: 'owner', serviceName: renamed });
    expect(rowB.startsAtMs).toBe(instantMs(day2.iso, '11:15'));

    // Act: part C1, step 9 (grid 15; Q at the client D3 10:00 to 11:00; the warning is only about the pause), step 10 (Q is cancelled)
    await rules.useRules({ slotIntervalMinutes: 15 });
    const partC1 = newWritten(us12);
    const quarter = await placeBooking(testBookings, service, { isoDay: day3.iso, from: '10:00', to: '11:00', status: 'confirmed', location: 'client_home' });
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.clientHome, isoDay: day3.iso, time: '11:15', address: CLIENT_ADDRESS, ...partC1 });
    const warnedC1 = await form.submit();
    expect(shapeOf(warnedC1)).toEqual(asksFor(VIOLATION.pause));
    await testBookings.cancelByOwner(quarter.id);
    const savedC1 = await form.submitAnyway();
    await form.waitForSavedBooking();

    // Assert: no rule is left, so the confirmation saves at once (decision of the night run in docs/decisions.md; Tomáš may change it)
    expect(confirmOf(lastSending(sendings))).toBe(fingerprintOf(warnedC1));
    expect(shapeOf(savedC1)).toEqual(MOVED_TO_DETAIL);
    const rowC1 = await us12.onlyBookingNamed(partC1.name);
    expect(rowC1.startsAtMs).toBe(instantMs(day3.iso, '11:15'));
    expect(rowC1.endsAtMs).toBe(instantMs(day3.iso, '12:15'));
    expect((await us12.auditOf(rowC1.id)).map((entry) => entry.action)).toEqual([AUDIT_ACTION.created]);

    // Act: part C2, steps 11 and 12 (Q2 at the client D3 14:00 to 15:00; the warning is about the pause; the time changes to 16:00)
    const partC2 = newWritten(us12);
    await placeBooking(testBookings, service, { isoDay: day3.iso, from: '14:00', to: '15:00', status: 'confirmed', location: 'client_home' });
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.clientHome, isoDay: day3.iso, time: '15:15', address: CLIENT_ADDRESS, ...partC2 });
    const warnedC2 = await form.submit();
    expect(shapeOf(warnedC2)).toEqual(asksFor(VIOLATION.pause));
    await form.changeTime('16:00');
    const savedC2 = await form.submitAnyway();
    await form.waitForSavedBooking();

    // Assert: saved at once with the new time 16:00 to 17:00, not 15:15
    expect(confirmOf(lastSending(sendings))).toBe(fingerprintOf(warnedC2));
    expect(shapeOf(savedC2)).toEqual(MOVED_TO_DETAIL);
    const rowC2 = await us12.onlyBookingNamed(partC2.name);
    expect(rowC2.startsAtMs).toBe(instantMs(day3.iso, '16:00'));
    expect(rowC2.endsAtMs).toBe(instantMs(day3.iso, '17:00'));
  },
);
