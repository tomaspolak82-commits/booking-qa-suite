// US-10 AK11: the owner deletes a booking for good after she confirms the question; the time is offered again and an audit record
// without personal data is written. Only the confirmed question deletes.
// Test cases: docs/test-cases/US-10-smazani-rezervace.md (TC-10-21, TC-10-22, TC-10-23).
// The owner works in the page of the test, the client reads the offer in a browser of its own (fixture clientPage); the server's clock is
// on today 12:00 (support/us10-delete-start.ts). Bookings are written straight into the table, the deletion is done by clicking.
import { DELETED_ACTION_TEXT, HOME_TAKEN_TIMES, CLIENT_HOME_LABEL, STUDIO_TAKEN_TIMES } from '../../data/us10-delete';
import { DELETED_BOOKING_TEXT } from '../../data/us18';
import { AuditLogPage } from '../../pages/audit-log-page';
import { OwnerOverviewPage } from '../../pages/owner-overview-page';
import { Us10ClientOffer } from '../../pages/us10-delete-client-offer';
import { Us10DeleteDetailPage } from '../../pages/us10-delete-detail-page';
import { pragueInstant } from '../../support/dates';
import { czechTermPattern } from '../../support/overview-days';
import { personalValuesIn, phoneForms } from '../../support/tk06-audit';
import { fingerprintOf } from '../../support/us10-delete-data';
import { expect, test } from '../../support/us10-delete-fixtures';
import { startDeleteDay, writeBooking } from '../../support/us10-delete-start';

// TC-10-21
// US-10/AK11: Když majitelka u rezervace zvolí smazání a potvrdí otázku, pak rezervace zmizí natrvalo, její čas se znovu nabízí a zapíše se auditní záznam `booking.deleted` s datem a časem bez osobních údajů (např. „Smazána rezervace 12. 11. 10:00“). (zdroj: M-11, M-11/AK1)
test(
  'deleting a pending booking after the question removes it for good, offers its time again and writes an audit record without personal data',
  { tag: ['@US-10', '@US-10/AK11', '@M-11/AK1', '@TC-10-21', '@core'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, serverClock, testServices, testSettings, testBookings, deleteData }) => {
    // Arrange: day D, own service, the owner signed in; the client's offer before the booking is written ("základ")
    const { service, day } = await startDeleteDay({ signIn: page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const client = new Us10ClientOffer(clientPage);
    const baseTimes = await client.timesFor('U nás', service.name, day.iso);
    expect(baseTimes, 'the offer of an empty day holds the three starts that the booking will take').toEqual(expect.arrayContaining([...STUDIO_TAKEN_TIMES]));

    // Step 2: the pending booking R at the studio 10:00 to 11:00 with a unique name, phone and note; the offer without its time ("před")
    const booking = await writeBooking({ testBookings, deleteData }, { service, isoDay: day.iso, from: '10:00', to: '11:00', status: 'pending', location: 'studio' });
    const timesBefore = await client.timesFor('U nás', service.name, day.iso);
    expect(timesBefore).toEqual(baseTimes.filter((time) => !STUDIO_TAKEN_TIMES.includes(time)));

    // Step 3: the detail, "Smazat rezervaci": the warning and the button "Smazat natrvalo" appear and nothing is deleted
    const detail = new Us10DeleteDetailPage(page);
    await detail.open(booking.id);
    const asked = await detail.askToDelete();
    expect(asked.status).toBe(200);
    expect(asked.state?.status).toBe('confirm');
    expect(fingerprintOf(asked, 'the first click')).not.toBe('');
    await expect(detail.deleteWarning).toBeVisible();
    await expect(detail.deleteForGoodButton).toBeVisible();

    // Step 4: the booking is still in the table, without any audit record
    expect((await deleteData.row(booking.id))?.status).toBe('pending');
    expect(await deleteData.auditOf(booking.id)).toHaveLength(0);

    // Step 5: "Smazat natrvalo": the answer sends the owner to the overview
    const deleted = await detail.deleteForGood();
    expect(deleted.status).toBe(200);
    expect(deleted.redirect).toBe('/sprava');
    expect(deleted.state).toBeUndefined();
    await expect(page).toHaveURL('/sprava');

    // Step 6: the row is gone and there is exactly one record of the deletion by the owner, without personal data
    expect(await deleteData.row(booking.id)).toBeUndefined();
    const records = await deleteData.auditOf(booking.id);
    expect(records).toHaveLength(1);
    const [record] = records;
    expect(record.action).toBe('booking.deleted');
    expect(record.actor).toBe('owner');
    expect(record.after).toBeNull();
    expect(record.before).toMatchObject({ status: 'pending', location: 'studio', serviceName: service.name });
    expect(Object.keys(record.before ?? {}).sort()).toEqual(['location', 'serviceName', 'startsAt', 'status']);
    expect(new Date(record.before?.startsAt ?? '').getTime()).toBe(pragueInstant(day.iso, '10:00').getTime());
    expect(personalValuesIn(record.text, [booking.name, ...phoneForms(booking.phone), booking.note])).toEqual([]);

    // Step 7: the overview of day D does not show R and the address of its detail is "Stránka nenalezena"
    const overview = new OwnerOverviewPage(page);
    expect(await overview.open(`/sprava?pohled=den&den=${day.iso}`)).toBe(200);
    await overview.expectDays([day.iso]);
    await expect(overview.bookingRow(booking.name)).toHaveCount(0);
    await expect(overview.anywhereOnPage(booking.name)).toHaveCount(0);
    await detail.openMissing(booking.id);
    await expect(detail.notFoundHeading).toBeVisible();

    // Step 8: the client's offer is the "základ" again
    expect(await client.timesFor('U nás', service.name, day.iso)).toEqual(baseTimes);

    // Step 9: the audit log of R: "Rezervace smazána", "smazaná rezervace" instead of the name and no link, with the day and time 10:00
    const auditLog = new AuditLogPage(page);
    expect(await auditLog.open(`?rezervace=${booking.id}`)).toBe(200);
    const row = auditLog.rowWith(DELETED_ACTION_TEXT);
    await expect(row).toHaveCount(1);
    await expect(auditLog.cell(row, 'Co')).toContainText(DELETED_BOOKING_TEXT);
    await expect(auditLog.nameLinkIn(row)).toHaveCount(0);
    await expect(auditLog.changeLine(row, 'začátek')).toHaveText(czechTermPattern(day.iso, '10:00'));
  },
);

// TC-10-22
// US-10/AK11: Když majitelka u rezervace zvolí smazání a potvrdí otázku, pak rezervace zmizí natrvalo, její čas se znovu nabízí a zapíše se auditní záznam `booking.deleted` s datem a časem bez osobních údajů (např. „Smazána rezervace 12. 11. 10:00“). (zdroj: M-11, M-11/AK1)
// Tady potvrzená rezervace u klienta doma a zrušená rezervace: smazání se řídí jen verzí, ne stavem.
test(
  'deleting a confirmed booking at the client home and a cancelled booking removes both and offers the time of the first again',
  { tag: ['@US-10', '@US-10/AK11', '@M-11/AK1', '@TC-10-22'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, serverClock, testServices, testSettings, testBookings, deleteData }) => {
    // Arrange: day D; the client's offers for both places before anything is written ("základ")
    const { service, day } = await startDeleteDay({ signIn: page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const client = new Us10ClientOffer(clientPage);
    const base = {
      studio: await client.timesFor('U nás', service.name, day.iso),
      home: await client.timesFor(CLIENT_HOME_LABEL, service.name, day.iso),
    };
    for (const [place, times] of Object.entries(base)) {
      expect(times, `the offer of an empty day (${place}) holds the five starts that P will take and 13:00`).toEqual(expect.arrayContaining([...HOME_TAKEN_TIMES, '13:00']));
    }

    // Step 2: P confirmed at the client home 10:00 to 11:00 and Z cancelled by the owner at the studio 13:00 to 14:00
    const p = await writeBooking({ testBookings, deleteData }, { service, isoDay: day.iso, from: '10:00', to: '11:00', status: 'confirmed', location: 'client_home' });
    const z = await writeBooking({ testBookings, deleteData }, { service, isoDay: day.iso, from: '13:00', to: '14:00', status: 'cancelled', location: 'studio' });
    const withoutP = (times: string[]): string[] => times.filter((time) => !HOME_TAKEN_TIMES.includes(time));
    const before = {
      studio: await client.timesFor('U nás', service.name, day.iso),
      home: await client.timesFor(CLIENT_HOME_LABEL, service.name, day.iso),
    };
    expect(before.studio).toEqual(withoutP(base.studio));
    expect(before.home).toEqual(withoutP(base.home));

    // Step 3: P deleted with the two clicks; the owner goes to the overview
    const detail = new Us10DeleteDetailPage(page);
    await detail.open(p.id);
    const askedP = await detail.askToDelete();
    expect(askedP.status).toBe(200);
    expect(askedP.state?.status).toBe('confirm');
    const deletedP = await detail.deleteForGood();
    expect(deletedP.status).toBe(200);
    expect(deletedP.redirect).toBe('/sprava');
    await expect(page).toHaveURL('/sprava');

    // Step 4: the time of P is offered again at both places, Z did not take any
    const afterP = {
      studio: await client.timesFor('U nás', service.name, day.iso),
      home: await client.timesFor(CLIENT_HOME_LABEL, service.name, day.iso),
    };
    expect(afterP.studio).toEqual(base.studio);
    expect(afterP.home).toEqual(base.home);

    // Step 5: Z deleted with the two clicks
    await detail.open(z.id);
    const askedZ = await detail.askToDelete();
    expect(askedZ.status).toBe(200);
    expect(askedZ.state?.status).toBe('confirm');
    const deletedZ = await detail.deleteForGood();
    expect(deletedZ.status).toBe(200);
    expect(deletedZ.redirect).toBe('/sprava');
    await expect(page).toHaveURL('/sprava');

    // Step 6: neither is in the table; each has one record with its own state, place and start and no personal value; the offers did not change
    expect(await deleteData.row(p.id)).toBeUndefined();
    expect(await deleteData.row(z.id)).toBeUndefined();
    const recordsP = await deleteData.auditOf(p.id);
    const recordsZ = await deleteData.auditOf(z.id);
    expect(recordsP).toHaveLength(1);
    expect(recordsZ).toHaveLength(1);
    expect(recordsP[0]).toMatchObject({ action: 'booking.deleted', actor: 'owner', after: null });
    expect(recordsP[0].before).toMatchObject({ status: 'confirmed', location: 'client_home', serviceName: service.name });
    expect(new Date(recordsP[0].before?.startsAt ?? '').getTime()).toBe(pragueInstant(day.iso, '10:00').getTime());
    expect(recordsZ[0]).toMatchObject({ action: 'booking.deleted', actor: 'owner', after: null });
    expect(recordsZ[0].before).toMatchObject({ status: 'cancelled', location: 'studio', serviceName: service.name });
    expect(new Date(recordsZ[0].before?.startsAt ?? '').getTime()).toBe(pragueInstant(day.iso, '13:00').getTime());
    // The address of P is a value of the test (a booking at the client's home always has one); an empty text would be "found" everywhere
    expect(p.address, 'P is at the client home, so it has an address').not.toBeNull();
    expect(personalValuesIn(recordsP[0].text, [p.name, ...phoneForms(p.phone), p.note, ...(p.address === null ? [] : [p.address])])).toEqual([]);
    expect(personalValuesIn(recordsZ[0].text, [z.name, ...phoneForms(z.phone), z.note])).toEqual([]);
    expect(await client.timesFor('U nás', service.name, day.iso)).toEqual(afterP.studio);
    expect(await client.timesFor(CLIENT_HOME_LABEL, service.name, day.iso)).toEqual(afterP.home);
  },
);

// TC-10-23
// US-10/AK11: Když majitelka u rezervace zvolí smazání a potvrdí otázku, pak rezervace zmizí natrvalo, její čas se znovu nabízí a zapíše se auditní záznam `booking.deleted` s datem a časem bez osobních údajů (např. „Smazána rezervace 12. 11. 10:00“). (zdroj: M-11, M-11/AK1)
// Tady protějšek: samotná volba „Smazat rezervaci“ nic nesmaže a potvrzení se po opuštění stránky nepamatuje.
test(
  'the first click on delete removes nothing and the question is asked again after the owner leaves the page',
  { tag: ['@US-10', '@US-10/AK11', '@M-11/AK1', '@TC-10-23'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, serverClock, testServices, testSettings, testBookings, deleteData }) => {
    // Arrange: day D, a pending booking R at the studio 10:00 to 11:00
    const { service, day } = await startDeleteDay({ signIn: page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const booking = await writeBooking({ testBookings, deleteData }, { service, isoDay: day.iso, from: '10:00', to: '11:00', status: 'pending', location: 'studio' });
    const client = new Us10ClientOffer(clientPage);

    // Step 1: the row and its audit records before anything is done
    const snapshotBefore = await deleteData.snapshot(booking.id);
    expect(snapshotBefore, 'the booking R is in the table').toBeDefined();
    expect(await deleteData.auditOf(booking.id)).toHaveLength(0);

    // Step 2: "Smazat rezervaci" shows the warning and the button "Smazat natrvalo"
    const detail = new Us10DeleteDetailPage(page);
    await detail.open(booking.id);
    const asked = await detail.askToDelete();
    expect(asked.status).toBe(200);
    expect(asked.state?.status).toBe('confirm');
    await expect(detail.deleteWarning).toBeVisible();
    await expect(detail.deleteForGoodButton).toBeVisible();

    // Step 3: nothing changed in the table and the client's offer does not hold 10:00
    expect(await deleteData.snapshot(booking.id)).toBe(snapshotBefore);
    expect(await deleteData.auditOf(booking.id)).toHaveLength(0);
    expect(await client.timesFor('U nás', service.name, day.iso)).not.toContain('10:00');

    // Step 4: the owner leaves the page (the overview of day D) and comes back to the detail
    const overview = new OwnerOverviewPage(page);
    expect(await overview.open(`/sprava?pohled=den&den=${day.iso}`)).toBe(200);
    await overview.expectDays([day.iso]);
    await detail.open(booking.id);

    // Step 5: the detail offers "Smazat rezervaci" again, without the warning and without "Smazat natrvalo"; the table is unchanged
    await expect(detail.deleteButton).toBeVisible();
    await expect(detail.deleteForGoodButton).toHaveCount(0);
    await expect(detail.deleteWarning).toHaveCount(0);
    expect(await deleteData.snapshot(booking.id)).toBe(snapshotBefore);
    expect(await deleteData.auditOf(booking.id)).toHaveLength(0);
  },
);
