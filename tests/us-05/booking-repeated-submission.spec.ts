// US-05 AK17, AK18, AK19: the same form sent again (after the booking was saved, at the same time, after the service was
// edited or switched off) saves nothing new and returns the booking that was saved.
// Test cases: docs/test-cases/US-05-odolnost-odeslani.md, part C (TC-05-34, TC-05-35, TC-05-37, TC-05-38, TC-05-39).
// The first send is made in the browser (real ALTCHA widget), the repeats are copies of its request sent from outside
// the browser (support/replay.ts); further solutions of ALTCHA are worked out in Node (support/altcha.ts).
import { randomUUID } from 'node:crypto';
import { TEST_SERVICE } from '../../data/booking-data';
import { BookingPage } from '../../pages/booking-page';
import { clientAddressOf } from '../../support/audit';
import { solvedAltcha } from '../../support/altcha';
import type { StoredBooking } from '../../support/bookings';
import { type CalendarDay, czechDatePattern, firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { uniquePhone } from '../../support/phones';
import { answerTextOf, asReadFromBrowser, CapturedSubmission, refusedMarkers, savedMarkers, type SavedSummary, whenIn } from '../../support/replay';
import { uniqueName } from '../../support/services';

const ELEVEN_MINUTES_MS = 11 * 60 * 1000;

// The term text (the "when" of the confirmation or of an answer) is the stored term: the day of the stored booking is the day
// the test chose, the text names that day (day, month, year) and carries the stored start time.
function expectTermOfStored(when: string, stored: StoredBooking, day: CalendarDay): void {
  expect(stored.startsOnDay).toBe(day.iso);
  expect(when).toMatch(czechDatePattern(day));
  expect(when).toContain(stored.startsAtTime);
}

// What the answer to a repeated send must carry, taken from the stored booking (service, name, phone) and the term text
// that matches the stored term; not from the confirmation alone.
function summaryOfStored(stored: StoredBooking, shownWhen: string, day: CalendarDay): SavedSummary {
  expectTermOfStored(shownWhen, stored, day);
  return { service: stored.serviceName, when: shownWhen, name: stored.customerName, phone: stored.customerPhone };
}

// TC-05-34
// US-05/AK17: Když klient po chybě nebo výpadku odešle týž formulář znovu a rezervace mezitím uložena byla, pak se druhá nevytvoří
// a vrátí se ta uložená, i když je jeho ALTCHA už spotřebovaná nebo prošlá. (zdroj: R-11/AK2)
// Tady část o spotřebovaném řešení.
test(
  'the same form sent again after it was saved returns the saved booking although its ALTCHA solution is spent',
  { tag: ['@US-05', '@US-05/AK17', '@R-11/AK2', '@TC-05-34'] },
  async ({ page, request, extraHTTPHeaders, testServices, testBookings, testAudit }) => {
    // Arrange: own service and client
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();
    const clientAddress = clientAddressOf(extraHTTPHeaders);

    // Act: the first send in the browser, its request is kept
    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer('U nás', service.name, day.iso);
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, phone);
    const sentRequest = await booking.submitCapturingRequest();
    await expect(booking.confirmationHeading).toBeVisible();
    const captured = await CapturedSubmission.of(sentRequest, clientAddress);
    const shown = await booking.confirmationSummary();
    const stored = await testBookings.findByCustomerName(clientName);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ serviceName: service.name, customerName: clientName, customerPhone: phone });
    const bookingId = stored[0].id;
    const summary = summaryOfStored(stored[0], shown.when, day);

    // The answer of the server to the first send carries the state and the four values of the stored booking (without it the later checks say nothing).
    const firstAnswer = await answerTextOf(sentRequest);
    for (const marker of savedMarkers(summary)) {
      expect(firstAnswer, `BLOKOVÁNO: the first answer does not carry ${marker}`).toContain(asReadFromBrowser(marker));
    }

    // Act: the same request again, unchanged (same formToken, same spent ALTCHA solution)
    const repeated = await captured.send(request);

    // Assert: no error, the saved booking is returned, nothing new is stored
    expect(repeated.ok).toBe(true);
    for (const marker of savedMarkers(summary)) expect(repeated.text).toContain(marker);
    expect(repeated.text).not.toContain('"status":"error"');
    const afterRepeat = await testBookings.findByCustomerName(clientName);
    expect(afterRepeat).toHaveLength(1);
    expect(afterRepeat[0].id).toBe(bookingId);
    expect(await testAudit.bookingCreatedFor(bookingId)).toBe(1);

    // Cause check: a new form (new formToken) with the same spent solution is refused, so it was the same form that decided
    const newForm = await captured.withFields({ formToken: randomUUID() }).send(request);
    expect(newForm.text, 'BLOKOVÁNO: the refusal carries no "code"').toContain('"code":"');
    for (const marker of refusedMarkers('BOT_CHECK_USED')) expect(newForm.text).toContain(marker);
    expect(newForm.text).not.toContain('"status":"saved"');
    expect(await testBookings.findByCustomerName(clientName)).toHaveLength(1);
    expect(await testBookings.findByPhone(phone)).toHaveLength(1);
  },
);

// TC-05-35
// US-05/AK17: Když klient po chybě nebo výpadku odešle týž formulář znovu a rezervace mezitím uložena byla, pak se druhá nevytvoří
// a vrátí se ta uložená, i když je jeho ALTCHA už spotřebovaná nebo prošlá. (zdroj: R-11/AK2)
// Tady část o prošlém řešení (hodiny serveru o 11 minut dopředu, výzva platí 10 minut).
test(
  'the same form sent again after it was saved returns the saved booking although its ALTCHA solution has expired',
  { tag: ['@US-05', '@US-05/AK17', '@R-11/AK2', '@TC-05-35'] },
  async ({ page, request, extraHTTPHeaders, serverClock, testServices, testBookings, testAudit }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();
    const clientAddress = clientAddressOf(extraHTTPHeaders);

    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer('U nás', service.name, day.iso);
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, phone);
    const sentRequest = await booking.submitCapturingRequest();
    await expect(booking.confirmationHeading).toBeVisible();
    const captured = await CapturedSubmission.of(sentRequest, clientAddress);
    const shown = await booking.confirmationSummary();
    const stored = await testBookings.findByCustomerName(clientName);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ serviceName: service.name, customerName: clientName, customerPhone: phone });
    const bookingId = stored[0].id;
    const summary = summaryOfStored(stored[0], shown.when, day);

    const firstAnswer = await answerTextOf(sentRequest);
    for (const marker of savedMarkers(summary)) {
      expect(firstAnswer, `BLOKOVÁNO: the first answer does not carry ${marker}`).toContain(asReadFromBrowser(marker));
    }

    // Act: the server's clock goes 11 minutes ahead (the fixture puts it back), then the same request again
    await serverClock.set(new Date(Date.now() + ELEVEN_MINUTES_MS));
    const repeated = await captured.send(request);

    // Assert: no error, the saved booking is returned, nothing new is stored
    expect(repeated.ok).toBe(true);
    for (const marker of savedMarkers(summary)) expect(repeated.text).toContain(marker);
    expect(repeated.text).not.toContain('"status":"error"');
    const afterRepeat = await testBookings.findByCustomerName(clientName);
    expect(afterRepeat).toHaveLength(1);
    expect(afterRepeat[0].id).toBe(bookingId);
    expect(await testAudit.bookingCreatedFor(bookingId)).toBe(1);

    // Cause check: a new form with the same expired solution is refused, so the solution really is expired
    const newForm = await captured.withFields({ formToken: randomUUID() }).send(request);
    expect(newForm.text, 'BLOKOVÁNO: the refusal carries no "code"').toContain('"code":"');
    for (const marker of refusedMarkers('BOT_CHECK_FAILED')) expect(newForm.text).toContain(marker);
    expect(newForm.text).not.toContain('"status":"saved"');
    expect(await testBookings.findByCustomerName(clientName)).toHaveLength(1);
    expect(await testBookings.findByPhone(phone)).toHaveLength(1);
  },
);

// TC-05-37
// US-05/AK18: Když klient udělá dvojklik na odeslání nebo odešle tentýž formulář opakovaně, pak se uloží jediná rezervace. (zdroj: F-6/AK3)
// Tady dvě odeslání téhož formuláře najednou, každé s vlastním řešením ALTCHA, a pak třetí.
test(
  'two sends of the same form at the same time, each with its own ALTCHA solution, save a single booking',
  { tag: ['@US-05', '@US-05/AK18', '@F-6/AK3', '@TC-05-37', '@core'] },
  async ({ page, request, extraHTTPHeaders, testServices, testBookings, testAudit }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();
    const clientAddress = clientAddressOf(extraHTTPHeaders);
    const submissionsBefore = await testAudit.submissionsFor(clientAddress);

    // Act: the browser makes a valid request (the widget solves ALTCHA) but it is cancelled before it reaches the server
    const booking = new BookingPage(page);
    // Registered before the page loads (booking-submission.ts, abortSubmissions)
    const cancelled = await booking.abortSubmissions();
    await booking.open();
    await booking.chooseOffer('U nás', service.name, day.iso);
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, phone);
    await booking.clickSubmit();
    const captured = await CapturedSubmission.of(await cancelled.request, clientAddress);

    // Assert: the request carries the widget's solution and nothing is saved yet
    const widgetSolution = captured.fieldValue('altcha');
    expect(widgetSolution).toBeDefined();
    expect(widgetSolution).not.toBe('');
    expect(await testBookings.findByCustomerName(clientName)).toHaveLength(0);

    // The second and the third solution are worked out before anything is sent
    const second = await solvedAltcha(request);
    const third = await solvedAltcha(request);

    // Act: two requests at once (the widget's and a copy with the second solution), then a third one after them
    const [first, copy] = await Promise.all([captured.send(request), captured.withFields({ altcha: second }).send(request)]);
    const later = await captured.withFields({ altcha: third }).send(request);

    // Assert: all three end without error and return the same saved booking
    const stored = await testBookings.findByCustomerName(clientName);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ serviceName: service.name, customerName: clientName, customerPhone: phone });
    const summary = { service: stored[0].serviceName, name: stored[0].customerName, phone: stored[0].customerPhone };
    for (const answer of [first, copy, later]) {
      expect(answer.ok).toBe(true);
      for (const marker of savedMarkers(summary)) expect(answer.text).toContain(marker);
      expect(answer.text).not.toContain('"status":"error"');
      // The term of every answer is the stored term (the day the test chose and the stored start time)
      expectTermOfStored(whenIn(answer.text), stored[0], day);
    }
    // The same booking: the term in all three answers is the same.
    expect(whenIn(copy.text)).toBe(whenIn(first.text));
    expect(whenIn(later.text)).toBe(whenIn(first.text));

    // Assert: a single booking, a single audit record and a single counted submission for the client's address
    expect(await testBookings.findByPhone(phone)).toHaveLength(1);
    expect(await testAudit.bookingCreatedFor(stored[0].id)).toBe(1);
    expect((await testAudit.submissionsFor(clientAddress)) - submissionsBefore).toBe(1);
  },
);

// TC-05-38
// US-05/AK19: Když klient odešle tentýž formulář znovu poté, co majitelka mezitím službu vypnula nebo upravila, pak se vrátí původně
// uložená rezervace (s názvem služby z doby vzniku) a nevytvoří se nová. (zdroj: R-15/AK3)
// Tady část o upravené službě.
test(
  'the same form sent again after the service was edited returns the original booking with the original service name',
  { tag: ['@US-05', '@US-05/AK19', '@R-15/AK3', '@TC-05-38'] },
  async ({ page, request, extraHTTPHeaders, testServices, testBookings }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();
    const clientAddress = clientAddressOf(extraHTTPHeaders);

    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer('U nás', service.name, day.iso);
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, phone);
    const sentRequest = await booking.submitCapturingRequest();
    await expect(booking.confirmationHeading).toBeVisible();
    const captured = await CapturedSubmission.of(sentRequest, clientAddress);
    const shown = await booking.confirmationSummary();
    expect(shown.service).toBe(service.name);
    const stored = await testBookings.findByCustomerName(clientName);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ serviceName: service.name, customerName: clientName, customerPhone: phone });
    const bookingId = stored[0].id;
    const summary = summaryOfStored(stored[0], shown.when, day);

    const firstAnswer = await answerTextOf(sentRequest);
    for (const marker of savedMarkers(summary)) {
      expect(firstAnswer, `BLOKOVÁNO: the first answer does not carry ${marker}`).toContain(asReadFromBrowser(marker));
    }
    expect(await testBookings.serviceSnapshotOf(bookingId)).toEqual({ name: service.name, durationMinutes: 60, priceCzk: 700 });

    // Act: the owner edits the service (name, 90 minutes, 900 CZK), then the same request again
    const editedName = uniqueName('QA masáž upravená');
    await testServices.edit(service.id, { name: editedName, durationMinutes: 90, priceCzk: 900 });
    const repeated = await captured.send(request);

    // Assert: the original booking with the original service name, not the new one; nothing new is stored
    expect(repeated.ok).toBe(true);
    for (const marker of savedMarkers(summary)) expect(repeated.text).toContain(marker);
    expect(repeated.text).not.toContain(editedName);
    expect(repeated.text).not.toContain('"status":"error"');
    const afterRepeat = await testBookings.findByCustomerName(clientName);
    expect(afterRepeat).toHaveLength(1);
    expect(afterRepeat[0].id).toBe(bookingId);
    expect(await testBookings.serviceSnapshotOf(bookingId)).toEqual({ name: service.name, durationMinutes: 60, priceCzk: 700 });
  },
);

// TC-05-39
// US-05/AK19: Když klient odešle tentýž formulář znovu poté, co majitelka mezitím službu vypnula nebo upravila, pak se vrátí původně
// uložená rezervace (s názvem služby z doby vzniku) a nevytvoří se nová. (zdroj: R-15/AK3)
// Tady část o vypnuté službě.
test(
  'the same form sent again after the service was switched off returns the original booking and a new form for it is refused',
  { tag: ['@US-05', '@US-05/AK19', '@R-15/AK3', '@TC-05-39'] },
  async ({ page, request, extraHTTPHeaders, testServices, testBookings }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();
    const clientAddress = clientAddressOf(extraHTTPHeaders);

    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer('U nás', service.name, day.iso);
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, phone);
    const sentRequest = await booking.submitCapturingRequest();
    await expect(booking.confirmationHeading).toBeVisible();
    const captured = await CapturedSubmission.of(sentRequest, clientAddress);
    const shown = await booking.confirmationSummary();
    expect(shown.service).toBe(service.name);
    const stored = await testBookings.findByCustomerName(clientName);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ serviceName: service.name, customerName: clientName, customerPhone: phone });
    const bookingId = stored[0].id;
    const summary = summaryOfStored(stored[0], shown.when, day);

    const firstAnswer = await answerTextOf(sentRequest);
    for (const marker of savedMarkers(summary)) {
      expect(firstAnswer, `BLOKOVÁNO: the first answer does not carry ${marker}`).toContain(asReadFromBrowser(marker));
    }

    // Act: the owner switches the service off, then the same request again
    await testServices.deactivate(service.id);
    const repeated = await captured.send(request);

    // Assert: the original booking is returned
    expect(repeated.ok).toBe(true);
    for (const marker of savedMarkers(summary)) expect(repeated.text).toContain(marker);
    expect(repeated.text).not.toContain('"status":"error"');

    // Cause check: a new form (new formToken, new valid solution) for the switched off service is refused
    const newForm = await captured.withFields({ formToken: randomUUID(), altcha: await solvedAltcha(request) }).send(request);
    expect(newForm.text, 'BLOKOVÁNO: the refusal carries no "code"').toContain('"code":"');
    for (const marker of refusedMarkers('SERVICE_NOT_FOUND')) expect(newForm.text).toContain(marker);
    expect(newForm.text).not.toContain('"status":"saved"');

    // Assert: still the one original booking, nothing else for this phone
    const afterRepeat = await testBookings.findByCustomerName(clientName);
    expect(afterRepeat).toHaveLength(1);
    expect(afterRepeat[0].id).toBe(bookingId);
    expect(afterRepeat[0].serviceName).toBe(service.name);
    expect(await testBookings.findByPhone(phone)).toHaveLength(1);
  },
);
