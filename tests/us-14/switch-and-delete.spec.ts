// US-14 AK9 to AK12: switching a service off and on, and deleting it. A service somebody has booked (also one with only a
// cancelled booking) cannot be deleted; a service nobody booked can. Switching off, on and deleting show no message of success: the
// proof is the label of the service, the list, the database and the client's view.
// Test cases: docs/test-cases/US-14-sprava-sluzeb.md (TC-14-11 to TC-14-15).
import { serviceTexts } from '../../data/service-management';
import { requireEmptyDays } from '../../support/empty-days';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { uniquePhone } from '../../support/phones';
import { expect, test } from '../../support/service-fixtures';
import { uniqueName } from '../../support/services';

// TC-14-11
// US-14/AK9: Když majitelka službu vypne, pak se klientům přestane nabízet, ale existující rezervace na ni zůstanou. (zdroj: R-15)
test(
  'a service the owner switches off is not offered any more and its booking stays',
  { tag: ['@US-14', '@US-14/AK9', '@R-15', '@TC-14-11', '@core'] },
  async ({ db, testServices, testBookings, managedServices, ownerServices, clientServices }) => {
    // Arrange: an offered service S and a pending booking R of S on the first open day from the day after tomorrow
    const service = await testServices.create({ name: uniqueName('QA Sluzba vypnout'), description: 'Popis služby.', durationMinutes: 60, priceCzk: 800, active: true });
    const day = firstOpenDayFromDayAfterTomorrow().iso;
    await requireEmptyDays(db, [day]);
    const bookingId = await testBookings.insertOccupying({
      service,
      isoDay: day,
      from: '10:00',
      to: '11:00',
      status: 'pending',
      location: 'studio',
      address: null,
      customerName: uniqueName('QA Klient'),
      customerPhone: uniquePhone(),
    });
    const before = await managedServices.bookingRow(bookingId);
    expect(before).toEqual({ id: bookingId, status: 'pending', serviceId: service.id });
    // Arrange: a control service K, also offered, that the action must not touch
    const control = await testServices.create({ name: uniqueName('QA Sluzba kontrolni'), description: 'Popis kontrolní služby.', durationMinutes: 45, priceCzk: 600, active: true });
    const controlBefore = await managedServices.rowById(control.id);
    expect(controlBefore).toMatchObject({ name: control.name, active: true });

    // Step 1: the client sees S and K
    await clientServices.open();
    await expect(clientServices.serviceCard(service.name)).toHaveCount(1);
    await expect(clientServices.serviceOption(service.name)).toHaveCount(1);
    await expect(clientServices.serviceCard(control.name)).toHaveCount(1);

    // Act: the owner clicks "Vypnout" at S
    expect(await ownerServices.open()).toBe(200);
    const area = ownerServices.serviceById(service.id);
    await expect(area.offeredLabel).toBeVisible();
    const { answer } = await area.deactivate();

    // Assert: the answer is a success and S is marked as switched off in the management
    expect(await answer.state()).toEqual({ status: 'saved' });
    await expect(area.switchedOffLabel).toBeVisible();
    await expect(area.activateButton).toBeVisible();

    // Assert: the database has S switched off and R unchanged, still S's
    expect((await managedServices.rowById(service.id))?.active).toBe(false);
    expect(await managedServices.bookingRow(bookingId)).toEqual(before);

    // Assert: only S was switched off, the row of K is unchanged
    expect(await managedServices.rowById(control.id)).toEqual(controlBefore);

    // Step 3: the client does not see S on the home page, neither in the list nor in the choice of the service, but still sees K
    await clientServices.open();
    await expect(clientServices.serviceCard(service.name)).toHaveCount(0);
    await expect(clientServices.serviceOption(service.name)).toHaveCount(0);
    await expect(clientServices.serviceCard(control.name)).toHaveCount(1);
    await expect(clientServices.serviceOption(control.name)).toHaveCount(1);

    // Step 4: the detail of R still shows S
    expect(await ownerServices.openBookingDetail(bookingId)).toBe(200);
    await expect(ownerServices.bookingDetail).toContainText(service.name);
  },
);

// TC-14-12
// US-14/AK10: Když majitelka vypnutou službu znovu zapne, pak se klientům opět nabízí. (zdroj: M-7/AK4)
test(
  'a service the owner switches on again is offered to the client again',
  { tag: ['@US-14', '@US-14/AK10', '@M-7/AK4', '@TC-14-12'] },
  async ({ testServices, managedServices, ownerServices, clientServices }) => {
    // Arrange: a switched-off service S
    const service = await testServices.create({ name: uniqueName('QA Sluzba zapnout'), description: 'Popis služby.', durationMinutes: 60, priceCzk: 800, active: false });
    // Arrange: a control service K that is also switched off and must stay so
    const control = await testServices.create({ name: uniqueName('QA Sluzba kontrolni'), description: 'Popis kontrolní služby.', durationMinutes: 45, priceCzk: 600, active: false });
    const controlBefore = await managedServices.rowById(control.id);
    expect(controlBefore).toMatchObject({ name: control.name, active: false });

    // Step 1: the client sees neither S nor K
    await clientServices.open();
    await expect(clientServices.serviceCard(service.name)).toHaveCount(0);
    await expect(clientServices.serviceOption(service.name)).toHaveCount(0);
    await expect(clientServices.serviceCard(control.name)).toHaveCount(0);

    // Act: the owner clicks "Znovu zapnout" at S
    expect(await ownerServices.open()).toBe(200);
    const area = ownerServices.serviceById(service.id);
    await expect(area.switchedOffLabel).toBeVisible();
    const { answer } = await area.activate();

    // Assert: S is marked as offered, and the database has it switched on
    expect(await answer.state()).toEqual({ status: 'saved' });
    await expect(area.offeredLabel).toBeVisible();
    await expect(area.deactivateButton).toBeVisible();
    expect((await managedServices.rowById(service.id))?.active).toBe(true);

    // Assert: only S was switched on, K is still switched off and its row is unchanged
    expect(await managedServices.rowById(control.id)).toEqual(controlBefore);
    expect((await managedServices.rowById(control.id))?.active).toBe(false);

    // Step 3: the client sees S and can choose it, K stays hidden
    await clientServices.open();
    await expect(clientServices.serviceCard(service.name)).toHaveCount(1);
    await expect(clientServices.serviceOption(service.name)).toHaveCount(1);
    await expect(clientServices.serviceCard(control.name)).toHaveCount(0);
    await expect(clientServices.serviceOption(control.name)).toHaveCount(0);
    await clientServices.choose(service.name);
    await expect(clientServices.serviceSelect).toHaveValue(service.id);
  },
);

// TC-14-13
// US-14/AK11: Když se majitelka pokusí smazat službu, která má jakoukoli rezervaci (i zrušenou), pak se služba nesmaže. (zdroj: R-15, R-15/AK2)
test(
  'a service with a pending booking cannot be deleted',
  { tag: ['@US-14', '@US-14/AK11', '@R-15/AK2', '@TC-14-13', '@core'] },
  async ({ db, testServices, testBookings, managedServices, ownerServices }) => {
    // Arrange: an offered service S and a pending booking R of S
    const service = await testServices.create({ name: uniqueName('QA Sluzba smazat'), description: 'Popis služby.', durationMinutes: 60, priceCzk: 800, active: true });
    const day = firstOpenDayFromDayAfterTomorrow().iso;
    await requireEmptyDays(db, [day]);
    const bookingId = await testBookings.insertOccupying({
      service,
      isoDay: day,
      from: '10:00',
      to: '11:00',
      status: 'pending',
      location: 'studio',
      address: null,
      customerName: uniqueName('QA Klient'),
      customerPhone: uniquePhone(),
    });

    // Act: the owner clicks "Smazat" at S
    expect(await ownerServices.open()).toBe(200);
    const area = ownerServices.serviceById(service.id);
    const { answer } = await area.remove();

    // Assert: the message that somebody booked the service; S stays in the list
    expect(await answer.state()).toEqual({ status: 'error', code: 'SERVICE_IN_USE' });
    await expect(area.errorMessage).toHaveText(serviceTexts.serviceInUse);
    await expect(area.scope).toHaveCount(1);

    // Assert: the database has S and R as they were
    expect(await managedServices.rowById(service.id)).toMatchObject({ name: service.name, description: service.description, durationMinutes: 60, priceCzk: 800, active: true });
    expect(await managedServices.bookingRow(bookingId)).toEqual({ id: bookingId, status: 'pending', serviceId: service.id });
  },
);

// TC-14-14
// US-14/AK11: Když se majitelka pokusí smazat službu, která má jakoukoli rezervaci (i zrušenou), pak se služba nesmaže. (zdroj: R-15, R-15/AK2)
test(
  'a service with only a cancelled booking cannot be deleted either',
  { tag: ['@US-14', '@US-14/AK11', '@R-15/AK2', '@TC-14-14'] },
  async ({ db, testServices, testBookings, managedServices, ownerServices }) => {
    // Arrange: an offered service S whose only booking R is cancelled
    const service = await testServices.create({ name: uniqueName('QA Sluzba zrusena'), description: 'Popis služby.', durationMinutes: 60, priceCzk: 800, active: true });
    const day = firstOpenDayFromDayAfterTomorrow().iso;
    await requireEmptyDays(db, [day]);
    const bookingId = await testBookings.insertOccupying({
      service,
      isoDay: day,
      from: '10:00',
      to: '11:00',
      status: 'cancelled',
      location: 'studio',
      address: null,
      customerName: uniqueName('QA Klient'),
      customerPhone: uniquePhone(),
    });

    // Act: the owner clicks "Smazat" at S
    expect(await ownerServices.open()).toBe(200);
    const area = ownerServices.serviceById(service.id);
    const { answer } = await area.remove();

    // Assert: the same message as with a pending booking; S stays in the list
    expect(await answer.state()).toEqual({ status: 'error', code: 'SERVICE_IN_USE' });
    await expect(area.errorMessage).toHaveText(serviceTexts.serviceInUse);
    await expect(area.scope).toHaveCount(1);

    // Assert: the database has S and the cancelled R as they were
    expect(await managedServices.rowById(service.id)).toMatchObject({ name: service.name, description: service.description, durationMinutes: 60, priceCzk: 800, active: true });
    expect(await managedServices.bookingRow(bookingId)).toEqual({ id: bookingId, status: 'cancelled', serviceId: service.id });
  },
);

// TC-14-15
// US-14/AK12: Když majitelka smaže službu, která nemá žádnou rezervaci, pak služba zmizí z číselníku. (zdroj: R-15/AK2)
test(
  'a service nobody booked is deleted and disappears',
  { tag: ['@US-14', '@US-14/AK12', '@R-15/AK2', '@TC-14-15', '@core'] },
  async ({ testServices, managedServices, ownerServices, clientServices }) => {
    // Arrange: an offered service S with no booking, and a control service K, also offered and without a booking
    const service = await testServices.create({ name: uniqueName('QA Sluzba smazana'), description: 'Popis služby.', durationMinutes: 60, priceCzk: 800, active: true });
    const control = await testServices.create({ name: uniqueName('QA Sluzba kontrolni'), description: 'Popis kontrolní služby.', durationMinutes: 45, priceCzk: 600, active: true });
    const controlBefore = await managedServices.rowById(control.id);
    expect(controlBefore).toMatchObject({ name: control.name, active: true });

    // Step 1: the client sees S and K
    await clientServices.open();
    await expect(clientServices.serviceCard(service.name)).toHaveCount(1);
    await expect(clientServices.serviceCard(control.name)).toHaveCount(1);

    // Act: the owner clicks "Smazat" at S
    expect(await ownerServices.open()).toBe(200);
    const area = ownerServices.serviceById(service.id);
    const { answer } = await area.remove();

    // Assert: S is gone from the list, the answer is a success and the database has no row
    expect(await answer.state()).toEqual({ status: 'saved' });
    await expect(area.scope).toHaveCount(0);
    expect(await managedServices.rowById(service.id)).toBeUndefined();

    // Step 3: the owner opens the management again: S is still gone
    expect(await ownerServices.open()).toBe(200);
    await expect(ownerServices.serviceById(service.id).scope).toHaveCount(0);

    // Assert: only S was deleted, the row of K is unchanged and K is still in the owner's list
    expect(await managedServices.rowById(control.id)).toEqual(controlBefore);
    await expect(ownerServices.serviceById(control.id).scope).toHaveCount(1);

    // Step 4: the client does not see S but still sees K
    await clientServices.open();
    await expect(clientServices.serviceCard(service.name)).toHaveCount(0);
    await expect(clientServices.serviceOption(service.name)).toHaveCount(0);
    await expect(clientServices.serviceCard(control.name)).toHaveCount(1);
    await expect(clientServices.serviceOption(control.name)).toHaveCount(1);
  },
);
