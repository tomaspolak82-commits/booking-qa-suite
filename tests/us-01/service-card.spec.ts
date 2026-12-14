// US-01 AK1, AK3, AK4: the home page lists the active service with its facts; a switched-off service is not offered, and a form
// opened before the switch-off cannot be sent.
// Test cases: docs/test-cases/US-01-vyber-sluzby-a-mista.md (TC-01-01, TC-01-04, TC-01-05).
import { TEST_SERVICE } from '../../data/booking-data';
import { us01ErrorAlertText } from '../../data/service-place-data';
import { STUDIO } from '../../pages/booking-gaps';
import { HomePage } from '../../pages/home-page';
import { PlaceClient } from '../../pages/place-client';
import { ServiceAndPlace } from '../../pages/service-and-place';
import { serviceFacts } from '../../pages/us01-checks';
import { newClient } from '../../support/clients';
import { expect, test } from '../../support/fixtures';
import { gapDays, prepareGapDays, setOwnerPhone, writeNeighbour } from '../../support/gaps';
import { bookingServiceIdOf, serviceIsActive } from '../../support/service-place-db';
import { uniqueName } from '../../support/services';

// TC-01-01
// US-01/AK1: Když klient otevře úvodní stránku a existuje aktivní služba, pak stránka u ní ukáže název, popis, délku a cenu. (zdroj: F-1, F-1/AK1)
test(
  'the home page shows an active service with its name, description, duration and price',
  { tag: ['@US-01', '@US-01/AK1', '@F-1/AK1', '@TC-01-01'] },
  async ({ page, testServices }) => {
    // Arrange: own service of 45 minutes and 650 CZK with a description of its own
    const service = await testServices.create({
      name: uniqueName('QA masáž šíje'),
      description: uniqueName('Popis služby'),
      durationMinutes: 45,
      priceCzk: 650,
      active: true,
    });

    // Act
    const home = new HomePage(page);
    await home.open();

    // Assert: exactly one card with the name, and on it the description, the duration and the price
    const card = home.serviceCard(service.name);
    await expect(card).toHaveCount(1);
    await expect(card).toContainText(service.description);
    // The line with the duration and the price is a paragraph of its own; its whole text is exactly "45 min · 650 Kč"
    // (so "145 min" or another price does not pass)
    await expect(serviceFacts(home, service.name)).toHaveText('45 min · 650 Kč');
  },
);

// TC-01-04
// US-01/AK3: Když majitelka službu vypne, pak se klientům na úvodní stránce nenabízí. (zdroj: R-15/AK1)
test(
  'a switched-off service is offered neither in the list nor in the choice, the other one still is',
  { tag: ['@US-01', '@US-01/AK3', '@R-15/AK1', '@TC-01-04'] },
  async ({ page, testServices }) => {
    // Arrange: two active services of its own
    const serviceA = await testServices.create({ name: uniqueName('QA služba A'), ...TEST_SERVICE });
    const serviceB = await testServices.create({ name: uniqueName('QA služba B'), ...TEST_SERVICE });
    const home = new HomePage(page);
    const choice = new ServiceAndPlace(page);

    // Step 1: both are in the list and in the choice
    await home.open();
    await expect(home.serviceCard(serviceA.name)).toHaveCount(1);
    await expect(home.serviceCard(serviceB.name)).toHaveCount(1);
    await expect(choice.serviceOption(serviceA.name)).toHaveCount(1);
    await expect(choice.serviceOption(serviceB.name)).toHaveCount(1);

    // Step 2: the owner switches B off (a precondition written into the table; the switch itself is US-14)
    await testServices.deactivate(serviceB.id);

    // Step 3: a new load; A is there (so the page is loaded), B is nowhere
    await home.open();
    await expect(home.serviceCard(serviceA.name)).toHaveCount(1);
    await expect(choice.serviceOption(serviceA.name)).toHaveCount(1);
    await expect(home.serviceCard(serviceB.name)).toHaveCount(0);
    await expect(choice.serviceOption(serviceB.name)).toHaveCount(0);
  },
);

// TC-01-05
// US-01/AK4: Když klient odešle formulář ze stránky načtené před vypnutím služby, pak odeslání neprojde, rezervace se neuloží
// a už existující rezervace na tuto službu zůstanou beze změny. (zdroj: R-15/AK1)
test(
  'a form opened before the service was switched off is refused and the existing booking stays as it was',
  { tag: ['@US-01', '@US-01/AK4', '@R-15/AK1', '@TC-01-05', '@core'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    // Arrange: own service S, an empty day D, a pending booking R of somebody else at 09:00-10:00 at the studio
    const day = gapDays().dayD;
    await prepareGapDays(db, testSettings, [day]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const reserved = await writeNeighbour(testBookings, service, { isoDay: day.iso, from: '09:00', to: '10:00', location: 'studio', status: 'pending' });
    const client = newClient(testBookings);

    // Act, steps 1 and 2: the client fills in the form for 11:00
    const place = new PlaceClient(page);
    await place.open();
    await place.showOffer(STUDIO, service.name, day.iso);
    await place.fill('11:00', client);

    // The state of R right before the switch-off, to compare with after the send
    const reservedBefore = await testBookings.stateOf(reserved.id);
    const reservedServiceBefore = await bookingServiceIdOf(db, reserved.id);

    // Step 3: the owner switches S off; the page of the client stays as it is (no new load)
    await testServices.deactivate(service.id);

    // Step 4: the client sends the form
    await place.booking.submitAndWaitForReply();

    // Assert: the message of the refusal, no confirmation, no booking of this client
    await expect(place.booking.errorAlert).toHaveText(us01ErrorAlertText('SERVICE_NOT_FOUND', ownerPhone));
    await expect(place.booking.confirmation).toHaveCount(0);
    expect(await testBookings.findByCustomerName(client.name)).toHaveLength(0);

    // Assert: R is as it was, and S is still switched off
    expect(await testBookings.stateOf(reserved.id)).toEqual(reservedBefore);
    expect(await bookingServiceIdOf(db, reserved.id)).toBe(reservedServiceBefore);
    expect(await serviceIsActive(db, service.id)).toBe(false);
  },
);
