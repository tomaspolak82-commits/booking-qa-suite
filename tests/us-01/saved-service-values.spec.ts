// US-01 AK2: a saved booking keeps the length and the price of the service from the register of services, not the values that came
// with the form or that the client saw on the page.
// Test cases: docs/test-cases/US-01-vyber-sluzby-a-mista.md (TC-01-02, TC-01-03).
import { TEST_SERVICE } from '../../data/booking-data';
import { DETAIL_TERM } from '../../data/service-place-data';
import { STUDIO } from '../../pages/booking-gaps';
import { HomePage } from '../../pages/home-page';
import { OwnerBookingDetail } from '../../pages/owner-booking-detail';
import { PlaceClient } from '../../pages/place-client';
import { newClient } from '../../support/clients';
import { expect, test } from '../../support/fixtures';
import { gapDays, prepareGapDays } from '../../support/gaps';
import { signInOwner } from '../../support/overview-session';
import { uniqueName } from '../../support/services';

// TC-01-02
// US-01/AK2: Když klient odešle rezervaci služby, jejíž cena nebo délka se liší od hodnot, které přišly s formulářem,
// pak se uloží a zobrazí délka a cena služby z evidence služeb, ne hodnoty z formuláře. (zdroj: F-1/AK1)
test(
  'a booking sent with another length and price in the form is saved with the length and price of the service',
  { tag: ['@US-01', '@US-01/AK2', '@F-1/AK1', '@TC-01-02'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testBookings, testSettings }) => {
    // Arrange: own service of 60 minutes and 900 CZK, an empty day D
    const day = gapDays().dayD;
    await prepareGapDays(db, testSettings, [day]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE, durationMinutes: 60, priceCzk: 900 });
    const client = newClient(testBookings);

    // Act, steps 1 to 4: 09:00 chosen; hidden fields with 15 minutes and 1 CZK added (under both names the page could be read under)
    const place = new PlaceClient(page);
    await place.open();
    await place.showOffer(STUDIO, service.name, day.iso);
    await place.fill('09:00', client);
    await place.fields.add('durationMinutes', '15');
    await place.fields.add('priceCzk', '1');
    await place.fields.add('serviceDurationMinutes', '15');
    await place.fields.add('servicePriceCzk', '1');
    const sent = await place.booking.submit();

    // Assert: the foreign values really travelled with the form, and the booking was saved
    expect(sent.fieldValue('durationMinutes')).toBe('15');
    expect(sent.fieldValue('priceCzk')).toBe('1');
    expect(sent.fieldValue('serviceDurationMinutes')).toBe('15');
    expect(sent.fieldValue('servicePriceCzk')).toBe('1');
    await expect(place.booking.confirmationHeading).toBeVisible();

    // Assert: the database has the length and the price of the service, and the end 10:00
    const stored = await testBookings.findByCustomerName(client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ startsOnDay: day.iso, startsAtTime: '09:00', endsAtTime: '10:00' });
    expect(await testBookings.serviceSnapshotOf(stored[0].id)).toMatchObject({ durationMinutes: 60, priceCzk: 900 });

    // Step 5, assert: the owner's detail shows 60 minutes and 900 CZK
    await signInOwner(page, ownerPassword, testOwner);
    const detail = new OwnerBookingDetail(page);
    await detail.open(stored[0].id);
    await expect(detail.valueOf(DETAIL_TERM.duration)).toHaveText('60 min');
    await expect(detail.valueOf(DETAIL_TERM.price)).toHaveText('900 Kč');
  },
);

// TC-01-03
// US-01/AK2: Když klient odešle rezervaci služby, jejíž cena nebo délka se liší od hodnot, které přišly s formulářem,
// pak se uloží a zobrazí délka a cena služby z evidence služeb, ne hodnoty z formuláře. (zdroj: F-1/AK1)
test(
  'a service changed between opening the page and sending is saved with its new length and price',
  { tag: ['@US-01', '@US-01/AK2', '@F-1/AK1', '@TC-01-03'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testBookings, testSettings }) => {
    // Arrange: own service of 60 minutes and 800 CZK, an empty day D
    const day = gapDays().dayD;
    await prepareGapDays(db, testSettings, [day]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE, durationMinutes: 60, priceCzk: 800 });
    const client = newClient(testBookings);
    const home = new HomePage(page);
    const place = new PlaceClient(page);

    // Step 1: the client sees 60 minutes and 800 CZK on the service
    await home.open();
    await expect(home.serviceCard(service.name)).toContainText('60 min');
    await expect(home.serviceCard(service.name)).toContainText('800 Kč');

    // Steps 2 and 3: place, service and day, 09:00, name and phone
    await place.showOffer(STUDIO, service.name, day.iso);
    await place.fill('09:00', client);

    // Step 4: the owner changes the service to 90 minutes and 1000 CZK (same name); the page of the client is not loaded again
    await testServices.edit(service.id, { name: service.name, durationMinutes: 90, priceCzk: 1000 });

    // Step 5: the client sends the form
    await place.booking.submit();
    await expect(place.booking.confirmationHeading).toBeVisible();

    // Assert: the database has the values of the service at the time of the send, and the end 10:30
    const stored = await testBookings.findByCustomerName(client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ startsOnDay: day.iso, startsAtTime: '09:00', endsAtTime: '10:30' });
    expect(await testBookings.serviceSnapshotOf(stored[0].id)).toMatchObject({ durationMinutes: 90, priceCzk: 1000 });

    // Step 6, assert: the owner's detail shows 90 minutes and 1000 CZK (the application writes the price without a space)
    await signInOwner(page, ownerPassword, testOwner);
    const detail = new OwnerBookingDetail(page);
    await detail.open(stored[0].id);
    await expect(detail.valueOf(DETAIL_TERM.duration)).toHaveText('90 min');
    await expect(detail.valueOf(DETAIL_TERM.price)).toHaveText('1000 Kč');
  },
);
