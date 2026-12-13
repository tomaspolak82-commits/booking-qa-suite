// US-01 AK5, AK6: the choice of the place has exactly two choices, and no times are shown until a place is chosen.
// Test cases: docs/test-cases/US-01-vyber-sluzby-a-mista.md (TC-01-06, TC-01-07).
import { CHOOSE_PLACE_TEXT, TEST_SERVICE } from '../../data/booking-data';
import { PLACE_LABELS, STUDIO_PLACE_LABEL, UNKNOWN_PLACE_IN_ADDRESS } from '../../data/service-place-data';
import { BookingOffer } from '../../pages/booking-offer';
import { BookingPage } from '../../pages/booking-page';
import { ServiceAndPlace } from '../../pages/service-and-place';
import { anyTimeText } from '../../pages/us01-checks';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { gapDays, prepareGapDays } from '../../support/gaps';
import { uniqueName } from '../../support/services';

// TC-01-06
// US-01/AK5: Když klient vybírá místo, pak nabídka obsahuje právě dvě volby: „U nás“ a „U vás doma (přijedeme za vámi)“. (zdroj: F-2, F-2/AK1)
test(
  'the choice of the place has exactly the two choices, before and after the offer is shown',
  { tag: ['@US-01', '@US-01/AK5', '@F-2/AK1', '@TC-01-06'] },
  async ({ page, testServices }) => {
    // Arrange: own service, first open day from the day after tomorrow
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const day = firstOpenDayFromDayAfterTomorrow();
    const booking = new BookingPage(page);
    const choice = new ServiceAndPlace(page);
    const expected = [...PLACE_LABELS].sort();

    // Step 1: exactly the two choices (the order is not given by the specification, so it is not compared)
    await booking.open();
    expect((await choice.placeLabels()).sort()).toEqual(expected);

    // Step 2: after "Zobrazit volné časy" the same two choices, and "U nás" is the chosen one
    await booking.showOffer(STUDIO_PLACE_LABEL, service.name, day.iso);
    expect((await choice.placeLabels()).sort()).toEqual(expected);
    await expect(choice.placeRadio(STUDIO_PLACE_LABEL)).toBeChecked();
    await expect(choice.chosenPlaceRadios).toHaveCount(1);
  },
);

// TC-01-07
// US-01/AK6: Když klient ještě nevybral místo, pak se žádné časy nezobrazí. (zdroj: F-2/AK1)
test(
  'no times are shown until a place is chosen',
  { tag: ['@US-01', '@US-01/AK6', '@F-2/AK1', '@TC-01-07'] },
  async ({ page, db, testServices, testSettings }) => {
    // Arrange: own service, an empty day D
    const day = gapDays().dayD;
    await prepareGapDays(db, testSettings, [day]);
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const booking = new BookingPage(page);
    const offer = new BookingOffer(page);
    const choice = new ServiceAndPlace(page);

    // The page asks for the place and shows no time, no booking form and no sending button, and no place is chosen
    const expectNoOfferYet = async (): Promise<void> => {
      await expect(offer.choosePlaceSentence(CHOOSE_PLACE_TEXT)).toBeVisible();
      await expect(choice.timeGroup).toHaveCount(0);
      await expect(anyTimeText(page)).toHaveCount(0);
      await expect(choice.bookingForm).toHaveCount(0);
      await expect(choice.submitButton).toHaveCount(0);
      await expect(choice.chosenPlaceRadios).toHaveCount(0);
    };

    // Step 1: no parameters
    await booking.open();
    await expectNoOfferYet();

    // Step 2: service and day in the address, no place
    await offer.openWithoutPlace(service.id, day.iso);
    await expectNoOfferYet();

    // Step 3: a place that does not exist
    await choice.openWith({ misto: UNKNOWN_PLACE_IN_ADDRESS, sluzba: service.id, den: day.iso });
    await expectNoOfferYet();

    // Step 4: "U nás" chosen and "Zobrazit volné časy": the times appear
    await booking.open();
    await booking.showOffer(STUDIO_PLACE_LABEL, service.name, day.iso);
    await expect(offer.timeOptions.first()).toBeVisible();
    // The same pattern does find the offered times once the offer is shown, so the count 0 above is not a pattern that finds nothing
    await expect(anyTimeText(page).first()).toBeVisible();
    await expect(offer.choosePlaceSentence(CHOOSE_PLACE_TEXT)).toHaveCount(0);
  },
);
