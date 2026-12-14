// US-10 AK11, AK13: a request to delete that does not carry the valid fingerprint of the confirmation (missing, wrong, of another booking, of
// an older version of the booking) does not delete the booking; only the fingerprint the server gave for this booking in this version does.
// Test cases: docs/test-cases/US-10-smazani-rezervace.md (TC-10-24, TC-10-27).
// The requests are made by clicking in the browser; the test keeps them, cancels the sending of the second one and sends copies from outside
// the browser through the request context of the page (it carries the owner's login). Copies are checked by the answer and by the table.
import { clientAddressOf } from '../../support/audit';
import { Us10DeleteDetailPage } from '../../pages/us10-delete-detail-page';
import { withoutFieldOf } from '../../support/us10-delete-copies';
import { fingerprintOf } from '../../support/us10-delete-data';
import { expect, test } from '../../support/us10-delete-fixtures';
import { startDeleteDay, writeBooking } from '../../support/us10-delete-start';
import { ActionCopy } from '../../support/us12-copies';

// TC-10-24
// US-10/AK11: Když majitelka u rezervace zvolí smazání a potvrdí otázku, pak rezervace zmizí natrvalo, její čas se znovu nabízí a zapíše se auditní záznam `booking.deleted` s datem a časem bez osobních údajů (např. „Smazána rezervace 12. 11. 10:00“). (zdroj: M-11, M-11/AK1)
// Tady protějšek: požadavek bez platného otisku potvrzení rezervaci nesmaže.
test(
  'a request to delete without the valid fingerprint of the confirmation deletes nothing and the valid one deletes',
  { tag: ['@US-10', '@US-10/AK11', '@M-11/AK1', '@TC-10-24', '@core'] },
  async ({ page, extraHTTPHeaders, db, ownerPassword, testOwner, serverClock, testServices, testSettings, testBookings, deleteData }) => {
    // Arrange: day D, two pending bookings R (10:00) and S (13:00) at the studio
    const { service, day } = await startDeleteDay({ signIn: page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const r = await writeBooking({ testBookings, deleteData }, { service, isoDay: day.iso, from: '10:00', to: '11:00', status: 'pending', location: 'studio' });
    const s = await writeBooking({ testBookings, deleteData }, { service, isoDay: day.iso, from: '13:00', to: '14:00', status: 'pending', location: 'studio' });
    const address = clientAddressOf(extraHTTPHeaders);
    const detail = new Us10DeleteDetailPage(page);

    // Step 1: R, "Smazat rezervaci" (the first request is kept, it reaches the server) and "Smazat natrvalo" (the second request is kept, its sending is cancelled)
    await detail.open(r.id);
    const firstOfR = await detail.askToDeleteKeepingRequest();
    expect(firstOfR.reply.status).toBe(200);
    expect(firstOfR.reply.state?.status).toBe('confirm');
    const fingerprintOfR = fingerprintOf(firstOfR.reply, 'the first request of R');
    const firstCopyOfR = await ActionCopy.of(firstOfR.request, address);
    const secondOfR = await ActionCopy.of(await detail.clickDeleteForGoodWithoutSending(), address);
    expect(secondOfR.fieldValue('bookingId'), 'the second request is the one of R').toBe(r.id);
    expect(secondOfR.fieldValue('confirm'), 'the second request carries the fingerprint the server gave').toBe(fingerprintOfR);

    // Step 2: S, the same two clicks; its second request is kept, so its fingerprint is a real one of another booking
    await detail.open(s.id);
    const askedS = await detail.askToDelete();
    expect(askedS.state?.status).toBe('confirm');
    const fingerprintOfS = fingerprintOf(askedS, 'the first request of S');
    const secondOfS = await ActionCopy.of(await detail.clickDeleteForGoodWithoutSending(), address);
    expect(secondOfS.fieldValue('confirm')).toBe(fingerprintOfS);
    expect(fingerprintOfS, 'the fingerprint of S is not the one of R').not.toBe(fingerprintOfR);
    expect(await deleteData.countRows([r.id, s.id]), 'the cancelled clicks deleted nothing').toBe(2);

    // Steps 3 to 7: the first request again, the second without the field, with "x" and with the fingerprint of S; the table after each
    const api = page.context().request;
    const variants: [string, ActionCopy][] = [
      ['the first request again, without a confirmation', firstCopyOfR],
      ['the second request without the field of the fingerprint', withoutFieldOf(secondOfR, 'confirm')],
      ['the second request with the fingerprint "x"', secondOfR.withFields({ confirm: 'x' })],
      ['the second request with the fingerprint of S', secondOfR.withFields({ confirm: fingerprintOfS })],
    ];
    for (const [what, copy] of variants) {
      const reply = await copy.send(api);
      expect(reply.status, what).toBe(200);
      expect(reply.redirect, what).toBeUndefined();
      expect(reply.state?.status, what).toBe('confirm');
      expect(reply.state?.code, what).toBeUndefined();
      expect(reply.state?.fingerprint, `${what}: the fingerprint is the one for R`).toBe(fingerprintOfR);
      const stored = await deleteData.row(r.id);
      expect(stored, `${what}: R is in the table`).toBeDefined();
      expect(stored?.version, what).toBe(1);
      expect(await deleteData.auditOf(r.id), `${what}: no record of a deletion`).toHaveLength(0);
    }

    // Steps 8 and 9: the first request again gives a fresh fingerprint, the second request with it deletes R and sends the owner to /sprava
    const again = await firstCopyOfR.send(api);
    expect(again.status).toBe(200);
    expect(again.state?.status).toBe('confirm');
    const freshFingerprint = fingerprintOf(again, 'the first request of R sent again');
    const final = await secondOfR.withFields({ confirm: freshFingerprint }).send(api);
    expect(final.status).toBe(200);
    expect(final.redirect).toBe('/sprava');
    expect(final.state).toBeUndefined();
    expect(await deleteData.row(r.id)).toBeUndefined();
    const records = await deleteData.auditOf(r.id);
    expect(records.map((record) => record.action)).toEqual(['booking.deleted']);
    expect((await deleteData.row(s.id))?.status, 'S stayed').toBe('pending');
    expect(await deleteData.auditOf(s.id)).toHaveLength(0);
  },
);

// TC-10-27
// US-10/AK13: Když se rezervace mezi otázkou na smazání a potvrzením změní (např. majitelka ji ve druhé záložce upraví), pak zastaralé potvrzení rezervaci nesmaže bez nové kontroly. (zdroj: M-11, M-11/AK1)
// Tady zastaralé potvrzení s otiskem staré verze, i když se v požadavku dopíše aktuální číslo verze.
test(
  'a confirmation with the fingerprint of an old version deletes nothing, also when the current version number is written into the request',
  { tag: ['@US-10', '@US-10/AK13', '@M-11/AK1', '@TC-10-27'] },
  async ({ page, extraHTTPHeaders, db, ownerPassword, testOwner, serverClock, testServices, testSettings, testBookings, deleteData }) => {
    // Arrange: day D, a pending booking R (version 1) at the studio 10:00 to 11:00
    const { service, day } = await startDeleteDay({ signIn: page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const r = await writeBooking({ testBookings, deleteData }, { service, isoDay: day.iso, from: '10:00', to: '11:00', status: 'pending', location: 'studio' });
    const address = clientAddressOf(extraHTTPHeaders);
    const detail = new Us10DeleteDetailPage(page);

    // Step 1: the two clicks; the second request (version 1 and the fingerprint for version 1) is kept, its sending is cancelled
    await detail.open(r.id);
    const asked = await detail.askToDelete();
    expect(asked.state?.status).toBe('confirm');
    const oldFingerprint = fingerprintOf(asked, 'the first click');
    const second = await ActionCopy.of(await detail.clickDeleteForGoodWithoutSending(), address);
    expect(second.fieldValue('version'), 'the second request carries version 1').toBe('1');
    expect(second.fieldValue('confirm')).toBe(oldFingerprint);

    // Step 2: the version of R is raised to 2 (instead of a change in a second tab)
    await deleteData.raiseVersion(r.id, 2);
    expect((await deleteData.row(r.id))?.version).toBe(2);

    // Steps 3 to 5: the kept request unchanged is refused as stale; with version 2 written into it the server asks again with a new fingerprint
    const api = page.context().request;
    const unchanged = await second.send(api);
    expect(unchanged.status).toBe(200);
    expect(unchanged.state).toMatchObject({ status: 'error', code: 'STALE' });
    expect((await deleteData.row(r.id))?.version, 'R is in the table in version 2 after the unchanged request').toBe(2);
    expect(await deleteData.auditOf(r.id)).toHaveLength(0);
    const withNewVersion = await second.withFields({ version: '2' }).send(api);
    expect(withNewVersion.status).toBe(200);
    expect(withNewVersion.redirect).toBeUndefined();
    expect(withNewVersion.state?.status).toBe('confirm');
    expect(withNewVersion.state?.code).toBeUndefined();
    const newFingerprint = fingerprintOf(withNewVersion, 'the request with version 2');
    expect(newFingerprint, 'the fingerprint of version 2 is not the old one').not.toBe(oldFingerprint);
    expect((await deleteData.row(r.id))?.version, 'R is in the table in version 2 after the copy with version 2').toBe(2);
    expect(await deleteData.auditOf(r.id)).toHaveLength(0);

    // Step 6: the owner reloads the detail and clicks twice; the browser's fingerprint is the one of version 2 the copy was given, and R is deleted
    await detail.open(r.id);
    const askedAgain = await detail.askToDelete();
    expect(askedAgain.state?.status).toBe('confirm');
    expect(fingerprintOf(askedAgain, 'the first click after the reload'), 'the copy was given the fingerprint of version 2').toBe(newFingerprint);
    const deleted = await detail.deleteForGood();
    expect(deleted.status).toBe(200);
    expect(deleted.redirect).toBe('/sprava');
    await expect(page).toHaveURL('/sprava');

    // Step 7: R is gone and there is exactly one record of the deletion
    expect(await deleteData.row(r.id)).toBeUndefined();
    expect((await deleteData.auditOf(r.id)).map((record) => record.action)).toEqual(['booking.deleted']);
  },
);
