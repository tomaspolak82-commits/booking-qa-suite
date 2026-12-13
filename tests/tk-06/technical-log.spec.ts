// TK-06 AK23: an unexpected error of the server leaves one record in the technical log (the error output of the server) with
// only the allowed fields: the code of the event, the operation and a random ID.
// Test case: docs/test-cases/TK-06-uloziste-auditu-a-technicky-log.md (TC-06-87).
// TC-06-86 (AK22, a check of the source code of the function that writes the log) has the layer "kód" and is not here.
import { randomUUID } from 'node:crypto';
import { TEST_SERVICE } from '../../data/booking-data';
import { ALLOWED_LOG_FIELDS, FORCED_AUDIT_FAILURE_TEXT } from '../../data/tk06';
import { bookInBrowser } from '../../pages/booking-capture';
import { BookingPage } from '../../pages/booking-page';
import { solvedAltcha } from '../../support/altcha';
import { clientAddressOf } from '../../support/audit';
import { newClient } from '../../support/clients';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { refusedMarkers } from '../../support/replay';
import { uniqueName } from '../../support/services';
import { personalValuesIn, phoneForms } from '../../support/tk06-audit';
import { readServerLog, serverLogEnd } from '../../support/tk06-database';
import { expect, test } from '../../support/tk06-fixtures';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// TC-06-87
// TK-06/AK23: Když operace skončí neočekávanou chybou serveru, pak v technickém logu vznikne záznam jen s povolenými poli (kód události, operace, náhodné ID). (zdroj: L-2)
test(
  'an unexpected error of the server leaves one record in the technical log with only the allowed fields',
  { tag: ['@TK-06', '@TK-06/AK23', '@L-2', '@TC-06-87'] },
  async ({ page, request, extraHTTPHeaders, db, serverLogUrl, testServices, testBookings, auditTrail, auditFailure, entityFailure }) => {
    // Arrange: a service, a request of a booking captured from a first booking of another client (its copy is what the test sends)
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const day = firstOpenDayFromDayAfterTomorrow();
    await requireEmptyDays(db, [day.iso]);
    const first = newClient(testBookings);
    const client = newClient(testBookings);
    await new BookingPage(page).open();
    const { captured } = await bookInBrowser(page, {
      serviceName: service.name,
      isoDay: day.iso,
      time: '09:00',
      client: first,
      clientAddress: clientAddressOf(extraHTTPHeaders),
    });

    // Step 1: the audit write of the booking of this client fails (proved independently), and the end of the technical log is noted
    await auditFailure.arm('booking.created', client.name);
    await entityFailure.proveBookingRuleFires(service, client.name);
    const mark = await auditTrail.mark();
    const logFrom = await serverLogEnd(serverLogUrl);

    // Steps 2 and 3: a valid booking of the client at another time is sent as a copy of the captured request; the answer of the server
    const copy = captured.withFields({ name: client.name, phone: client.phone, time: '10:00', formToken: randomUUID(), altcha: await solvedAltcha(request) });
    const answer = await copy.send(request);
    expect(answer.status).toBe(200);
    for (const marker of refusedMarkers('UNEXPECTED')) expect(answer.text).toContain(marker);
    expect(answer.text).not.toContain(FORCED_AUDIT_FAILURE_TEXT);
    expect(answer.text).not.toContain('booking.created');

    // Assert: nothing was saved, neither the booking nor an audit record
    expect(await testBookings.findByCustomerName(client.name)).toHaveLength(0);
    expect(await testBookings.findByPhone(client.phone)).toHaveLength(0);
    expect(await auditTrail.after(mark)).toEqual([]);

    // Step 4: the lines written since step 1 hold exactly one record of this error, and in no line is the name, the phone or the message of the database
    const log = await readServerLog(serverLogUrl, logFrom);
    const records = log.lines.filter((line) => line.text.includes('"event":"OPERATION_FAILED"') && line.text.includes('"operation":"bookings.create"'));
    expect(records, `lines: ${JSON.stringify(log.lines.map((line) => line.text))}`).toHaveLength(1);
    for (const line of log.lines) {
      expect(personalValuesIn(line.text, [client.name, ...phoneForms(client.phone), FORCED_AUDIT_FAILURE_TEXT]), line.text).toEqual([]);
    }

    // Step 5: the cause is removed
    await auditFailure.disarm();

    // Assert last: the record has only the three allowed fields, the ID is a random UUID (the application also writes "level" and "dbCode":
    // this check fails on that, a deviation of the application from the specification L-2/AK1 that Tomáš decides, docs/decisions.md)
    const record = JSON.parse(records[0].text) as Record<string, unknown>;
    expect(String(record.id)).toMatch(UUID);
    expect(Object.keys(record).sort()).toEqual([...ALLOWED_LOG_FIELDS]);
  },
);
