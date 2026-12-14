// TK-04 AK6 and AK7: requests for neighbouring times that reach the server at the same moment keep the pause between two massages. With
// the travel pause of 30 minutes and no gap between the times (or a gap shorter than the pause) only one of the bookings is saved, and
// the one that reached the insert first; with a gap that is allowed both are saved. The database does not help here (the bookings do not
// overlap), only the check of the application under the lock of writes. The order is made by the test: it holds the lock of the table of
// bookings against inserts, so the first request waits at the insert and the second behind it for the lock of writes. Test cases:
// docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md (TC-04-70, TC-04-71, TC-04-72, TC-04-79, TC-04-80).
import { TEST_SERVICE } from '../../data/booking-data';
import { HOME_ADDRESS, SAMPLE_TIME, SERVICE_C } from '../../data/tk04';
import { captureForm } from '../../pages/tk04-capture';
import { expect, judge, prepareSubmissionDay, test } from '../../support/tk04-fixtures';

// TC-04-70
// TK-04/AK6: Když se při pauze na přesun 30 minut odešle současně rezervace u klienta 9:00–10:00 a rezervace u nás 10:00–11:00 (mezera 0 minut),
// pak se uloží právě jedna z nich. (zdroj: R-01/AK8) Tady první přijde u klienta.
test(
  'a booking at the client 9:00 to 10:00 and one at the studio 10:00 to 11:00 sent at once: the first to arrive is saved',
  { tag: ['@TK-04', '@TK-04/AK6', '@R-01/AK8', '@TC-04-70', '@core'] },
  async ({ page, db, race, extraHTTPHeaders, serverClock, testServices, testSettings, testBookings }) => {
    // Arrange: travel pause 30, pause at the studio 0, day D open 9:00 to 17:00 and empty, own service "A", the clock of the server
    const { day, services } = await prepareSubmissionDay({ db, serverClock, testServices, testSettings }, { a: TEST_SERVICE });
    const serviceA = services.a;

    // Step 1: the browser goes through the form "U vás doma" for 9:00; the request is cancelled, nothing is saved
    const { form, browserClientName } = await captureForm(
      page,
      { testBookings, extraHTTPHeaders },
      { place: 'U vás doma (přijedeme za vámi)', serviceName: serviceA.name, isoDay: day.iso, time: '09:00', address: HOME_ADDRESS },
    );
    expect(await testBookings.namesStored([browserClientName])).toEqual([]);

    // Step 2: the sample save at 15:00
    await race.sample(form, { label: 'sample', time: SAMPLE_TIME, service: serviceA });

    // Steps 3 to 7: K1 at the client's home at 9:00 goes first, K2 at the studio at 10:00 behind it
    const k1 = await race.plan(form, { label: 'K1', time: '09:00', service: serviceA });
    const k2 = await race.plan(form, { label: 'K2', time: '10:00', service: serviceA, location: 'studio' });
    const outcomes = await race.inOrder(k1, k2);

    // The answers: K1 saved with its own values, K2 refused as a taken time
    const { saved, refused } = judge([k1, k2], outcomes);
    expect(saved.map((one) => one.label)).toEqual(['K1']);
    expect(refused.map((one) => one.label)).toEqual(['K2']);

    // Step 8: one row of the two names, K1 at the client's home 9:00 to 10:00; the name K2 is not in the table
    const rows = await race.rowsOf([k1, k2]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      customerName: k1.name,
      status: 'pending',
      location: 'client_home',
      customerAddress: HOME_ADDRESS,
      startsOnDay: day.iso,
      startsAtTime: '09:00',
      endsAtTime: '10:00',
    });
  },
);

// TC-04-71
// TK-04/AK6: Když se při pauze na přesun 30 minut odešle současně rezervace u klienta 9:00–10:00 a rezervace u nás 10:00–11:00 (mezera 0 minut),
// pak se uloží právě jedna z nich. (zdroj: R-01/AK8) Tady kontrola příčiny: mezera přesně 30 minut je dost, uloží se obě.
test(
  'a booking at the client 9:00 to 10:00 and one at the studio 10:30 to 11:30 sent at once: both are saved',
  { tag: ['@TK-04', '@TK-04/AK6', '@R-01/AK8', '@TC-04-71'] },
  async ({ page, db, race, extraHTTPHeaders, serverClock, testServices, testSettings, testBookings }) => {
    // Arrange: travel pause 30, pause at the studio 0, day D open 9:00 to 17:00 and empty, own service "A", the clock of the server
    const { day, services } = await prepareSubmissionDay({ db, serverClock, testServices, testSettings }, { a: TEST_SERVICE });
    const serviceA = services.a;

    // Steps 1 and 2: the browser goes through the form "U vás doma" for 9:00 (cancelled); the sample save at 15:00
    const { form, browserClientName } = await captureForm(
      page,
      { testBookings, extraHTTPHeaders },
      { place: 'U vás doma (přijedeme za vámi)', serviceName: serviceA.name, isoDay: day.iso, time: '09:00', address: HOME_ADDRESS },
    );
    expect(await testBookings.namesStored([browserClientName])).toEqual([]);
    await race.sample(form, { label: 'sample', time: SAMPLE_TIME, service: serviceA });

    // Steps 3 to 5: K1 at the client's home at 9:00 and K2 at the studio at 10:30, sent together
    const k1 = await race.plan(form, { label: 'K1', time: '09:00', service: serviceA });
    const k2 = await race.plan(form, { label: 'K2', time: '10:30', service: serviceA, location: 'studio' });
    const outcomes = await race.together([k1, k2]);

    // The answers: both saved with the values of their own requests
    const { saved, refused } = judge([k1, k2], outcomes);
    expect(saved.map((one) => one.label)).toEqual(['K1', 'K2']);
    expect(refused).toEqual([]);

    // Step 6: two rows, K1 at the client's home 9:00 to 10:00 and K2 at the studio 10:30 to 11:30, both pending
    const rows = await race.rowsOf([k1, k2]);
    expect(rows).toHaveLength(2);
    expect(rows.find((row) => row.customerName === k1.name)).toMatchObject({
      status: 'pending',
      location: 'client_home',
      customerAddress: HOME_ADDRESS,
      startsAtTime: '09:00',
      endsAtTime: '10:00',
    });
    expect(rows.find((row) => row.customerName === k2.name)).toMatchObject({ status: 'pending', location: 'studio', customerAddress: null, startsAtTime: '10:30', endsAtTime: '11:30' });
  },
);

// TC-04-72
// TK-04/AK7: Když se při pauze u nás 0 minut odešle současně rezervace u nás 9:00–10:00 a rezervace u nás 10:00–11:00, pak se uloží obě
// (kontrolní případ: mezera 0 je dovolená, souběh ji nezakáže). (zdroj: R-01/AK8)
test(
  'two bookings at the studio, 9:00 to 10:00 and 10:00 to 11:00, sent at once with no pause at the studio: both are saved',
  { tag: ['@TK-04', '@TK-04/AK7', '@R-01/AK8', '@TC-04-72'] },
  async ({ page, db, race, extraHTTPHeaders, serverClock, testServices, testSettings, testBookings }) => {
    // Arrange: travel pause 30, pause at the studio 0, day D open 9:00 to 17:00 and empty, own service "A", the clock of the server
    const { day, services } = await prepareSubmissionDay({ db, serverClock, testServices, testSettings }, { a: TEST_SERVICE });
    const serviceA = services.a;

    // Steps 1 and 2: the browser goes through the form "U nás" for 9:00 (cancelled); the sample save at 15:00
    const { form, browserClientName } = await captureForm(page, { testBookings, extraHTTPHeaders }, { place: 'U nás', serviceName: serviceA.name, isoDay: day.iso, time: '09:00' });
    expect(await testBookings.namesStored([browserClientName])).toEqual([]);
    await race.sample(form, { label: 'sample', time: SAMPLE_TIME, service: serviceA });

    // Steps 3 to 5: K1 at 9:00 and K2 at 10:00, both at the studio, sent together
    const k1 = await race.plan(form, { label: 'K1', time: '09:00', service: serviceA });
    const k2 = await race.plan(form, { label: 'K2', time: '10:00', service: serviceA });
    const outcomes = await race.together([k1, k2]);

    // The answers: both saved with the values of their own requests, no refusal
    const { saved, refused } = judge([k1, k2], outcomes);
    expect(saved.map((one) => one.label)).toEqual(['K1', 'K2']);
    expect(refused).toEqual([]);

    // Step 6: two rows at the studio, K1 9:00 to 10:00 and K2 10:00 to 11:00, both pending
    const rows = await race.rowsOf([k1, k2]);
    expect(rows).toHaveLength(2);
    expect(rows.find((row) => row.customerName === k1.name)).toMatchObject({ status: 'pending', location: 'studio', startsAtTime: '09:00', endsAtTime: '10:00' });
    expect(rows.find((row) => row.customerName === k2.name)).toMatchObject({ status: 'pending', location: 'studio', startsAtTime: '10:00', endsAtTime: '11:00' });
  },
);

// TC-04-79
// TK-04/AK6: Když se při pauze na přesun 30 minut odešle současně rezervace u klienta 9:00–10:00 a rezervace u nás 10:00–11:00 (mezera 0 minut),
// pak se uloží právě jedna z nich. (zdroj: R-01/AK8) Tady první přijde u nás: kontrola mezery platí v obou směrech.
test(
  'a booking at the studio 10:00 to 11:00 and one at the client 9:00 to 10:00 sent at once: the first to arrive is saved',
  { tag: ['@TK-04', '@TK-04/AK6', '@R-01/AK8', '@TC-04-79'] },
  async ({ page, db, race, extraHTTPHeaders, serverClock, testServices, testSettings, testBookings }) => {
    // Arrange: travel pause 30, pause at the studio 0, day D open 9:00 to 17:00 and empty, own service "A", the clock of the server
    const { day, services } = await prepareSubmissionDay({ db, serverClock, testServices, testSettings }, { a: TEST_SERVICE });
    const serviceA = services.a;

    // Steps 1 and 2: the browser goes through the form "U vás doma" for 9:00 (cancelled); the sample save at 15:00
    const { form, browserClientName } = await captureForm(
      page,
      { testBookings, extraHTTPHeaders },
      { place: 'U vás doma (přijedeme za vámi)', serviceName: serviceA.name, isoDay: day.iso, time: '09:00', address: HOME_ADDRESS },
    );
    expect(await testBookings.namesStored([browserClientName])).toEqual([]);
    await race.sample(form, { label: 'sample', time: SAMPLE_TIME, service: serviceA });

    // Steps 3 to 7: K1 at the client's home at 9:00, K2 at the studio at 10:00; K2 goes first, K1 behind it
    const k1 = await race.plan(form, { label: 'K1', time: '09:00', service: serviceA });
    const k2 = await race.plan(form, { label: 'K2', time: '10:00', service: serviceA, location: 'studio' });
    const outcomes = await race.inOrder(k2, k1);

    // The answers: K2 saved with its own values, K1 refused as a taken time
    const { saved, refused } = judge([k2, k1], outcomes);
    expect(saved.map((one) => one.label)).toEqual(['K2']);
    expect(refused.map((one) => one.label)).toEqual(['K1']);

    // Step 8: one row of the two names, K2 at the studio 10:00 to 11:00; the name K1 is not in the table
    const rows = await race.rowsOf([k1, k2]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ customerName: k2.name, status: 'pending', location: 'studio', startsOnDay: day.iso, startsAtTime: '10:00', endsAtTime: '11:00' });
  },
);

// TC-04-80
// TK-04/AK6: Když se při pauze na přesun 30 minut odešle současně rezervace u klienta 9:00–10:00 a rezervace u nás 10:00–11:00 (mezera 0 minut),
// pak se uloží právě jedna z nich. (zdroj: R-01/AK8) Tady mezera 25 minut (služba „C“ 65 minut u klienta 9:00 až 10:05, u nás 10:30).
test(
  'a booking at the client 9:00 to 10:05 and one at the studio 10:30 sent at once, a gap of 25 minutes: the first to arrive is saved',
  { tag: ['@TK-04', '@TK-04/AK6', '@R-01/AK8', '@TC-04-80'] },
  async ({ page, db, race, extraHTTPHeaders, serverClock, testServices, testSettings, testBookings }) => {
    // Arrange: travel pause 30, pause at the studio 0, day D open 9:00 to 17:00 and empty, services "A" (60 minutes) and "C" (65 minutes)
    const { day, services } = await prepareSubmissionDay({ db, serverClock, testServices, testSettings }, { a: TEST_SERVICE, c: SERVICE_C });
    const { a: serviceA, c: serviceC } = services;

    // Steps 1 and 2: the browser goes through the form "U vás doma" for service "C" at 9:00 (cancelled); the sample save at 15:00
    const { form, browserClientName } = await captureForm(
      page,
      { testBookings, extraHTTPHeaders },
      { place: 'U vás doma (přijedeme za vámi)', serviceName: serviceC.name, isoDay: day.iso, time: '09:00', address: HOME_ADDRESS },
    );
    expect(await testBookings.namesStored([browserClientName])).toEqual([]);
    await race.sample(form, { label: 'sample', time: SAMPLE_TIME, service: serviceC });

    // Steps 3 to 7: K1 is service "C" at the client's home at 9:00 and goes first, K2 is service "A" at the studio at 10:30
    const k1 = await race.plan(form, { label: 'K1', time: '09:00', service: serviceC });
    const k2 = await race.plan(form, { label: 'K2', time: '10:30', service: serviceA, location: 'studio' });
    const outcomes = await race.inOrder(k1, k2);

    // The answers: K1 saved with its own values, K2 refused as a taken time (the gap of 25 minutes is shorter than the pause of 30)
    const { saved, refused } = judge([k1, k2], outcomes);
    expect(saved.map((one) => one.label)).toEqual(['K1']);
    expect(refused.map((one) => one.label)).toEqual(['K2']);

    // Step 8: one row of the two names, K1 at the client's home 9:00 to 10:05; the name K2 is not in the table
    const rows = await race.rowsOf([k1, k2]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      customerName: k1.name,
      status: 'pending',
      location: 'client_home',
      customerAddress: HOME_ADDRESS,
      startsOnDay: day.iso,
      startsAtTime: '09:00',
      endsAtTime: '10:05',
    });
  },
);
