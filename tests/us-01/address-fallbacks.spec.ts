// US-01 AK12: a service or a day in the address that is not offered (or none) is replaced by the first offered one.
// Test cases: docs/test-cases/US-01-vyber-sluzby-a-mista.md (TC-01-12, TC-01-13).
import { randomUUID } from 'node:crypto';
import { TEST_SERVICE } from '../../data/booking-data';
import { NOT_AN_IDENTIFIER } from '../../data/service-place-data';
import { BookingOffer } from '../../pages/booking-offer';
import { ServiceAndPlace } from '../../pages/service-and-place';
import { BookingHiddenFields } from '../../pages/booking-hidden-fields';
import { dayFromToday, firstOpenDayFromDayAfterTomorrow, pragueInstant } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { expect, test } from '../../support/fixtures';
import { prepareGapDays } from '../../support/gaps';
import { requireFirstOffered } from '../../support/service-place-db';
import { uniqueName } from '../../support/services';

const STUDIO_IN_ADDRESS = 'studio';

// TC-01-12
// US-01/AK12: Když je v adrese stránky služba, kterou nenabízíme, nebo není uvedena žádná, pak stránka ukáže první nabízenou službu. (zdroj: F-1, F-3/AK1)
test(
  'an unknown, malformed, switched-off or missing service in the address is replaced by the first offered service',
  { tag: ['@US-01', '@US-01/AK12', '@F-1', '@F-3/AK1', '@TC-01-12'] },
  async ({ page, db, testServices, testSettings }) => {
    // Arrange: two active services A and B and a switched-off one C; the prefix puts A before B and before others in the order of names
    const serviceA = await testServices.create({ name: uniqueName('0 QA a-prvni'), ...TEST_SERVICE });
    const serviceB = await testServices.create({ name: uniqueName('0 QA b-druha'), ...TEST_SERVICE });
    const serviceC = await testServices.create({ name: uniqueName('0 QA c-vypnuta'), ...TEST_SERVICE, active: false });
    const choice = new ServiceAndPlace(page);
    const fields = new BookingHiddenFields(page);

    // The form (and its hidden serviceId) exists only for a day with a free time; tomorrow may be a closed day, so the address
    // carries the first open day from the day after tomorrow (the day is not what the scenario is about).
    // The day is prepared like in the other batches: empty, open 09:00-17:00 (otherwise BLOKOVÁNO).
    const openDay = firstOpenDayFromDayAfterTomorrow().iso;
    await prepareGapDays(db, testSettings, [firstOpenDayFromDayAfterTomorrow()]);

    // The precondition of the scenario: A is the first card of the list. Otherwise the order of the database is not the one assumed.
    await choice.openWith({ misto: STUDIO_IN_ADDRESS, den: openDay });
    requireFirstOffered(await choice.firstOfferedServiceName(), serviceA.name);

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
  async ({ page, db, serverClock, testServices, testSettings }) => {
    // Arrange: own active service, the furthest day 90 days; the offered days run from tomorrow to today + 90.
    // The select "Den" shows its first option whatever day the page used (the page only sets a default), so the day the page really
    // used is read from the hidden field "date" of the booking form. The form exists only for a day with a free time, so tomorrow
    // and today + 90 are prepared: empty, open 09:00-17:00 and tomorrow before the cutoff (the rules and the schedule are put back).
    // The server clock is fixed to 12:00 Prague time of today (the cutoff hour 23 is then never reached, whatever the real time is),
    // and every day is counted from that day.
    await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const noon = pragueInstant(dayFromToday(0).iso, '12:00');
    await serverClock.set(noon);
    const tomorrowDay = dayFromToday(1, noon);
    const furthestDay = dayFromToday(90, noon);
    await requireEmptyDays(db, [tomorrowDay.iso, furthestDay.iso]);
    await testSettings.useRules({ maxDaysAhead: 90, cutoffHour: 23 });
    await testSettings.setWeekday(tomorrowDay.iso, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    await testSettings.setWeekday(furthestDay.iso, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const tomorrow = tomorrowDay.iso;
    const furthest = furthestDay.iso;
    const choice = new ServiceAndPlace(page);
    const offer = new BookingOffer(page);

    // Step 1: no day in the address; the offered days themselves: the first is tomorrow, the last today + 90 (from the calendar)
    await choice.openWith({ misto: STUDIO_IN_ADDRESS });
    const days = await offer.dayValues();
    expect(days[0]).toBe(tomorrow);
    expect(days[days.length - 1]).toBe(furthest);
    await expect(choice.daySelect).toHaveValue(tomorrow);
    await expect(offer.formDateField).toHaveValue(tomorrow);
    await expect(offer.timeOptions.first()).toBeVisible();

    // Steps 2 to 5: today, yesterday, today + 91 and a text that is not a day: each is replaced by tomorrow
    const notOffered = [dayFromToday(0, noon).iso, dayFromToday(-1, noon).iso, dayFromToday(91, noon).iso, 'zitra'];
    for (const wanted of notOffered) {
      await choice.openWith({ misto: STUDIO_IN_ADDRESS, den: wanted });
      await expect(choice.daySelect).toHaveValue(tomorrow);
      await expect(offer.formDateField).toHaveValue(tomorrow);
    }

    // Step 6: today + 90 is offered as the last day and is taken as it is
    await choice.openWith({ misto: STUDIO_IN_ADDRESS, den: furthest });
    await expect(choice.daySelect).toHaveValue(furthest);
    await expect(offer.formDateField).toHaveValue(furthest);
  },
);
