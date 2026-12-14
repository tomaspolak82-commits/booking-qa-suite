// US-05 AK18: two forms opened separately (two clients) save two bookings, each with the data of its own client; only the same form
// sent again is recognised as a repeat. Counterpart of TC-05-36 and TC-05-37.
// Test cases: docs/test-cases/US-05-odolnost-odeslani.md, part C (TC-05-44).
import { TEST_SERVICE } from '../../data/booking-data';
import { BookingPage } from '../../pages/booking-page';
import { czechDatePattern, firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { uniquePhone } from '../../support/phones';
import { answerTextOf, asReadFromBrowser, whenIn } from '../../support/replay';
import { newClientContext, secondClientAddress } from '../../support/second-client';
import { uniqueName } from '../../support/services';

// TC-05-44
// US-05/AK18: Když klient udělá dvojklik na odeslání nebo odešle tentýž formulář opakovaně, pak se uloží jediná rezervace. (zdroj: F-6/AK3)
// Tady protějšek: dva různé formuláře otevřené zvlášť uloží dvě rezervace, každou s údaji svého klienta.
test(
  'two forms opened separately save two bookings, each with the data of its own client',
  { tag: ['@US-05', '@US-05/AK18', '@F-6/AK3', '@TC-05-44', '@core'] },
  async ({ page, browser, testServices, testBookings }) => {
    // Arrange: own service, two clients with own names and phones, the second one with an address of its own
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientA = { name: uniqueName('QA Klient A'), phone: uniquePhone() };
    const clientB = { name: uniqueName('QA Klient B'), phone: uniquePhone() };
    testBookings.track(clientA.name);
    testBookings.track(clientB.name);
    const day = firstOpenDayFromDayAfterTomorrow();

    const contextB = await newClientContext(browser, secondClientAddress());
    try {
      // Steps 1 and 2: both clients open the offer for the same service and day, each in a page of its own
      const bookingA = new BookingPage(page);
      await bookingA.open();
      await bookingA.chooseOffer('U nás', service.name, day.iso);
      const bookingB = new BookingPage(await contextB.newPage());
      await bookingB.open();
      await bookingB.chooseOffer('U nás', service.name, day.iso);

      // Step 3: client A sends the first offered time
      const timeA = await bookingA.chooseFirstTime();
      await bookingA.fillClient(clientA.name, clientA.phone);
      const sentA = await bookingA.submitCapturingRequest();
      await expect(bookingA.confirmationHeading).toBeVisible();
      await expect(bookingA.pageErrorAlert).toHaveCount(0);
      const answerA = await answerTextOf(sentA);

      // Step 4: client B sends the last offered time
      const timeB = await bookingB.chooseLastTime();
      await bookingB.fillClient(clientB.name, clientB.phone);
      const sentB = await bookingB.submitCapturingRequest();
      await expect(bookingB.confirmationHeading).toBeVisible();
      await expect(bookingB.pageErrorAlert).toHaveCount(0);
      const answerB = await answerTextOf(sentB);

      // The answer to B carries B's name and not A's (a form that returned A's booking would carry A's name)
      expect(timeB).not.toBe(timeA);
      expect(answerB).toContain(asReadFromBrowser(`"name":${JSON.stringify(clientB.name)}`));
      expect(answerB).not.toContain(clientA.name);
      expect(answerA).toContain(asReadFromBrowser(`"name":${JSON.stringify(clientA.name)}`));
      // The term of the answer to B is B's: the day chosen and B's start time, not A's (the term text is compared, like in TC-05-37)
      const whenB = whenIn(answerB);
      expect(whenB).toMatch(czechDatePattern(day));
      expect(whenB).toContain(timeB);
      expect(whenB).not.toContain(timeA);

      // Step 5: two bookings, one for each client, with their own phone and time, and two different ids
      const rowsA = await testBookings.findByCustomerName(clientA.name);
      const rowsB = await testBookings.findByCustomerName(clientB.name);
      expect(rowsA).toHaveLength(1);
      expect(rowsB).toHaveLength(1);
      expect(rowsA[0]).toMatchObject({ status: 'pending', location: 'studio', startsOnDay: day.iso, startsAtTime: timeA });
      expect(rowsB[0]).toMatchObject({ status: 'pending', location: 'studio', startsOnDay: day.iso, startsAtTime: timeB });
      expect(await testBookings.findByPhone(clientA.phone)).toHaveLength(1);
      expect(await testBookings.findByPhone(clientB.phone)).toHaveLength(1);
      expect(rowsA[0].id).not.toBe(rowsB[0].id);
    } finally {
      await contextB.close();
    }
  },
);
