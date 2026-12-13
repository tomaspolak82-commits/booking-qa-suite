// US-12 AK29 and AK30: a change of the service of a booking saves a new snapshot of the service (name, length, price) and the audit holds the
// name, the length and the price before and after; an edit that does not change the service keeps the snapshot the booking was made with,
// and a move in time counts with the length of that snapshot.
// Test cases: docs/test-cases/US-12-uprava-existujici-rezervace.md (TC-12-32, TC-12-33, TC-12-34, TC-12-35).
// The page is read only after the answer of the sending (the form keeps the message of the last sending until a new answer comes).
import { PLACE } from '../../data/us12';
import { AUDIT_UPDATED, lengthText, NOTE, priceTextPattern, STATE, TIME } from '../../data/us12-edit';
import { OwnerBookingDetail } from '../../pages/owner-booking-detail';
import { Us12EditForm } from '../../pages/us12-edit-form';
import { pragueInstant } from '../../support/dates';
import { uniqueName } from '../../support/services';
import { addBooking, MINUTE_MS, serviceRowOf, updatesOf } from '../../support/us12-edit-start';
import { expect, test } from '../../support/us12-edit-fixtures';
import { createService, SERVICE_A, SERVICE_B, startOwnerDay } from '../../support/us12-start';

// TC-12-32
// US-12/AK29: Když majitelka při úpravě změní službu, pak rezervace dostane nový snímek služby (název, délka, cena) a audit zapíše název, délku a cenu služby před a po. (zdroj: M-3/AK6)
test(
  'changing the service saves the snapshot of the new service and the audit holds its name, length and price before and after',
  { tag: ['@US-12', '@US-12/AK29', '@M-3/AK6', '@TC-12-32'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: service A (60 minutes, 800 CZK) and service B (90 minutes, 1 200 CZK), R with service A at the studio on day D from 10:00 to 11:00
    const { day, service } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const serviceB = await createService({ testServices }, 'QA Uprava sluzba B', SERVICE_B);
    const booking = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: TIME.ten, to: TIME.eleven });
    const form = new Us12EditForm(page);

    // Act: step 1, the field "Služba" offers A and B
    await form.open(booking.id);
    await expect(form.serviceOption(service.name)).toHaveCount(1);
    await expect(form.serviceOption(serviceB.name)).toHaveCount(1);

    // Act: step 2, service B and "Uložit změny"
    await form.selectService(serviceB.id);
    const reply = await form.save();

    // Assert: saved at once (the new length fits in the working hours, nothing is broken)
    expect(reply.status).toBe(200);
    expect(reply.state?.status).toBe(STATE.saved);

    // Assert: R has the snapshot of B, the end is 11:30, version 2
    const row = await us12.booking(booking.id);
    expect(row).toMatchObject({ serviceId: serviceB.id, serviceName: serviceB.name, durationMinutes: 90, priceCzk: 1200, version: 2 });
    expect(row.endsAtMs).toBe(pragueInstant(day.iso, '11:30').getTime());

    // Assert: one audit record with the name, the id, the length and the price of the service before and after (and nothing else)
    const audit = await us12.auditOf(booking.id);
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({ ...AUDIT_UPDATED, entityId: booking.id });
    expect(audit[0].before).toEqual({ serviceName: service.name, serviceId: service.id, serviceDurationMinutes: '60', servicePriceCzk: '800' });
    expect(audit[0].after).toEqual({ serviceName: serviceB.name, serviceId: serviceB.id, serviceDurationMinutes: '90', servicePriceCzk: '1200' });

    // Act: step 3, the detail is loaded again
    const detail = new OwnerBookingDetail(page);
    await detail.open(booking.id);

    // Assert: the detail shows service B, 90 min and 1 200 CZK
    await expect(detail.valueOf('Služba')).toHaveText(serviceB.name);
    await expect(detail.valueOf('Délka')).toHaveText(lengthText(90));
    await expect(detail.valueOf('Cena')).toHaveText(priceTextPattern(1200));
  },
);

// TC-12-33
// US-12/AK29: Když majitelka při úpravě změní službu, pak rezervace dostane nový snímek služby (název, délka, cena) a audit zapíše název, délku a cenu služby před a po. (zdroj: M-3/AK6)
// The expected values follow the answer of the client to question Q1 (the audit holds the name, the length and the price before and after, also
// when some of them did not change). The application writes only the changed ones (api.ts:380-397), so this test case is expected to fail on it.
test(
  'changing to a service of the same length and price (also of the same name) keeps the name, length and price before and after in the audit',
  { tag: ['@US-12', '@US-12/AK29', '@M-3/AK6', '@TC-12-33'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: A (60 minutes, 800 CZK), B2 with the same length and price and another name, B3 with the same length, price and name as A;
    // R with A on day D from 10:00 to 11:00 and R2 with A from 14:00 to 15:00
    const { day, service } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const serviceB2 = await createService({ testServices }, 'QA Uprava sluzba B2', SERVICE_A);
    const serviceB3 = await testServices.create({ name: service.name, ...SERVICE_A });
    const first = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: TIME.ten, to: TIME.eleven });
    const second = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: '14:00', to: '15:00' });
    const form = new Us12EditForm(page);
    const beforeFirst = await us12.booking(first.id);

    // Act: step 1, R to service B2
    await form.open(first.id);
    await form.selectService(serviceB2.id);
    const toB2 = await form.save();

    // Assert: saved; the snapshot of B2, the time is the same, version 2
    expect(toB2.state?.status).toBe(STATE.saved);
    const rowFirst = await us12.booking(first.id);
    expect(rowFirst).toMatchObject({ serviceId: serviceB2.id, serviceName: serviceB2.name, durationMinutes: 60, priceCzk: 800, version: 2 });
    expect(rowFirst.startsAtMs).toBe(beforeFirst.startsAtMs);
    expect(rowFirst.endsAtMs).toBe(beforeFirst.endsAtMs);

    // Assert: one audit record with the name, the id, the length and the price before and after, although the length and the price are the same
    const auditFirst = await updatesOf(us12, first.id);
    expect(auditFirst).toHaveLength(1);
    expect(auditFirst[0].before).toEqual({ serviceName: service.name, serviceId: service.id, serviceDurationMinutes: '60', servicePriceCzk: '800' });
    expect(auditFirst[0].after).toEqual({ serviceName: serviceB2.name, serviceId: serviceB2.id, serviceDurationMinutes: '60', servicePriceCzk: '800' });

    // Act: step 2, R2 to service B3 (chosen by its id, because it is named like A)
    await form.open(second.id);
    await form.selectService(serviceB3.id);
    const toB3 = await form.save();

    // Assert: saved; R2 belongs to B3 with the same name, length and price, version 2
    expect(toB3.state?.status).toBe(STATE.saved);
    const rowSecond = await us12.booking(second.id);
    expect(rowSecond).toMatchObject({ serviceId: serviceB3.id, serviceName: service.name, durationMinutes: 60, priceCzk: 800, version: 2 });

    // Assert: one audit record with all four values before and after, also for the service that differs only in its id
    const auditSecond = await updatesOf(us12, second.id);
    expect(auditSecond).toHaveLength(1);
    expect(auditSecond[0].before).toEqual({ serviceName: service.name, serviceId: service.id, serviceDurationMinutes: '60', servicePriceCzk: '800' });
    expect(auditSecond[0].after).toEqual({ serviceName: service.name, serviceId: serviceB3.id, serviceDurationMinutes: '60', servicePriceCzk: '800' });
  },
);

// TC-12-34
// US-12/AK30: Když majitelka uloží úpravu rezervace beze změny služby, pak se původní snímek služby nezmění. (zdroj: M-3/AK6)
test(
  'saving a note keeps the snapshot of the service the booking was made with after the service changed',
  { tag: ['@US-12', '@US-12/AK30', '@M-3/AK6', '@TC-12-34'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: R with service A (name NA, 60 minutes, 800 CZK) and a note; then the service is changed in the table (NB, 90 minutes, 1 200 CZK)
    const { day, service } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const booking = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: TIME.ten, to: TIME.eleven, note: NOTE.original });
    const newName = uniqueName('QA Uprava sluzba NB');
    await testServices.edit(service.id, { name: newName, durationMinutes: 90, priceCzk: 1200 });
    const before = await us12.booking(booking.id);
    const form = new Us12EditForm(page);
    const detail = new OwnerBookingDetail(page);

    // Act: step 1, the detail shows the old name, length and price and the field "Služba" is set to the old service
    await detail.open(booking.id);
    await expect(detail.valueOf('Služba')).toHaveText(service.name);
    await expect(detail.valueOf('Délka')).toHaveText(lengthText(60));
    await expect(detail.valueOf('Cena')).toHaveText(priceTextPattern(800));
    await expect(form.serviceField).toHaveValue(service.id);

    // Act: step 2, the note is changed
    await form.fillNote(NOTE.changed);
    const reply = await form.save();

    // Assert: saved
    expect(reply.status).toBe(200);
    expect(reply.state?.status).toBe(STATE.saved);

    // Assert: the snapshot is the old one, the end is 11:00, the new note, version 2; the table of services holds the new values
    const row = await us12.booking(booking.id);
    expect(row).toMatchObject({ serviceId: service.id, serviceName: service.name, durationMinutes: 60, priceCzk: 800, note: NOTE.changed, version: 2 });
    expect(row.endsAtMs).toBe(pragueInstant(day.iso, TIME.eleven).getTime());
    expect(row.startsAtMs).toBe(before.startsAtMs);
    expect(await serviceRowOf(db, service.id)).toEqual({ name: newName, durationMinutes: 90, priceCzk: 1200 });

    // Assert: one audit record that has no key of the service
    const audit = await us12.auditOf(booking.id);
    expect(audit).toHaveLength(1);
    expect(audit[0].before).toEqual({});
    expect(audit[0].after).toEqual({ changedPersonal: 'note' });
  },
);

// TC-12-35
// US-12/AK30: Když majitelka uloží úpravu rezervace beze změny služby, pak se původní snímek služby nezmění. (zdroj: M-3/AK6)
test(
  'moving a booking in time counts with the length of its snapshot and keeps the snapshot after the service got longer',
  { tag: ['@US-12', '@US-12/AK30', '@M-3/AK6', '@TC-12-35'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: as TC-12-34 (R has the snapshot of 60 minutes, service A is now 90 minutes and 1 200 CZK); X is confirmed at the studio from 12:00 to 13:00
    const { day, service } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const booking = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: TIME.ten, to: TIME.eleven });
    const neighbour = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: '12:00', to: '13:00', status: 'confirmed' });
    const newName = uniqueName('QA Uprava sluzba NB');
    await testServices.edit(service.id, { name: newName, durationMinutes: 90, priceCzk: 1200 });
    const before = await us12.booking(booking.id);
    const neighbourBefore = await us12.booking(neighbour.id);
    const form = new Us12EditForm(page);

    // Act: step 1, only the time, to 11:00 (60 minutes of the snapshot end at 12:00, next to X; 90 minutes would reach 12:30)
    await form.open(booking.id);
    await form.fillTime(TIME.eleven);
    const reply = await form.save();

    // Assert: saved at once, no warning and no error of an overlap
    expect(reply.status).toBe(200);
    expect(reply.state?.status).toBe(STATE.saved);
    expect(reply.state?.code).toBeUndefined();
    await expect(form.warning).toHaveCount(0);
    await expect(form.anyAlert).toHaveCount(0);

    // Assert: R is from 11:00 to 12:00 with the old snapshot, version 2; X is as it was
    const row = await us12.booking(booking.id);
    expect(row).toMatchObject({ serviceId: service.id, serviceName: service.name, durationMinutes: 60, priceCzk: 800, version: 2, location: PLACE.studio });
    expect(row.startsAtMs).toBe(pragueInstant(day.iso, TIME.eleven).getTime());
    expect(row.endsAtMs).toBe(row.startsAtMs + 60 * MINUTE_MS);
    expect(row.endsAtMs).toBe(pragueInstant(day.iso, '12:00').getTime());
    expect(before.startsAtMs).toBe(pragueInstant(day.iso, TIME.ten).getTime());
    expect(await us12.booking(neighbour.id)).toEqual(neighbourBefore);

    // Assert: one audit record that has only the change of the start
    const audit = await us12.auditOf(booking.id);
    expect(audit).toHaveLength(1);
    expect(audit[0].before).toEqual({ startsAt: pragueInstant(day.iso, TIME.ten).toISOString() });
    expect(audit[0].after).toEqual({ startsAt: pragueInstant(day.iso, TIME.eleven).toISOString() });
  },
);
