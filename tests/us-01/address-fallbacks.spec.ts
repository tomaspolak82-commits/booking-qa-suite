// US-01 AK12: a service or a day in the address that is not offered (or none) is replaced by the first offered one.
// Test cases: docs/test-cases/US-01-vyber-sluzby-a-mista.md (TC-01-12, TC-01-13).
import { randomUUID } from 'node:crypto';
import { TEST_SERVICE } from '../../data/booking-data';
import { NOT_AN_IDENTIFIER } from '../../data/service-place-data';
import { BookingOffer } from '../../pages/booking-offer';
import { ServiceAndPlace } from '../../pages/service-and-place';
import { BookingHiddenFields } from '../../pages/booking-hidden-fields';
import { dayFromToday, firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

const STUDIO_IN_ADDRESS = 'studio';

// TC-01-12
// US-01/AK12: Když je v adrese stránky služba, kterou nenabízíme, nebo není uvedena žádná, pak stránka ukáže první nabízenou službu. (zdroj: F-1, F-3/AK1)
test(
  'an unknown, malformed, switched-off or missing service in the address is replaced by the first offered service',
  { tag: ['@US-01', '@US-01/AK12', '@F-1', '@F-3/AK1', '@TC-01-12'] },
  async ({ page, testServices }) => {
    // Arrange: two active services A and B and a switched-off one C; the prefix puts A before B and before other services in the order of names
    const serviceA = await testServices.create({ name: uniqueName('0 QA a-prvni'), ...TEST_SERVICE });
    const serviceB = await testServices.create({ name: uniqueName('0 QA b-druha'), ...TEST_SERVICE });
    const serviceC = await testServices.create({ name: uniqueName('0 QA c-vypnuta'), ...TEST_SERVICE, active: false });
    const choice = new ServiceAndPlace(page);
    const fields = new BookingHiddenFields(page);

    // The form (and its hidden serviceId) exists only for a day with a free time; tomorrow may be a closed day, so the address
    // carries the first open day from the day after tomorrow (the day is not what the scenario is about).
    const openDay = firstOpenDayFromDayAfterTomorrow().iso;

    // The precondition of the scenario: A is the first card of the list. Otherwise the order of the database is not the one assumed.
    await choice.openWith({ misto: STUDIO_IN_ADDRESS, den: openDay });
    const first = await choice.firstOfferedServiceName();
    if (first !== serviceA.name) throw new Error(`BLOKOVÁNO: the first service of the list is "${first}", not "${serviceA.name}": the order of names of this database differs from the assumed one`);

    // Step 1: no service in the address
    await expect(choice.serviceSelect).toHaveValue(serviceA.id);
    await expect(fields.field('serviceId')).toHaveValue(serviceA.id);

    // Step 2: a valid identifier that no service has
    await choice.openWith({ misto: STUDIO_IN_ADDRESS, den: openDay, sluzba: randomUUID() });
    await expect(choice.serviceSelect).toHaveValue(serviceA.id);
    await expect(fields.field('serviceId')).toHaveValue(serviceA.id);

    // Step 3: a word that is not an identifier
    await choice.openWith({ misto: STUDIO_IN_ADDRESS, den: openDay, sluzba: NOT_AN_IDENTIFIER });
    await expect(choice.serviceSelect).toHaveValue(serviceA.id);
    await expect(fields.field('serviceId')).toHaveValue(serviceA.id);

    // Step 4: the switched-off service C
    await choice.openWith({ misto: STUDIO_IN_ADDRESS, den: openDay, sluzba: serviceC.id });
    await expect(choice.serviceSelect).toHaveValue(serviceA.id);
    await expect(fields.field('serviceId')).toHaveValue(serviceA.id);

    // Step 5: the offered service B is taken as it is
    await choice.openWith({ misto: STUDIO_IN_ADDRESS, den: openDay, sluzba: serviceB.id });
    await expect(choice.serviceSelect).toHaveValue(serviceB.id);
    await expect(fields.field('serviceId')).toHaveValue(serviceB.id);
  },
);

// TC-01-13
// US-01/AK12: Když je v adrese den, který se nenabízí, nebo žádný, pak stránka ukáže první nabízený den. (zdroj: F-1, F-3/AK1)
test(
  'a day outside the offered days, or no day, in the address is replaced by the first offered day',
  { tag: ['@US-01', '@US-01/AK12', '@F-1', '@F-3/AK1', '@TC-01-13'] },
  async ({ page, testServices, testSettings }) => {
    // Arrange: own active service, the furthest day 90 days; the offered days run from tomorrow to today + 90
    await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    await testSettings.useRules({ maxDaysAhead: 90 });
    const tomorrow = dayFromToday(1).iso;
    const furthest = dayFromToday(90).iso;
    const choice = new ServiceAndPlace(page);
    const offer = new BookingOffer(page);

    // The offered days themselves: the first is tomorrow, the last today + 90 (computed from the calendar, not read from the page)
    await choice.openWith({ misto: STUDIO_IN_ADDRESS });
    const days = await offer.dayValues();
    expect(days[0]).toBe(tomorrow);
    expect(days[days.length - 1]).toBe(furthest);
    await expect(choice.daySelect).toHaveValue(tomorrow);

    // Steps 2 to 5: today, yesterday, today + 91 and a text that is not a day: each is replaced by tomorrow
    const notOffered = [dayFromToday(0).iso, dayFromToday(-1).iso, dayFromToday(91).iso, 'zitra'];
    for (const wanted of notOffered) {
      await choice.openWith({ misto: STUDIO_IN_ADDRESS, den: wanted });
      await expect(choice.daySelect).toHaveValue(tomorrow);
    }

    // Step 6: today + 90 is offered as the last day and is taken as it is
    await choice.openWith({ misto: STUDIO_IN_ADDRESS, den: furthest });
    await expect(choice.daySelect).toHaveValue(furthest);
  },
);
