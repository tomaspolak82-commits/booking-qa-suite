// US-01 AK13: without any active service the page says so and offers neither the choice of place, day and service nor the form.
// Test cases: docs/test-cases/US-01-vyber-sluzby-a-mista.md (TC-01-14).
// The test switches off every active service, also the default one from the migration, and the fixture serviceSwitch switches them
// on again afterwards, also when the test fails (support/service-place-fixtures.ts).
import { TEST_SERVICE } from '../../data/booking-data';
import { HomePage } from '../../pages/home-page';
import { ServiceAndPlace } from '../../pages/service-and-place';
import { dayFromToday } from '../../support/dates';
import { activeServiceCount } from '../../support/service-place-db';
import { expect, test } from '../../support/service-place-fixtures';
import { uniqueName } from '../../support/services';

// TC-01-14
// US-01/AK13: Když není aktivní žádná služba, pak stránka klientovi oznámí, že momentálně žádnou službu nenabízíme, a neukáže výběr místa, dne ani času ani formulář. (zdroj: F-1/AK1)
test(
  'without an active service the page says so and shows no choice and no form; with one switched on again they return',
  { tag: ['@US-01', '@US-01/AK13', '@F-1/AK1', '@TC-01-14'] },
  async ({ page, db, testServices, serviceSwitch }) => {
    // Arrange: own service (to switch on again in step 3), then every active service is switched off
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    await serviceSwitch.deactivateAll();
    expect(await activeServiceCount(db)).toBe(0);
    const home = new HomePage(page);
    const choice = new ServiceAndPlace(page);

    // The page says there is no service (so it is loaded) and shows nothing of the choice or the form
    const expectNothingOffered = async (): Promise<void> => {
      await expect(choice.noServicesSentence).toBeVisible();
      await expect(choice.serviceCards).toHaveCount(0);
      await expect(choice.anyRadio).toHaveCount(0);
      await expect(choice.serviceSelect).toHaveCount(0);
      await expect(choice.daySelect).toHaveCount(0);
      await expect(choice.showTimesButton).toHaveCount(0);
      await expect(choice.bookingForm).toHaveCount(0);
      await expect(choice.timeGroup).toHaveCount(0);
    };

    // Step 1: the home page
    await home.open();
    await expectNothingOffered();

    // Step 2: a link with the place, the service that was active and a day
    await choice.openWith({ misto: 'studio', sluzba: service.id, den: dayFromToday(5).iso });
    await expectNothingOffered();

    // Step 3: the test switches its own service on again
    await serviceSwitch.activate(service.id);

    // Step 4: the choice and the card of the switched-on service are back, and the sentence is gone
    await home.open();
    await expect(home.serviceCard(service.name)).toHaveCount(1);
    await expect(choice.placeGroup).toBeVisible();
    await expect(choice.serviceSelect).toBeVisible();
    await expect(choice.daySelect).toBeVisible();
    await expect(choice.noServicesSentence).toHaveCount(0);
  },
);
