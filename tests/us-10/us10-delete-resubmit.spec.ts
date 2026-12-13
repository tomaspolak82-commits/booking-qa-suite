// US-10 AK15: the original form of the client sent again after the booking was deleted is a new submission with all the checks, ALTCHA
// included: it does not bring back the deleted booking, a spent or missing solution is refused, a taken time, a switched-off service, an
// empty name and a reached limit of the address are refused too, and with everything valid it saves a new booking.
// Test cases: docs/test-cases/US-10-smazani-rezervace.md (TC-10-30, TC-10-31, TC-10-34).
// The first send is made in the browser with the real widget (support/us10-delete-resubmit.ts), the owner deletes the booking in a second
// browser (fixture otherOwnerPage), the copies of the request are sent from outside the browser (support/replay.ts). The server's clock stays
// real: its challenge of ALTCHA is checked by the real clock (the batch, "ALTCHA (jen AK15)").
import { DELETED_AUDIT_ACTION } from '../../data/us10-delete';
import { Us10DeleteDetailPage } from '../../pages/us10-delete-detail-page';
import { foreignClient } from '../../support/clients';
import { withoutField } from '../../support/bot-check-replay';
import { refusedMarkers, savedMarkers } from '../../support/replay';
import { uniqueName } from '../../support/services';
import { requireYoungChallenge } from '../../support/us10-delete-data';
import { expect, test } from '../../support/us10-delete-fixtures';
import { newSolution, sendFirstForm } from '../../support/us10-delete-resubmit';
import { startDeleteDay } from '../../support/us10-delete-start';

// TC-10-30
// US-10/AK15: Když se po smazání rezervace znovu odešle původní formulář klienta, pak se bere jako nové odeslání se všemi kontrolami včetně ALTCHA (nevrátí smazanou rezervaci). (zdroj: M-11/AK3)
test(
  'the original form sent again after the booking was deleted is refused by ALTCHA and returns nothing',
  { tag: ['@US-10', '@US-10/AK15', '@M-11/AK3', '@TC-10-30'] },
  async ({ page, otherOwnerPage, request, extraHTTPHeaders, db, ownerPassword, testOwner, serverClock, testServices, testSettings, testBookings, testAudit, deleteData, botRows }) => {
    // Arrange: day D, own service, the owner signed in in a second browser; the clock of the server stays real
    const { service, day } = await startDeleteDay({ signIn: otherOwnerPage, db, ownerPassword, testOwner, serverClock, testServices, testSettings }, { realClock: true });

    // Steps 1 and 2: the client sends the form in the browser at 10:00 "u nás" (the counter of its address was read before) and waits for the confirmation
    const first = await sendFirstForm({ page, extraHTTPHeaders, testBookings, testAudit, botRows }, { service, isoDay: day.iso });

    // Step 3: the booking is stored once and the counter of the address went up by one
    const stored = await testBookings.findByCustomerName(first.name);
    expect(stored).toHaveLength(1);
    const bookingId = stored[0].id;
    deleteData.trackBooking(bookingId);
    const submissionsAfterSave = await testAudit.submissionsFor(first.address);
    expect(submissionsAfterSave).toBe(first.submissionsBefore + 1);

    // Step 4: the owner deletes the booking with the two clicks and lands on the overview
    const detail = new Us10DeleteDetailPage(otherOwnerPage);
    await detail.open(bookingId);
    expect((await detail.askToDelete()).state?.status).toBe('confirm');
    const deleted = await detail.deleteForGood();
    expect(deleted.status).toBe(200);
    expect(deleted.redirect).toBe('/sprava');
    await expect(otherOwnerPage).toHaveURL('/sprava');

    // Step 5: no row for the name or the phone, one record of the creation, and the counter did not go down
    expect(await testBookings.findByCustomerName(first.name)).toHaveLength(0);
    expect(await testBookings.findByPhone(first.phone)).toHaveLength(0);
    expect(await testAudit.bookingCreatedFor(bookingId)).toBe(1);
    const createdAfterDeletion = await testAudit.bookingCreatedCount();
    expect(await testAudit.submissionsFor(first.address)).toBe(submissionsAfterSave);

    // Step 6: the original request again, unchanged: its solution is spent
    requireYoungChallenge(first.sentAtMs);
    const again = await first.captured.send(request);
    expect(again.status).toBe(200);
    for (const marker of refusedMarkers('BOT_CHECK_USED')) expect(again.text).toContain(marker);
    expect(again.text).not.toContain('"status":"saved"');
    expect(again.text).not.toContain('"summary"');
    expect(await testBookings.findByCustomerName(first.name)).toHaveLength(0);
    expect(await testBookings.findByPhone(first.phone)).toHaveLength(0);
    expect(await testAudit.bookingCreatedCount()).toBe(createdAfterDeletion);
    expect(await testAudit.submissionsFor(first.address)).toBe(submissionsAfterSave);

    // Step 7: a copy without the field of ALTCHA
    const withoutSolution = await withoutField(first.captured, 'altcha').send(request);
    expect(withoutSolution.status).toBe(200);
    for (const marker of refusedMarkers('BOT_CHECK_FAILED')) expect(withoutSolution.text).toContain(marker);
    expect(withoutSolution.text).not.toContain('"status":"saved"');
    expect(await testBookings.findByCustomerName(first.name)).toHaveLength(0);
    expect(await testBookings.findByPhone(first.phone)).toHaveLength(0);
    expect(await testAudit.bookingCreatedCount()).toBe(createdAfterDeletion);
    expect(await testAudit.submissionsFor(first.address)).toBe(submissionsAfterSave);
  },
);

// TC-10-31
// US-10/AK15: Když se po smazání rezervace znovu odešle původní formulář klienta, pak se bere jako nové odeslání se všemi kontrolami včetně ALTCHA (nevrátí smazanou rezervaci). (zdroj: M-11/AK3)
// Tady protějšek: s novým platným řešením projde všemi kontrolami jako nová rezervace.
test(
  'the original form sent again after the booking was deleted, with a new solution, is checked as a new one: refused for a taken time and saved as a new booking when the time is free',
  { tag: ['@US-10', '@US-10/AK15', '@M-11/AK3', '@TC-10-31'] },
  async ({ page, otherOwnerPage, request, extraHTTPHeaders, db, ownerPassword, testOwner, serverClock, testServices, testSettings, testBookings, testAudit, deleteData, botRows }) => {
    // Arrange: day D, own service, the owner in a second browser
    const { service, day } = await startDeleteDay({ signIn: otherOwnerPage, db, ownerPassword, testOwner, serverClock, testServices, testSettings }, { realClock: true });

    // Steps 1 and 2: the client sends the form at 10:00 in the browser
    const first = await sendFirstForm({ page, extraHTTPHeaders, testBookings, testAudit, botRows }, { service, isoDay: day.iso });

    // Step 3: the stored booking (its id) and the counter
    const stored = await testBookings.findByCustomerName(first.name);
    expect(stored).toHaveLength(1);
    const oldId = stored[0].id;
    deleteData.trackBooking(oldId);
    const submissionsAfterSave = await testAudit.submissionsFor(first.address);
    expect(submissionsAfterSave).toBe(first.submissionsBefore + 1);

    // Step 4: the owner deletes it; the counter after the deletion
    const detail = new Us10DeleteDetailPage(otherOwnerPage);
    await detail.open(oldId);
    expect((await detail.askToDelete()).state?.status).toBe('confirm');
    const deleted = await detail.deleteForGood();
    expect(deleted.redirect).toBe('/sprava');
    await expect(otherOwnerPage).toHaveURL('/sprava');
    const submissionsAfterDeletion = await testAudit.submissionsFor(first.address);
    expect(submissionsAfterDeletion).toBe(submissionsAfterSave);

    // Step 5: somebody else's booking X at the same time 10:00 and the service renamed (the same service, only its name changes)
    const other = foreignClient();
    const otherId = await testBookings.insertOccupying({
      service,
      isoDay: day.iso,
      from: '10:00',
      to: '11:00',
      status: 'pending',
      location: 'studio',
      address: null,
      customerName: other.name,
      customerPhone: other.phone,
    });
    deleteData.trackBooking(otherId);
    const newServiceName = uniqueName('QA masaz prejmenovana');
    await testServices.edit(service.id, { name: newServiceName, durationMinutes: service.durationMinutes, priceCzk: service.priceCzk });

    // Steps 6 and 7: the request again with a new solution and the same form number: the time is taken; nothing is stored or counted for the client
    requireYoungChallenge(first.sentAtMs);
    const taken = await first.captured.withFields({ altcha: await newSolution(request, botRows) }).send(request);
    expect(taken.status).toBe(200);
    for (const marker of refusedMarkers('SLOT_TAKEN')) expect(taken.text).toContain(marker);
    expect(taken.text).not.toContain('"status":"saved"');
    expect(await testBookings.findByCustomerName(first.name)).toHaveLength(0);
    expect(await testBookings.findByPhone(first.phone)).toHaveLength(0);
    expect(await testAudit.submissionsFor(first.address)).toBe(submissionsAfterDeletion);

    // Step 8: X is deleted, the time is free
    await testBookings.removeByCustomerName(other.name);
    const createdBeforeLast = await testAudit.bookingCreatedCount();

    // Steps 9 and 10: the request again with one more new solution: a new booking with the new name of the service, a new id, and the counter up by one
    requireYoungChallenge(first.sentAtMs);
    const saved = await first.captured.withFields({ altcha: await newSolution(request, botRows) }).send(request);
    expect(saved.status).toBe(200);
    for (const marker of savedMarkers({ service: newServiceName, name: first.name, phone: first.phone })) expect(saved.text).toContain(marker);
    expect(saved.text).not.toContain('"status":"error"');
    const byName = await testBookings.findByCustomerName(first.name);
    expect(byName).toHaveLength(1);
    expect(await testBookings.findByPhone(first.phone)).toHaveLength(1);
    const newBooking = byName[0];
    deleteData.trackBooking(newBooking.id);
    expect(newBooking.id).not.toBe(oldId);
    expect(newBooking).toMatchObject({ status: 'pending', startsOnDay: day.iso, startsAtTime: '10:00', serviceName: newServiceName });
    expect(await testAudit.bookingCreatedFor(newBooking.id)).toBe(1);
    expect(await testAudit.bookingCreatedFor(oldId)).toBe(1);
    expect((await deleteData.auditOf(oldId)).filter((record) => record.action === DELETED_AUDIT_ACTION)).toHaveLength(1);
    expect(await testAudit.bookingCreatedCount()).toBe(createdBeforeLast + 1);
    expect(await testAudit.submissionsFor(first.address)).toBe(submissionsAfterDeletion + 1);
  },
);

// TC-10-34
// US-10/AK15: Když se po smazání rezervace znovu odešle původní formulář klienta, pak se bere jako nové odeslání se všemi kontrolami včetně ALTCHA (nevrátí smazanou rezervaci). (zdroj: M-11/AK3)
// Tady zbylé kontroly: vypnutá služba, prázdné jméno, dosažený limit adresy; kontrolní větev se vším platným se uloží.
test(
  'the original form sent again after the booking was deleted is refused for a switched-off service, an empty name and the reached limit of the address, and saved when all is valid',
  { tag: ['@US-10', '@US-10/AK15', '@M-11/AK3', '@TC-10-34'] },
  async ({ page, otherOwnerPage, request, extraHTTPHeaders, db, ownerPassword, testOwner, serverClock, testServices, testSettings, testBookings, testAudit, deleteData, botRows }) => {
    // Arrange: day D, own service, the owner in a second browser
    const { service, day } = await startDeleteDay({ signIn: otherOwnerPage, db, ownerPassword, testOwner, serverClock, testServices, testSettings }, { realClock: true });

    // Step 1: the client sends the form at 10:00 in the browser; the booking is stored
    const first = await sendFirstForm({ page, extraHTTPHeaders, testBookings, testAudit, botRows }, { service, isoDay: day.iso });
    const stored = await testBookings.findByCustomerName(first.name);
    expect(stored).toHaveLength(1);
    const oldId = stored[0].id;
    deleteData.trackBooking(oldId);

    // Step 2: the owner deletes it with the two clicks
    const detail = new Us10DeleteDetailPage(otherOwnerPage);
    await detail.open(oldId);
    expect((await detail.askToDelete()).state?.status).toBe('confirm');
    const deleted = await detail.deleteForGood();
    expect(deleted.redirect).toBe('/sprava');
    await expect(otherOwnerPage).toHaveURL('/sprava');
    expect(await testBookings.findByCustomerName(first.name)).toHaveLength(0);
    const createdAfterDeletion = await testAudit.bookingCreatedCount();

    // Step 3: the service is switched off; a copy with a new solution is refused
    requireYoungChallenge(first.sentAtMs);
    await testServices.deactivate(service.id);
    const serviceOff = await first.captured.withFields({ altcha: await newSolution(request, botRows) }).send(request);
    expect(serviceOff.status).toBe(200);
    for (const marker of refusedMarkers('SERVICE_NOT_FOUND')) expect(serviceOff.text).toContain(marker);
    expect(serviceOff.text).not.toContain('"status":"saved"');
    expect(await testBookings.findByCustomerName(first.name)).toHaveLength(0);
    expect(await testBookings.findByPhone(first.phone)).toHaveLength(0);
    expect(await testAudit.bookingCreatedCount()).toBe(createdAfterDeletion);

    // Step 4: the service is switched on again; a copy with an empty name and a new solution is refused
    await deleteData.activateService(service.id);
    requireYoungChallenge(first.sentAtMs);
    const emptyName = await first.captured.withFields({ name: '', altcha: await newSolution(request, botRows) }).send(request);
    expect(emptyName.status).toBe(200);
    for (const marker of refusedMarkers('INVALID_INPUT')) expect(emptyName.text).toContain(marker);
    expect(emptyName.text).not.toContain('"status":"saved"');
    expect(await testBookings.findByCustomerName(first.name)).toHaveLength(0);
    expect(await testBookings.findByPhone(first.phone)).toHaveLength(0);
    expect(await testAudit.bookingCreatedCount()).toBe(createdAfterDeletion);

    // Step 5: the counter of the address is filled up to 10 bookings in the last hour; a copy with a new solution is refused
    requireYoungChallenge(first.sentAtMs);
    expect(await deleteData.topUpSubmissions(first.address, 10)).toBeGreaterThan(0);
    const limitReached = await first.captured.withFields({ altcha: await newSolution(request, botRows) }).send(request);
    expect(limitReached.status).toBe(200);
    for (const marker of refusedMarkers('IP_LIMIT')) expect(limitReached.text).toContain(marker);
    expect(limitReached.text).not.toContain('"status":"saved"');
    expect(await testBookings.findByCustomerName(first.name)).toHaveLength(0);
    expect(await testBookings.findByPhone(first.phone)).toHaveLength(0);
    expect(await testAudit.bookingCreatedCount()).toBe(createdAfterDeletion);

    // Step 6: the added rows are removed; the copy with everything valid and a new solution is saved as a new booking
    await deleteData.removeAdded();
    requireYoungChallenge(first.sentAtMs);
    const saved = await first.captured.withFields({ altcha: await newSolution(request, botRows) }).send(request);
    expect(saved.status).toBe(200);
    for (const marker of savedMarkers({ service: service.name, name: first.name, phone: first.phone })) expect(saved.text).toContain(marker);
    const byName = await testBookings.findByCustomerName(first.name);
    expect(byName).toHaveLength(1);
    expect(await testBookings.findByPhone(first.phone)).toHaveLength(1);
    deleteData.trackBooking(byName[0].id);
    expect(byName[0].id).not.toBe(oldId);
    expect(byName[0].status).toBe('pending');
  },
);
