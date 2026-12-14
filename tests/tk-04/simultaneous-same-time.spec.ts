// TK-04 AK4 and AK5: requests for the same time that reach the server at the same moment save exactly one booking, whatever the place and
// the service are, and the other ones are refused as a taken time. The overlap is made by the test: the first send runs in the browser
// (the real check against robots) and is cancelled before it reaches the server, its request is copied; the copies are sent while the
// test holds the lock of writes of bookings, and the lock is let go when at least two transactions of the server wait for it. Which
// request wins is not assumed. Test cases: docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md (TC-04-67 to TC-04-69).
import { TEST_SERVICE } from '../../data/booking-data';
import { HOME_ADDRESS, MANY_REQUESTS, SAMPLE_TIME, SERVICE_B, STUDIO_SAMPLE_TIME_B } from '../../data/tk04';
import { captureForm } from '../../pages/tk04-capture';
import { idsStartingAt } from '../../support/tk04-db';
import { expect, judge, prepareSubmissionDay, test } from '../../support/tk04-fixtures';

// The expected end "HH:MM" of a booking: the start plus the duration of the service the request sent (computed here, not read from the app).
function endAfter(start: string, durationMinutes: number): string {
  const [hours, minutes] = start.split(':').map(Number);
  const total = hours * 60 + minutes + durationMinutes;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

// TC-04-67
// TK-04/AK4: Když dva klienti odešlou současně rezervaci na stejný čas (každý s vlastním řešením ALTCHA, jiným telefonem a formToken), pak se
// uloží právě jedna rezervace a druhé odeslání se odmítne (rezervace se neuloží). (zdroj: R-01/AK7)
test(
  'two clients sending the same time at once: exactly one booking is saved and the other send is refused',
  { tag: ['@TK-04', '@TK-04/AK4', '@R-01/AK7', '@TC-04-67'] },
  async ({ page, db, race, extraHTTPHeaders, serverClock, testServices, testSettings, testBookings, testAudit }) => {
    // Arrange: the default rules, day D open 9:00 to 17:00 and empty, own service "A", the clock of the server at today 12:00
    const { day, services } = await prepareSubmissionDay({ db, serverClock, testServices, testSettings }, { a: TEST_SERVICE });
    const serviceA = services.a;

    // Step 1: the browser goes through the form for 10:00 at the studio as far as the click; the request is cancelled, nothing is saved
    const { form, browserClientName } = await captureForm(page, { testBookings, extraHTTPHeaders }, { place: 'U nás', serviceName: serviceA.name, isoDay: day.iso, time: '10:00' });
    expect(await testBookings.namesStored([browserClientName])).toEqual([]);

    // Step 2: the sample save at 15:00 shows the shape of a saved answer before it is used for a verdict
    await race.sample(form, { label: 'sample', time: SAMPLE_TIME, service: serviceA });

    // Steps 3 to 5: two clients, each with a name, a phone, a form number and a solution of their own, both for 10:00, sent together
    const auditBefore = await testAudit.bookingCreatedCount();
    const k1 = await race.plan(form, { label: 'K1', time: '10:00', service: serviceA });
    const k2 = await race.plan(form, { label: 'K2', time: '10:00', service: serviceA });
    const outcomes = await race.together([k1, k2]);

    // The answers: exactly one saved with the values of its own request, exactly one refused as a taken time
    const { saved, refused } = judge([k1, k2], outcomes);
    expect(saved).toHaveLength(1);
    expect(refused).toHaveLength(1);

    // Step 6: one row of the two names, the one the answer reported as saved; one open booking at 10:00; one audit record of its creation
    const rows = await race.rowsOf([k1, k2]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      customerName: saved[0].name,
      customerPhone: saved[0].phone,
      status: 'pending',
      location: 'studio',
      startsOnDay: day.iso,
      startsAtTime: '10:00',
      endsAtTime: endAfter('10:00', serviceA.durationMinutes),
    });
    expect(await testBookings.countOpenStartingAt(day.iso, '10:00')).toBe(1);
    expect(await testAudit.bookingCreatedFor(rows[0].id)).toBe(1);
    expect(await testAudit.bookingCreatedCount()).toBe(auditBefore + 1);
  },
);

// TC-04-68
// TK-04/AK4: Když dva klienti odešlou současně rezervaci na stejný čas (každý s vlastním řešením ALTCHA, jiným telefonem a formToken), pak se
// uloží právě jedna rezervace a druhé odeslání se odmítne (rezervace se neuloží). (zdroj: R-01/AK7)
// Tady každý požadavek s jiným místem a jinou službou: překryv nesmí záviset ani na jednom z nich.
test(
  'two clients sending the same start at once with another place and another service: exactly one booking is saved',
  { tag: ['@TK-04', '@TK-04/AK4', '@R-01/AK7', '@TC-04-68'] },
  async ({ page, db, race, extraHTTPHeaders, serverClock, testServices, testSettings, testBookings, testAudit }) => {
    // Arrange: services "A" (60 minutes) and "B" (90 minutes), day D open 9:00 to 17:00 and empty, the clock of the server
    const { day, services } = await prepareSubmissionDay({ db, serverClock, testServices, testSettings }, { a: TEST_SERVICE, b: SERVICE_B });
    const { a: serviceA, b: serviceB } = services;

    // Step 1: the browser goes through the form "U vás doma" for service "A" at 10:00; the request is cancelled, nothing is saved
    const { form, browserClientName } = await captureForm(
      page,
      { testBookings, extraHTTPHeaders },
      { place: 'U vás doma (přijedeme za vámi)', serviceName: serviceA.name, isoDay: day.iso, time: '10:00', address: HOME_ADDRESS },
    );
    expect(await testBookings.namesStored([browserClientName])).toEqual([]);

    // Steps 2 and 3: the sample saves (service "A" at the client's home at 15:00, service "B" at the studio at 13:00)
    await race.sample(form, { label: 'sample A', time: SAMPLE_TIME, service: serviceA });
    await race.sample(form, { label: 'sample B', time: STUDIO_SAMPLE_TIME_B, service: serviceB, location: 'studio' });

    // Steps 4 to 6: K1 is service "A" at the client's home, K2 service "B" at the studio, both at 10:00, sent together
    const auditBefore = await testAudit.bookingCreatedCount();
    const k1 = await race.plan(form, { label: 'K1', time: '10:00', service: serviceA });
    const k2 = await race.plan(form, { label: 'K2', time: '10:00', service: serviceB, location: 'studio' });
    const outcomes = await race.together([k1, k2]);

    // The answers: exactly one saved (the summary names the service of its own request), exactly one refused as a taken time
    const { saved, refused } = judge([k1, k2], outcomes);
    expect(saved).toHaveLength(1);
    expect(refused).toHaveLength(1);

    // Step 7: one row of the two names; its place, service and address are those of the request that was saved; one open booking at 10:00
    const rows = await race.rowsOf([k1, k2]);
    expect(rows).toHaveLength(1);
    const [stored] = await testBookings.findByCustomerName(saved[0].name);
    const atHome = saved[0] === k1;
    expect(stored).toMatchObject({
      customerName: saved[0].name,
      customerPhone: saved[0].phone,
      serviceName: saved[0].serviceName,
      status: 'pending',
      location: atHome ? 'client_home' : 'studio',
      customerAddress: atHome ? HOME_ADDRESS : null,
      startsOnDay: day.iso,
      startsAtTime: '10:00',
      endsAtTime: endAfter('10:00', (atHome ? serviceA : serviceB).durationMinutes),
    });
    expect(await testBookings.countOpenStartingAt(day.iso, '10:00')).toBe(1);
    expect(await testAudit.bookingCreatedFor(rows[0].id)).toBe(1);
    expect(await testAudit.bookingCreatedCount()).toBe(auditBefore + 1);
  },
);

// TC-04-69
// TK-04/AK5: Když se na stejný čas odešle současně 20 požadavků, pak se uloží právě jedna rezervace a v tabulce je právě jeden řádek pro
// tento čas. (zdroj: R-01/AK7)
test(
  'twenty requests for the same time at once save exactly one booking and leave one row for that time',
  { tag: ['@TK-04', '@TK-04/AK5', '@R-01/AK7', '@TC-04-69', '@core'] },
  async ({ page, db, race, extraHTTPHeaders, serverClock, testServices, testSettings, testBookings, testAudit }) => {
    // Arrange: the default rules, day D open 9:00 to 17:00 and empty, own service "A", the clock of the server
    const { day, services } = await prepareSubmissionDay({ db, serverClock, testServices, testSettings }, { a: TEST_SERVICE });
    const serviceA = services.a;

    // Step 1: the browser goes through the form for 10:00 at the studio as far as the click; the request is cancelled, nothing is saved
    const { form, browserClientName } = await captureForm(page, { testBookings, extraHTTPHeaders }, { place: 'U nás', serviceName: serviceA.name, isoDay: day.iso, time: '10:00' });
    expect(await testBookings.namesStored([browserClientName])).toEqual([]);

    // Step 2: the sample save at 15:00; the table has no row that starts at 10:00 of day D, in any state
    await race.sample(form, { label: 'sample', time: SAMPLE_TIME, service: serviceA });
    expect(await idsStartingAt(db, day.iso, '10:00')).toEqual([]);

    // Steps 3 to 7: twenty requests for 10:00, each with its own client; all written to the connection before the lock of writes is let
    // go, and none answered (checked inside), then the twenty answers
    const auditBefore = await testAudit.bookingCreatedCount();
    const requests = await Promise.all(Array.from({ length: MANY_REQUESTS }, (_, index) => race.plan(form, { label: `K${index + 1}`, time: '10:00', service: serviceA })));
    const outcomes = await race.togetherMany(requests);

    // The answers: twenty, exactly one saved with the values of its request, nineteen refused as a taken time
    expect(outcomes).toHaveLength(MANY_REQUESTS);
    const { saved, refused } = judge(requests, outcomes);
    expect(saved).toHaveLength(1);
    expect(refused).toHaveLength(MANY_REQUESTS - 1);

    // Step 8: one row of the twenty names, and it is the only row that starts at 10:00 of day D; one audit record of its creation
    const rows = await race.rowsOf(requests);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      customerName: saved[0].name,
      customerPhone: saved[0].phone,
      status: 'pending',
      startsOnDay: day.iso,
      startsAtTime: '10:00',
      endsAtTime: endAfter('10:00', serviceA.durationMinutes),
    });
    expect(await idsStartingAt(db, day.iso, '10:00')).toEqual([rows[0].id]);
    expect(await testAudit.bookingCreatedFor(rows[0].id)).toBe(1);
    expect(await testAudit.bookingCreatedCount()).toBe(auditBefore + 1);
  },
);
