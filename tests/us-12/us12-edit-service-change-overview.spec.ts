// US-12 AK34: after the owner changes a service (name, length, price), the bookings that exist keep the name, the length and the price they were made
// with, in the overview of the owner, in the detail and when she confirms them; only a booking made afterwards gets the new values.
// Test case: docs/test-cases/US-12-uprava-existujici-rezervace.md (TC-12-40). The service is changed on the page of the management of services (US-14),
// here it is only the means. The confirmation of the client of the booking is shown by TC-05-38.
// The page is read only after the answer of the sending (the form keeps the message of the last sending until a new answer comes).
import { EDIT_TEXT, lengthText, priceTextPattern } from '../../data/us12-edit';
import { OwnerBookingDetail } from '../../pages/owner-booking-detail';
import { OwnerOverviewPage } from '../../pages/owner-overview-page';
import { OwnerServicesPage } from '../../pages/owner-services-page';
import { Tk06BookingActions } from '../../pages/tk06-booking-actions';
import { Us12Detail } from '../../pages/us12-manual-form';
import { pragueInstant } from '../../support/dates';
import { uniqueName } from '../../support/services';
import { addBooking, serviceRowOf } from '../../support/us12-edit-start';
import { expect, test } from '../../support/us12-edit-fixtures';
import { newWritten, startOwnerDay } from '../../support/us12-start';

// TC-12-40
// US-12/AK34: Když majitelka po vzniku rezervace upraví službu (název, délku nebo cenu), pak se existující rezervace v přehledu majitelky ani na potvrzení nezmění a drží původní název, délku a cenu. (zdroj: R-13, R-13/AK1)
test(
  'after the owner changes the service the existing bookings keep the old name, length and price and a new booking gets the new ones',
  { tag: ['@US-12', '@US-12/AK34', '@R-13/AK1', '@TC-12-40', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: service A (name NA, 60 minutes, 800 CZK); W pending at the studio on day D from 13:00 to 14:00 (a web booking written into the table)
    const { day, service, form: manual } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const pending = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: '13:00', to: '14:00' });
    const newName = uniqueName('QA Uprava sluzba NB');
    const written = newWritten(us12);
    const later = newWritten(us12);

    // Act: step 1, the owner writes M through the form "Zapsat rezervaci" (at the studio at 10:00)
    await manual.open();
    await manual.fill({ serviceName: service.name, place: 'u nás', isoDay: day.iso, time: '10:00', ...written });
    const created = await manual.submit();
    const writtenId = await manual.waitForSavedBooking();
    expect(created.state).toBeUndefined();
    expect(await us12.booking(writtenId)).toMatchObject({ serviceName: service.name, durationMinutes: 60, priceCzk: 800 });

    // Act: step 2, the service A is changed to NB, 90 minutes, 1 200 CZK on the page of the services
    const services = new OwnerServicesPage(page);
    expect(await services.open()).toBe(200);
    const area = services.serviceById(service.id);
    await area.fill({ name: newName, durationMinutes: '90', priceCzk: '1200' });
    const { answer } = await area.submit();

    // Assert: saved; the table of services holds the new values
    expect(await answer.state()).toEqual({ status: 'saved' });
    expect(await serviceRowOf(db, service.id)).toEqual({ name: newName, durationMinutes: 90, priceCzk: 1200 });

    // Act: step 3, the overview of day D
    const overview = new OwnerOverviewPage(page);
    expect(await overview.open(`/sprava?pohled=den&den=${day.iso}`)).toBe(200);

    // Assert: the row of W shows 13:00–14:00 and NA, the row of M 10:00–11:00 and NA; neither has the new name
    await expect(overview.bookingRow(pending.name)).toContainText('13:00–14:00');
    await expect(overview.bookingRow(pending.name)).toContainText(service.name);
    await expect(overview.bookingRow(pending.name)).not.toContainText(newName);
    await expect(overview.bookingRow(written.name)).toContainText('10:00–11:00');
    await expect(overview.bookingRow(written.name)).toContainText(service.name);
    await expect(overview.bookingRow(written.name)).not.toContainText(newName);

    // Act: step 4, the detail of W and the detail of M
    const detail = new OwnerBookingDetail(page);
    await detail.open(pending.id);

    // Assert: both details show NA, 60 min and 800 Kč
    await expect(detail.valueOf('Služba')).toHaveText(service.name);
    await expect(detail.valueOf('Délka')).toHaveText(lengthText(60));
    await expect(detail.valueOf('Cena')).toHaveText(priceTextPattern(800));
    await detail.open(writtenId);
    await expect(detail.valueOf('Služba')).toHaveText(service.name);
    await expect(detail.valueOf('Délka')).toHaveText(lengthText(60));
    await expect(detail.valueOf('Cena')).toHaveText(priceTextPattern(800));

    // Act: step 5, W is confirmed on its detail
    const actions = new Tk06BookingActions(page);
    await actions.open(pending.id);
    const confirmed = await actions.confirm(pending.name);

    // Assert: saved; W is confirmed
    expect((await confirmed.state())?.status).toBe('saved');
    await expect(new Us12Detail(page).status).toHaveText(EDIT_TEXT.statusConfirmed);

    // Act: step 6, the detail of W again
    await detail.open(pending.id);

    // Assert: it still shows NA, 60 min and 800 Kč
    await expect(detail.valueOf('Služba')).toHaveText(service.name);
    await expect(detail.valueOf('Délka')).toHaveText(lengthText(60));
    await expect(detail.valueOf('Cena')).toHaveText(priceTextPattern(800));

    // Act: step 7, the owner writes N with the service NB at the studio at 15:00 on day D
    await manual.open();
    await manual.fill({ serviceName: newName, place: 'u nás', isoDay: day.iso, time: '15:00', ...later });
    const second = await manual.submit();
    const newId = await manual.waitForSavedBooking();
    expect(second.state).toBeUndefined();

    // Act: step 8, the overview of day D and the detail of N
    expect(await overview.open(`/sprava?pohled=den&den=${day.iso}`)).toBe(200);

    // Assert: the row of N shows 15:00–16:30 and NB; the row of W and M still show the old name
    await expect(overview.bookingRow(later.name)).toContainText('15:00–16:30');
    await expect(overview.bookingRow(later.name)).toContainText(newName);
    await expect(overview.bookingRow(pending.name)).not.toContainText(newName);
    await expect(overview.bookingRow(written.name)).not.toContainText(newName);
    await detail.open(newId);
    await expect(detail.valueOf('Služba')).toHaveText(newName);
    await expect(detail.valueOf('Délka')).toHaveText(lengthText(90));
    await expect(detail.valueOf('Cena')).toHaveText(priceTextPattern(1200));

    // Assert: in the table W and M have the old snapshot and the old ends, N has the new one and ends at 16:30
    const minute = 60_000;
    const rowPending = await us12.booking(pending.id);
    const rowWritten = await us12.booking(writtenId);
    const rowNew = await us12.booking(newId);
    expect(rowPending).toMatchObject({ serviceName: service.name, durationMinutes: 60, priceCzk: 800 });
    expect(rowPending.endsAtMs).toBe(pragueInstant(day.iso, '14:00').getTime());
    expect(rowWritten).toMatchObject({ serviceName: service.name, durationMinutes: 60, priceCzk: 800 });
    expect(rowWritten.endsAtMs).toBe(pragueInstant(day.iso, '11:00').getTime());
    expect(rowNew).toMatchObject({ serviceName: newName, durationMinutes: 90, priceCzk: 1200 });
    expect(rowNew.startsAtMs).toBe(pragueInstant(day.iso, '15:00').getTime());
    expect(rowNew.endsAtMs).toBe(rowNew.startsAtMs + 90 * minute);
    expect(rowNew.endsAtMs).toBe(pragueInstant(day.iso, '16:30').getTime());
  },
);
