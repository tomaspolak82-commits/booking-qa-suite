// US-12 AK1 and AK4: the owner writes a booking that breaks no rule; it is saved at once as confirmed, with the audit record of the owner and
// without the check against robots; the service decides the length and the price; the address of 200 characters is kept whole.
// Test cases: docs/test-cases/US-12-rucni-zapis-nove-rezervace.md (TC-12-01, TC-12-02, TC-12-03, TC-12-08).
// The page is read only after the answer of the sending (the form keeps the message of the last sending until a new answer comes).
import { DETAIL_TEXT, PLACE, repeated, ROW, type CreatedAfter } from '../../data/us12';
import { SubmittedForm } from '../../pages/booking-submission';
import { Us12Detail } from '../../pages/us12-manual-form';
import { clientAddressOf } from '../../support/audit';
import { pragueInstant } from '../../support/dates';
import { ActionCopy } from '../../support/us12-copies';
import { expect, test } from '../../support/us12-fixtures';
import { createService, detailPath, newWritten, SERVICE_B, startOwnerDay } from '../../support/us12-start';

const MINUTE = 60_000;

// TC-12-01
// US-12/AK1: Když majitelka zapíše rezervaci (služba, místo, den, čas po 5 minutách, jméno, telefon, adresa u klienta, poznámka) bez porušení pravidel, pak se uloží rovnou jako potvrzená bez upozornění, s auditním záznamem, že ji zapsala majitelka, a bez ALTCHA. (zdroj: M-4/AK1)
test(
  'an owner booking at the client with every field is saved as confirmed with the audit record and without the check against robots',
  { tag: ['@US-12', '@US-12/AK1', '@M-4/AK1', '@TC-12-01', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12, extraHTTPHeaders }) => {
    // Arrange: day D, service A, the owner logged in; the counts before the write (the audit and the protection tables are shared)
    const { day, service, form } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const written = newWritten(us12);
    const address = 'QA Ulice 12, Praha';
    const note = 'QA poznamka k zapisu';
    const clientAddress = clientAddressOf(extraHTTPHeaders);
    const createdBefore = await us12.auditCount('booking.created');
    const altchaBefore = await us12.altchaUsedCount();
    const submissionsBefore = await us12.submissionsOfAddress(clientAddress);
    const sent = form.watchStarted();

    // Act: steps 1 to 3
    await form.open();
    await expect(form.robotCheck).toHaveCount(0);
    await expect(form.robotCheckText).toHaveCount(0);
    await form.fill({ serviceName: service.name, place: 'u klienta', isoDay: day.iso, time: '10:00', ...written, address, note });
    const reply = await form.submit();
    const bookingId = await form.waitForSavedBooking();

    // Assert: the answer is a move to the detail with no warning; the sending carried no field of the check against robots
    expect(reply.redirect).toBe(detailPath(bookingId));
    expect(reply.state).toBeUndefined();
    expect(sent).toHaveLength(1);
    expect(new SubmittedForm(sent[0].postDataBuffer()?.toString('utf8') ?? '').fieldValue('altcha')).toBeUndefined();

    // The shape of the answer, once: the same request sent again from outside the browser answers with the same booking (the form number is the same)
    const copyReply = await (await ActionCopy.of(sent[0], clientAddress)).send(page.context().request);
    expect(copyReply.redirect).toBe(detailPath(bookingId));

    // Assert: the booking in the database (Du)
    const row = await us12.onlyBookingNamed(written.name);
    expect(row.id).toBe(bookingId);
    expect(row).toMatchObject({
      status: 'confirmed',
      source: 'owner',
      version: 1,
      location: PLACE.clientHome,
      customerPhone: written.phone,
      customerAddress: address,
      note,
      serviceId: service.id,
      serviceName: service.name,
      durationMinutes: 60,
      priceCzk: 800,
    });
    expect(row.clientId).not.toBeNull();
    expect(row.startsAtMs).toBe(pragueInstant(day.iso, '10:00').getTime());
    expect(row.endsAtMs).toBe(pragueInstant(day.iso, '10:00').getTime() + 60 * MINUTE);
    const audit = await us12.auditOf(row.id);
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({ action: 'booking.created', actor: 'owner', entityId: row.id, before: null });
    const expectedAfter: CreatedAfter = {
      status: 'confirmed',
      source: 'owner',
      serviceId: service.id,
      startsAt: pragueInstant(day.iso, '10:00').toISOString(),
      location: PLACE.clientHome,
      clientId: row.clientId ?? '',
    };
    expect(audit[0].after).toEqual(expectedAfter);
    expect(await us12.auditCount('booking.created')).toBe(createdBefore + 1);
    expect(await us12.altchaUsedCount()).toBe(altchaBefore);
    expect(await us12.submissionsOfAddress(clientAddress)).toBe(submissionsBefore);

    // Assert: the detail the owner lands on
    const detail = new Us12Detail(page);
    await expect(detail.status).toHaveText(DETAIL_TEXT.confirmed);
    await expect(detail.detail).toContainText(DETAIL_TEXT.byOwner);
    await expect(detail.detail).toContainText(DETAIL_TEXT.atClient);
    await expect(detail.detail).toContainText(address);
    await expect(detail.detail).toContainText(note);
  },
);

// TC-12-02
// US-12/AK1: Když majitelka zapíše rezervaci (služba, místo, den, čas po 5 minutách, jméno, telefon, adresa u klienta, poznámka) bez porušení pravidel, pak se uloží rovnou jako potvrzená bez upozornění, s auditním záznamem, že ji zapsala majitelka, a bez ALTCHA. (zdroj: M-4/AK1)
test(
  'an owner booking at the studio at opening time without a note takes the length and the price of the chosen service',
  { tag: ['@US-12', '@US-12/AK1', '@M-4/AK1', '@TC-12-02', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 }) => {
    // Arrange: service B (90 minutes, 1 200 CZK) next to service A; 9:00 is the opening time of day D
    const { day, form } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const serviceB = await createService({ testServices }, 'QA Zapis sluzba B', SERVICE_B);
    const written = newWritten(us12);

    // Act: steps 1 to 3 (no address and no note)
    await form.open();
    await form.fill({ serviceName: serviceB.name, place: 'u nás', isoDay: day.iso, time: '09:00', ...written });
    const reply = await form.submit();
    const bookingId = await form.waitForSavedBooking();

    // Assert: saved at once, no warning
    expect(reply.redirect).toBe(detailPath(bookingId));
    expect(reply.state).toBeUndefined();
    const row = await us12.onlyBookingNamed(written.name);
    expect(row).toMatchObject({
      id: bookingId,
      status: 'confirmed',
      source: 'owner',
      location: PLACE.studio,
      customerPhone: written.phone,
      customerAddress: null,
      note: null,
      serviceName: serviceB.name,
      durationMinutes: 90,
      priceCzk: 1200,
    });
    expect(row.startsAtMs).toBe(pragueInstant(day.iso, '09:00').getTime());
    expect(row.endsAtMs).toBe(pragueInstant(day.iso, '10:30').getTime());
    const audit = await us12.auditOf(row.id);
    expect(audit.filter((entry) => entry.action === 'booking.created')).toHaveLength(1);

    // Assert: the detail shows neither the row "Adresa" nor "Poznámka"
    const detail = new Us12Detail(page);
    await expect(detail.status).toHaveText(DETAIL_TEXT.confirmed);
    await expect(detail.rowLabel(ROW.address)).toHaveCount(0);
    await expect(detail.rowLabel(ROW.note)).toHaveCount(0);
  },
);

// TC-12-03
// US-12/AK1: Když majitelka zapíše rezervaci (služba, místo, den, čas po 5 minutách, jméno, telefon, adresa u klienta, poznámka) bez porušení pravidel, pak se uloží rovnou jako potvrzená bez upozornění, s auditním záznamem, že ji zapsala majitelka, a bez ALTCHA. (zdroj: M-4/AK1)
test(
  'an owner booking that ends exactly at closing time is saved at once without a warning',
  { tag: ['@US-12', '@US-12/AK1', '@M-4/AK1', '@TC-12-03'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 }) => {
    // Arrange: day D is open 9:00 to 17:00, service A takes 60 minutes
    const { day, service, form } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const written = newWritten(us12);

    // Act: steps 1 to 3 (16:00 to 17:00)
    await form.open();
    await form.fill({ serviceName: service.name, place: 'u nás', isoDay: day.iso, time: '16:00', ...written });
    const reply = await form.submit();
    const bookingId = await form.waitForSavedBooking();

    // Assert: the answer carries no warning, the booking is confirmed from 16:00 to 17:00
    expect(reply.state).toBeUndefined();
    expect(reply.redirect).toBe(detailPath(bookingId));
    const row = await us12.onlyBookingNamed(written.name);
    expect(row).toMatchObject({ id: bookingId, status: 'confirmed', source: 'owner' });
    expect(row.startsAtMs).toBe(pragueInstant(day.iso, '16:00').getTime());
    expect(row.endsAtMs).toBe(pragueInstant(day.iso, '17:00').getTime());
    await expect(new Us12Detail(page).status).toHaveText(DETAIL_TEXT.confirmed);
  },
);

// TC-12-08
// US-12/AK4: Když majitelka zapíše rezervaci u místa „U klienta“ s prázdnou adresou, adresou jen z mezer, adresou o 4 znacích nebo o 201 znacích, pak se každá z těchto rezervací neuloží; adresa o 200 znacích se uloží. (zdroj: M-4/AK1, R-09/AK1)
test(
  'an address of exactly 200 characters at the client is saved whole',
  { tag: ['@US-12', '@US-12/AK4', '@R-09/AK1', '@TC-12-08'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 }) => {
    // Arrange: an address of 200 characters (one repeated letter, no spaces on the edges)
    const { day, service, form } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const written = newWritten(us12);
    const address = repeated(200, 'B');

    // Act: steps 1 to 3
    await form.open();
    await form.fill({ serviceName: service.name, place: 'u klienta', isoDay: day.iso, time: '10:00', ...written, address });
    const reply = await form.submit();
    const bookingId = await form.waitForSavedBooking();

    // Assert: saved, the address equals what was typed and has 200 characters in the database
    expect(reply.state).toBeUndefined();
    const row = await us12.onlyBookingNamed(written.name);
    expect(row.id).toBe(bookingId);
    expect(row.customerAddress).toBe(address);
    expect(row.addressLength).toBe(200);
    await expect(new Us12Detail(page).detail).toContainText(address);
  },
);
