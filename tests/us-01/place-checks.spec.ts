// US-01 AK8, AK11: a send without a place, with a place that does not exist, or with another place than the time was offered for is
// refused and nothing is saved; the same send with the right place is accepted, so the place was the only reason.
// Test cases: docs/test-cases/US-01-vyber-sluzby-a-mista.md (TC-01-08, TC-01-11).
import { errorAlertText, TEST_SERVICE, VALID_ADDRESS } from '../../data/booking-data';
import { NOT_A_PLACE, STUDIO_PLACE_LABEL, us01ErrorAlertText } from '../../data/service-place-data';
import { PlaceClient } from '../../pages/place-client';
import { newClient } from '../../support/clients';
import { expect, test } from '../../support/fixtures';
import { gapDays, prepareGapDays, setOwnerPhone, writeNeighbour } from '../../support/gaps';
import { uniqueName } from '../../support/services';

// TC-01-08
// US-01/AK8: Když klient odešle rezervaci bez vybraného místa nebo s místem, které neexistuje, pak odeslání neprojde a rezervace se neuloží. (zdroj: F-2/AK2)
test(
  'a send without a place or with a place that does not exist is refused, the same send with the place is saved',
  { tag: ['@US-01', '@US-01/AK8', '@F-2/AK2', '@TC-01-08', '@core'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    // Arrange: own service, an empty day D, the owner's phone of the test, a client of its own for each of the three sends
    const day = gapDays().dayD;
    await prepareGapDays(db, testSettings, [day]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const ownerPhone = await setOwnerPhone(testContact);
    const withoutPlace = newClient(testBookings);
    const withWrongPlace = newClient(testBookings);
    const withPlace = newClient(testBookings);
    const place = new PlaceClient(page);

    // Steps 1 to 4: the place is erased in the form, the client sends
    await place.open();
    await place.showOffer(STUDIO_PLACE_LABEL, service.name, day.iso);
    await place.fill('09:00', withoutPlace);
    await place.fields.overwrite('location', '');
    const erased = await place.booking.submitAndWaitForReply();
    expect(erased.fieldValue('location')).toBe('');
    await expect(place.booking.errorAlert).toHaveText(us01ErrorAlertText('INVALID_LOCATION', ownerPhone));
    await expect(place.booking.confirmation).toHaveCount(0);
    expect(await testBookings.findByCustomerName(withoutPlace.name)).toHaveLength(0);

    // Steps 5 to 7: a new load; the place is a word that is not a place
    await place.open();
    await place.showOffer(STUDIO_PLACE_LABEL, service.name, day.iso);
    await place.fill('09:00', withWrongPlace);
    await place.fields.overwrite('location', NOT_A_PLACE);
    const wrong = await place.booking.submitAndWaitForReply();
    expect(wrong.fieldValue('location')).toBe(NOT_A_PLACE);
    await expect(place.booking.errorAlert).toHaveText(us01ErrorAlertText('INVALID_LOCATION', ownerPhone));
    await expect(place.booking.confirmation).toHaveCount(0);
    expect(await testBookings.findByCustomerName(withWrongPlace.name)).toHaveLength(0);

    // Steps 8 and 9: a new load; the form is sent as it is, and the booking is saved at the studio
    await place.open();
    await place.showOffer(STUDIO_PLACE_LABEL, service.name, day.iso);
    await place.fill('09:00', withPlace);
    await place.booking.submitAndWaitForReply();
    await expect(place.booking.confirmationHeading).toBeVisible();
    const stored = await testBookings.findByCustomerName(withPlace.name);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ location: 'studio', status: 'pending', startsOnDay: day.iso, startsAtTime: '09:00' });
  },
);

// TC-01-11
// US-01/AK11: Když je čas nabídnutý pro místo „U nás“ a klient ho odešle s místem „U vás doma“, kde pauza na přesun nestačí, pak odeslání neprojde. (zdroj: F-2/AK2)
test(
  'a time offered at the studio is refused when it is sent for the client home, where the travel pause is missing',
  { tag: ['@US-01', '@US-01/AK11', '@F-2/AK2', '@TC-01-11', '@core'] },
  async ({ page, db, testServices, testBookings, testSettings, testContact }) => {
    // Arrange: own service of 60 minutes, pause for the way 30 and at the studio 0, a confirmed foreign booking at the studio
    // 09:00-10:00 on an empty day D
    const day = gapDays().dayD;
    await prepareGapDays(db, testSettings, [day], { travelPauseMinutes: 30, homePauseMinutes: 0 });
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE, durationMinutes: 60 });
    const ownerPhone = await setOwnerPhone(testContact);
    const neighbour = await writeNeighbour(testBookings, service, { isoDay: day.iso, from: '09:00', to: '10:00', location: 'studio', status: 'confirmed' });
    const forged = newClient(testBookings);
    const good = newClient(testBookings);
    const place = new PlaceClient(page);

    // Steps 1 to 3: 10:00 is on offer at the studio, the client chooses it and fills in name and phone
    await place.open();
    const times = await place.showOffer(STUDIO_PLACE_LABEL, service.name, day.iso);
    expect(times).toContain('10:00');
    await place.fill('10:00', forged);

    // Steps 4 and 5: the place is rewritten to the client home with a valid address, the client sends
    await place.fields.overwrite('location', 'client_home');
    await place.booking.addHiddenAddress(VALID_ADDRESS);
    const sent = await place.booking.submitAndWaitForReply();
    expect(sent.fieldValue('location')).toBe('client_home');
    expect(sent.fieldValue('address')).toBe(VALID_ADDRESS);

    // Assert: refused as a taken time, nothing saved, the neighbour as it was
    await expect(place.booking.errorAlert).toHaveText(errorAlertText('SLOT_TAKEN', ownerPhone));
    await expect(place.booking.confirmation).toHaveCount(0);
    expect(await testBookings.findByCustomerName(forged.name)).toHaveLength(0);
    expect(await testBookings.stateOf(neighbour.id)).toEqual({ status: 'confirmed', startsAtTime: '09:00', endsAtTime: '10:00' });

    // Steps 6 and 7: a new load; the same time at the studio, sent as it is, is saved (the place was the only reason)
    await place.open();
    await place.showOffer(STUDIO_PLACE_LABEL, service.name, day.iso);
    await place.fill('10:00', good);
    await place.booking.submitAndWaitForReply();
    await expect(place.booking.confirmationHeading).toBeVisible();
    const stored = await testBookings.findByCustomerName(good.name);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ startsOnDay: day.iso, startsAtTime: '10:00', location: 'studio', status: 'pending' });
  },
);
