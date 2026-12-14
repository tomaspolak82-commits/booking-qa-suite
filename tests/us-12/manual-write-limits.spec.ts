// US-12 AK1, AK21 and AK23: the owner's write does not count to the limits of the web (per phone, per connection) and it is saved together
// with its audit record or not at all. Test cases: docs/test-cases/US-12-rucni-zapis-nove-rezervace.md (TC-12-16, TC-12-17, TC-12-19).
// The audit failure of TC-12-19 is proved only by the missing booking after the first sending (as in TC-05-32); the independent proof of the
// rule (a rolled-back insert into audit_log) is not made, because the trigger of the test database looks for a booking of that name.
import { ADMIN_TEXT, CODE, DETAIL_TEXT, PLACE } from '../../data/us12';
import { IP_LIMIT, refusedBy, START_TIMES } from '../../data/bot-check';
import { captureFormCopies } from '../../pages/bot-check-capture';
import { Us12Detail, Us12ManualForm } from '../../pages/us12-manual-form';
import { clientAddressOf } from '../../support/audit';
import { prepareBotDay } from '../../support/bot-check';
import { pragueInstant } from '../../support/dates';
import { signInOwner } from '../../support/overview-session';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { expect, test } from '../../support/us12-fixtures';
import { createService, detailPath, newWritten, SERVICE_A, startOwnerDay, withCountryCode } from '../../support/us12-start';

const MINUTE = 60_000;

// TC-12-16
// US-12/AK21: Když majitelka zapíše na telefon, který už má 2 budoucí rezervace přes web, další rezervaci, pak se uloží bez ohledu na limit rezervací na telefon. (zdroj: R-07)
test(
  'the owner writes a third booking for a phone that has used the web limit of two',
  { tag: ['@US-12', '@US-12/AK21', '@R-07', '@TC-12-16', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: the limit per phone is 2 (read back); phone P has two future bookings of the web on day D
    const { day, service, form } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 }, { rules: { maxBookingsPerPhone: 2 } });
    expect((await rules.rules()).maxBookingsPerPhone).toBe(2);
    const phoneP = uniquePhone();
    for (const [from, to, status] of [
      ['10:00', '11:00', 'pending'],
      ['13:00', '14:00', 'confirmed'],
    ] as const) {
      await testBookings.insertOccupying({
        service,
        isoDay: day.iso,
        from,
        to,
        status,
        location: 'studio',
        address: null,
        customerName: uniqueName('QA Web'),
        customerPhone: phoneP,
      });
    }
    expect(await us12.openWebBookingsOfPhone(phoneP)).toBe(2);
    const name = uniqueName('QA Zapis');
    us12.track(name, phoneP);

    // Act: steps 1 to 3, the phone is written with +420 and nine digits
    await form.open();
    await form.fill({ serviceName: service.name, place: 'u nás', isoDay: day.iso, time: '15:00', name, phone: withCountryCode(phoneP) });
    const reply = await form.submit();
    const bookingId = await form.waitForSavedBooking();

    // Assert: the third booking of the phone is saved and the number of bookings of the web is the same
    expect(reply.state).toBeUndefined();
    expect(reply.redirect).toBe(detailPath(bookingId));
    const row = await us12.onlyBookingNamed(name);
    expect(row).toMatchObject({ id: bookingId, status: 'confirmed', source: 'owner', customerPhone: phoneP, location: PLACE.studio });
    expect(row.startsAtMs).toBe(pragueInstant(day.iso, '15:00').getTime());
    expect(await us12.openWebBookingsOfPhone(phoneP)).toBe(2);
  },
);

// TC-12-17
// US-12/AK23: Když majitelka zapíše rezervaci a z téhož připojení už během poslední hodiny přišlo 10 rezervací, pak se rezervace přesto uloží. (zdroj: M-4/AK1)
test(
  'the owner writes a booking from a connection that has used the limit of ten bookings per hour',
  { tag: ['@US-12', '@US-12/AK23', '@M-4/AK1', '@TC-12-17'] },
  async ({ page, request, db, ownerPassword, testOwner, testServices, testSettings, testBookings, us12, botRows, extraHTTPHeaders }) => {
    // Arrange: the clock of the server stays real (the counter compares with it); the client form is captured on the first page,
    // the owner works in a second page of the same browser context, so both come from the same connection
    const { service: webService, day } = await prepareBotDay({ db, testServices, testSettings });
    const serviceA = await createService({ testServices }, 'QA Zapis sluzba A', SERVICE_A);
    const { copies, address } = await captureFormCopies({ page, request, extraHTTPHeaders, testBookings, botRows }, { serviceName: webService.name, isoDay: day.iso });
    expect(address).toBe(clientAddressOf(extraHTTPHeaders));
    expect(await us12.submissionsOfAddress(address), 'BLOKOVÁNO: the address of the test already has rows in the counter').toBe(0);

    // Step 1: ten rows of saved bookings of this address from the last 30 minutes
    await us12.insertSubmissions(address, 10, 30);
    expect(await us12.submissionsOfAddress(address)).toBe(10);

    // Step 2: a client from the same connection sends a booking over the web; the limit of the connection refuses it (this proves the rows count for it)
    const eleventh = await copies.prepare({ time: START_TIMES[1] });
    expect(await copies.attempt(eleventh)).toBe(refusedBy(IP_LIMIT));
    expect(await testBookings.findByCustomerName(eleventh.client.name)).toEqual([]);
    const totalAfterClient = await us12.submissionsTotal();
    const altchaAfterClient = await us12.altchaUsedCount();

    // Act: steps 3 and 4, the owner writes a booking at 10:00 of day D at the studio
    const ownerPage = await page.context().newPage();
    await signInOwner(ownerPage, ownerPassword, testOwner);
    const form = new Us12ManualForm(ownerPage);
    const written = newWritten(us12);
    await form.open();
    await form.fill({ serviceName: serviceA.name, place: 'u nás', isoDay: day.iso, time: '10:00', ...written });
    const reply = await form.submit();
    const bookingId = await form.waitForSavedBooking();

    // Assert: saved confirmed, no refusal by the limit; the counter has the same ten rows and the same number of rows in the whole table
    expect(reply.state).toBeUndefined();
    expect(reply.redirect).toBe(detailPath(bookingId));
    const row = await us12.onlyBookingNamed(written.name);
    expect(row).toMatchObject({ id: bookingId, status: 'confirmed', source: 'owner' });
    expect(await us12.submissionsOfAddress(address)).toBe(10);
    expect(await us12.submissionsTotal()).toBe(totalAfterClient);
    expect(await us12.altchaUsedCount()).toBe(altchaAfterClient);
  },
);

// TC-12-19
// US-12/AK1: Když majitelka zapíše rezervaci (služba, místo, den, čas po 5 minutách, jméno, telefon, adresa u klienta, poznámka) bez porušení pravidel, pak se uloží rovnou jako potvrzená bez upozornění, s auditním záznamem, že ji zapsala majitelka, a bez ALTCHA. (zdroj: M-4/AK1)
test(
  'a failed audit write saves neither the booking nor the card, and the same form is saved after the cause is removed',
  { tag: ['@US-12', '@US-12/AK1', '@M-4/AK1', '@TC-12-19'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12, auditFailure }) => {
    // Arrange: a rule that makes the audit write of this client's booking fail
    const { day, service, form } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const written = newWritten(us12);
    await auditFailure.arm('booking.created', written.name);
    const createdBefore = await us12.auditCount('booking.created');
    const clientCreatedBefore = await us12.auditCount('client.created');

    // Act: steps 2 and 3, the first sending while the audit write fails
    await form.open();
    await form.fill({ serviceName: service.name, place: 'u nás', isoDay: day.iso, time: '10:00', ...written });
    const failed = await form.submit();

    // Precondition: the rule fired. A booking that went through means the rule is not installed and the test says nothing about the AK (BLOKOVÁNO).
    expect(await us12.bookingsNamed(written.name), 'BLOKOVÁNO: the audit failure rule did not fire').toEqual([]);

    // Assert: the general error, the form keeps the values, nothing is left behind
    expect(failed.state).toMatchObject({ status: 'error', code: CODE.unexpected });
    await expect(form.alertWith(ADMIN_TEXT.unexpected)).toBeVisible();
    await expect(form.nameField).toHaveValue(written.name);
    await expect(form.phoneField).toHaveValue(written.phone);
    expect(await us12.cardsNamed(written.name)).toEqual([]);
    expect(await us12.cardsWithPhone(written.phone)).toEqual([]);
    expect(await us12.auditCount('booking.created')).toBe(createdBefore);
    expect(await us12.auditCount('client.created')).toBe(clientCreatedBefore);

    // Act: steps 4 and 5, the cause is removed and the same form is sent again
    await auditFailure.disarm();
    const saved = await form.submit();
    const bookingId = await form.waitForSavedBooking();

    // Assert: now saved with its own audit record, and the owner is on the detail
    expect(saved.state).toBeUndefined();
    expect(saved.redirect).toBe(detailPath(bookingId));
    const row = await us12.onlyBookingNamed(written.name);
    expect(row).toMatchObject({ id: bookingId, status: 'confirmed', source: 'owner' });
    expect((await us12.auditOf(row.id)).filter((entry) => entry.action === 'booking.created')).toHaveLength(1);
    expect(await us12.auditCount('booking.created')).toBe(createdBefore + 1);
    expect(await us12.auditCount('client.created')).toBe(clientCreatedBefore + 1);
    await expect(new Us12Detail(page).status).toHaveText(DETAIL_TEXT.confirmed);
    expect(row.endsAtMs - row.startsAtMs).toBe(60 * MINUTE);
  },
);
