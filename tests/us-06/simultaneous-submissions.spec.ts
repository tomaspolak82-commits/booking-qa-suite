// US-06 AK5: two clients send at the same moment on one phone, each for another free time. With room for one more booking exactly
// one is saved and the other is refused by the limit (not by a taken time); with room for two both are saved.
// Test cases: docs/test-cases/US-06-limit-na-telefon.md (TC-06-11, TC-06-12).
// The overlap is made by the test: the first send runs in the browser (the real check against robots) and is cancelled before it
// reaches the server, its request is copied; the copies are sent while the test holds the lock of bookings, and the lock is
// released when at least two transactions of the server wait for it (docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md).
import { COPY_TIMES, SAMPLE_TIME } from '../../data/phone-limit';
import { BookingOffer } from '../../pages/booking-offer';
import { BookingPage } from '../../pages/booking-page';
import { newClient } from '../../support/clients';
import { expect, test, saveSampleCopy, submitCopiesAtOnce, uniqueAddress } from '../../support/phone-limit-fixtures';
import { insertBooking, prepareLimitDay, rowsByNames, rowsByPhone, verdictOf } from '../../support/phone-limit';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';

// TC-06-11
// US-06/AK5: Když dva klienti současně odešlou rezervaci na stejný telefon, každý na jiný volný čas, a do limitu zbývá místo jen pro jednu, pak se uloží právě jedna; jediný důvod odmítnutí druhé je limit na telefon, ne obsazený čas. (zdroj: R-06/AK3)
test(
  'two simultaneous sends on a phone with room for one booking save exactly one and refuse the other by the limit',
  { tag: ['@US-06', '@US-06/AK5', '@R-06/AK3', '@TC-06-11', '@core'] },
  async ({ page, request, db, serverClock, testServices, testBookings, testSettings, testContact, writeLock }) => {
    // Arrange: limit 2, days D and E, clock of the server at today 12:00, own service
    const { service, dayD, dayE } = await prepareLimitDay({ db, serverClock, testServices, testSettings, testContact }, { secondDay: true });

    // Step 2: the browser goes through the form for day E at 09:00 as far as the click; the request is cancelled (nothing is saved)
    const booking = new BookingPage(page);
    const offer = new BookingOffer(page);
    const browserClient = newClient(testBookings);
    // Registered before the page loads (booking-submission.ts, abortSubmissions)
    const cancelled = await booking.abortSubmissions();
    await booking.open();
    await booking.chooseOffer('U nás', service.name, dayE.iso);
    await offer.chooseTime(COPY_TIMES[0]);
    await booking.fillClient(browserClient.name, browserClient.phone);
    await booking.clickSubmit();
    const source = await cancelled.request;
    expect(await rowsByNames(db, [browserClient.name])).toEqual([]);

    // Step 3: the sample save shows the shape of a saved answer before it is used for a verdict
    await saveSampleCopy({ request, testBookings }, { source, serviceName: service.name, time: SAMPLE_TIME });

    // Steps 4 to 11: three rounds, each with a new phone and a new address
    for (const round of [1, 2, 3]) {
      const phone = uniquePhone();
      const occupyingName = uniqueName('QA Cizi');
      const occupyingId = await insertBooking(db, testBookings, {
        service,
        isoDay: dayD.iso,
        from: '09:00',
        to: '10:00',
        status: 'pending',
        customerName: occupyingName,
        customerPhone: phone,
      });
      const copies = await submitCopiesAtOnce({ request, writeLock, testBookings }, { source, address: uniqueAddress(), phone, times: COPY_TIMES });

      // Step 9: each answer is judged against its own request: exactly one saved, the other refused by the limit (nothing else)
      const verdicts = copies.map((copy) => verdictOf(copy.answer, { service: service.name, name: copy.name, phone }));
      expect([...verdicts].sort(), `round ${round}`).toEqual(['refused PHONE_LIMIT', 'saved']);

      // Step 10: two open bookings on the phone (the one of the preparation and the saved copy), nothing for the refused copy
      const saved = copies[verdicts.indexOf('saved')];
      const refused = copies[verdicts.indexOf('refused PHONE_LIMIT')];
      const onPhone = await rowsByPhone(db, phone);
      expect(onPhone.filter((row) => row.status !== 'cancelled'), `round ${round}`).toHaveLength(2);
      expect(onPhone.map((row) => row.id)).toContain(occupyingId);
      const savedRow = onPhone.find((row) => row.customerName === saved.name);
      expect(savedRow, `round ${round}: the saved copy is not stored on the phone`).toMatchObject({
        customerPhone: phone,
        status: 'pending',
        startsOnDay: dayE.iso,
        startsAtTime: saved.time,
      });
      expect(await rowsByNames(db, [refused.name]), `round ${round}`).toEqual([]);

      // Step 11: the rows of the round are removed, so the times are free for the next one
      for (const name of [occupyingName, ...copies.map((copy) => copy.name)]) await testBookings.removeByCustomerName(name);
    }
  },
);

// TC-06-12
// US-06/AK5: Když dva klienti současně odešlou rezervaci na stejný telefon, každý na jiný volný čas, a do limitu zbývá místo jen pro jednu, pak se uloží právě jedna; jediný důvod odmítnutí druhé je limit na telefon, ne obsazený čas. (zdroj: R-06/AK3)
// Tady protějšek: do limitu zbývají dvě místa, takže se uloží obě (souběh sám rezervaci neodmítá).
test(
  'two simultaneous sends on a phone with room for two bookings save both',
  { tag: ['@US-06', '@US-06/AK5', '@R-06/AK3', '@TC-06-12'] },
  async ({ page, request, db, serverClock, testServices, testBookings, testSettings, testContact, writeLock }) => {
    const { service, dayE } = await prepareLimitDay({ db, serverClock, testServices, testSettings, testContact }, { secondDay: true });

    const booking = new BookingPage(page);
    const offer = new BookingOffer(page);
    const browserClient = newClient(testBookings);
    // Registered before the page loads (booking-submission.ts, abortSubmissions)
    const cancelled = await booking.abortSubmissions();
    await booking.open();
    await booking.chooseOffer('U nás', service.name, dayE.iso);
    await offer.chooseTime(COPY_TIMES[0]);
    await booking.fillClient(browserClient.name, browserClient.phone);
    await booking.clickSubmit();
    const source = await cancelled.request;
    expect(await rowsByNames(db, [browserClient.name])).toEqual([]);

    await saveSampleCopy({ request, testBookings }, { source, serviceName: service.name, time: SAMPLE_TIME });

    // Two rounds, each with a phone that has no booking (two places of the limit are free)
    for (const round of [1, 2]) {
      const phone = uniquePhone();
      const copies = await submitCopiesAtOnce({ request, writeLock, testBookings }, { source, address: uniqueAddress(), phone, times: COPY_TIMES });

      // Both answers are saved bookings of their own requests
      const verdicts = copies.map((copy) => verdictOf(copy.answer, { service: service.name, name: copy.name, phone }));
      expect(verdicts, `round ${round}`).toEqual(['saved', 'saved']);

      // Two pending rows on the phone, one for each copy, at the times of the copies
      const onPhone = await rowsByPhone(db, phone);
      expect(onPhone, `round ${round}`).toHaveLength(2);
      expect(onPhone.map((row) => row.customerName), `round ${round}`).toEqual(copies.map((copy) => copy.name));
      expect(onPhone.map((row) => row.startsAtTime), `round ${round}`).toEqual(COPY_TIMES);
      expect(onPhone.map((row) => row.status), `round ${round}`).toEqual(['pending', 'pending']);
      expect(onPhone.map((row) => row.startsOnDay), `round ${round}`).toEqual([dayE.iso, dayE.iso]);

      for (const copy of copies) await testBookings.removeByCustomerName(copy.name);
    }
  },
);
