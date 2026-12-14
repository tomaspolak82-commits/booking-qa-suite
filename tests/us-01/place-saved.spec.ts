// US-01 AK9, AK10: the saved booking has the place the client chose: "u klienta" for "U vás doma", "u nás" for "U nás"; the owner's
// overview of the day shows it.
// Test cases: docs/test-cases/US-01-vyber-sluzby-a-mista.md (TC-01-09, TC-01-10).
import { CLIENT_HOME_PLACE, TEST_SERVICE, VALID_ADDRESS } from '../../data/booking-data';
import { overviewTexts } from '../../data/overview';
import { STUDIO_PLACE_LABEL } from '../../data/service-place-data';
import { OwnerOverviewPage } from '../../pages/owner-overview-page';
import { PlaceClient } from '../../pages/place-client';
import { bookingRowWithPlace } from '../../pages/us01-checks';
import { newClient } from '../../support/clients';
import { expect, test } from '../../support/fixtures';
import { gapDays, prepareGapDays } from '../../support/gaps';
import { signInOwner } from '../../support/overview-session';
import { uniqueName } from '../../support/services';

// TC-01-09
// US-01/AK9: Když klient odešle rezervaci s místem „U vás doma“, pak uložená rezervace má místo „u klienta“. (zdroj: F-2/AK2)
test(
  'a booking sent for the client home is saved with the place "u klienta" and the overview says so',
  { tag: ['@US-01', '@US-01/AK9', '@F-2/AK2', '@TC-01-09', '@core'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testBookings, testSettings }) => {
    // Arrange: own service, an empty day D
    const day = gapDays().dayD;
    await prepareGapDays(db, testSettings, [day]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const client = newClient(testBookings);

    // Act, steps 1 to 3: the client books 09:00 at the client home with a valid address
    const place = new PlaceClient(page);
    await place.open();
    await place.showOffer(CLIENT_HOME_PLACE, service.name, day.iso);
    await place.fill('09:00', client, VALID_ADDRESS);
    await place.booking.submitAndWaitForReply();
    await expect(place.booking.confirmationHeading).toBeVisible();

    // Assert: the database has the place "client_home"
    const stored = await testBookings.findByCustomerName(client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ location: 'client_home', startsOnDay: day.iso, startsAtTime: '09:00' });

    // Step 4, assert: the owner's overview of the day D has the row of the booking with "u klienta"
    await signInOwner(page, ownerPassword, testOwner);
    const overview = new OwnerOverviewPage(page);
    expect(await overview.open(`/sprava?pohled=den&den=${day.iso}`)).toBe(200);
    await overview.expectDays([day.iso]);
    await expect(overview.bookingRowIn(day.iso, client.name)).toHaveCount(1);
    await expect(bookingRowWithPlace(overview, day.iso, client.name, overviewTexts.places.client_home)).toHaveCount(1);
    await expect(bookingRowWithPlace(overview, day.iso, client.name, overviewTexts.places.studio)).toHaveCount(0);
  },
);

// TC-01-10
// US-01/AK10: Když klient odešle rezervaci s místem „U nás“, pak uložená rezervace má místo „u nás“. (zdroj: F-2/AK2)
test(
  'a booking sent for the studio is saved with the place "u nás" and the overview says so',
  { tag: ['@US-01', '@US-01/AK10', '@F-2/AK2', '@TC-01-10', '@core'] },
  async ({ page, db, ownerPassword, testOwner, testServices, testBookings, testSettings }) => {
    // Arrange: own service, an empty day D
    const day = gapDays().dayD;
    await prepareGapDays(db, testSettings, [day]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const client = newClient(testBookings);

    // Act, steps 1 to 3: the client books 09:00 at the studio
    const place = new PlaceClient(page);
    await place.open();
    await place.showOffer(STUDIO_PLACE_LABEL, service.name, day.iso);
    await place.fill('09:00', client);
    await place.booking.submitAndWaitForReply();
    await expect(place.booking.confirmationHeading).toBeVisible();

    // Assert: the database has the place "studio"
    const stored = await testBookings.findByCustomerName(client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ location: 'studio', startsOnDay: day.iso, startsAtTime: '09:00' });

    // Step 4, assert: the owner's overview of the day D has the row of the booking with "u nás"
    await signInOwner(page, ownerPassword, testOwner);
    const overview = new OwnerOverviewPage(page);
    expect(await overview.open(`/sprava?pohled=den&den=${day.iso}`)).toBe(200);
    await overview.expectDays([day.iso]);
    await expect(overview.bookingRowIn(day.iso, client.name)).toHaveCount(1);
    await expect(bookingRowWithPlace(overview, day.iso, client.name, overviewTexts.places.studio)).toHaveCount(1);
    await expect(bookingRowWithPlace(overview, day.iso, client.name, overviewTexts.places.client_home)).toHaveCount(0);
  },
);
