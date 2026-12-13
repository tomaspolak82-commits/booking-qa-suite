// TK-02 AK14 and AK20 (booking): Když se odešle rezervace s hlavičkou Origin cizího webu, pak server odešle odmítnutí a rezervace se neuloží; s Origin
// vlastního webu a platnými údaji se provede. (zdroj: Z-3, Z-3/AK1)
// Test cases: docs/test-cases/TK-02-ochrana-formularu.md (TC-02-86, TC-02-87, TC-02-96).
// The day D is a day of the test's own (an open weekday from 40 days ahead with nothing on it, Tk02Records.days) instead of "the first open day
// from the day after tomorrow", so a foreign booking can not take its times. The service lasts 30 minutes and the copies take every third
// time of the offer (90 minutes apart), so none of them overlaps another, whatever the pause of the rules is.
import { randomUUID } from 'node:crypto';
import { FOREIGN_ORIGIN } from '../../data/tk02';
import { FormsClientBooking } from '../../pages/tk02-forms-client';
import { solvedAltcha } from '../../support/altcha';
import { clientAddressOf } from '../../support/audit';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { judgeControl, Probe, refusal } from '../../support/tk02-forms-judge';
import { expect, test } from '../../support/tk02-forms-fixtures';

const STEP_OF_TIMES = 3;

// TC-02-86
// TK-02/AK14: Když se odešle rezervace s hlavičkou Origin cizího webu (např. `https://evil.example`), pak server odešle odmítnutí a rezervace se neuloží.
test(
  'a booking sent with a foreign Origin is refused and not saved, and the same copy with the Origin of the site is saved',
  { tag: ['@TK-02', '@TK-02/AK14', '@Z-3', '@Z-3/AK1', '@TC-02-86'] },
  async ({ page, request, playwright, extraHTTPHeaders, records, tdb, botRows }, testInfo) => {
    // Arrange: an own service of 30 minutes and an own open day; the client V (sample) and the client C (the copy)
    const address = clientAddressOf(extraHTTPHeaders);
    const [day] = await records.days(1);
    const service = await records.service({ durationMinutes: 30 });
    const sampleClient = { name: uniqueName('QA Sprava vzor'), phone: uniquePhone() };
    const client = { name: uniqueName('QA Sprava cizi web'), phone: uniquePhone() };
    records.trackBookingName(sampleClient.name);
    records.trackBookingName(client.name);

    // Step 1: the client sends the booking V on the first time of the day D in the browser; the request is captured
    const flow = new FormsClientBooking(page, address);
    const times = await flow.showOffer(service.name, day);
    if (times.length <= STEP_OF_TIMES) throw new Error(`BLOKOVÁNO: the day ${day} offers only ${times.length} times, a second one 90 minutes later is missing`);
    const sample = await flow.send(times[0], sampleClient);
    expect(sample.answerText, 'the answer to the booking sent in the browser').toContain('"status":"saved"');

    // Step 2: a time that stays free after V; the rows of the client C and the counter of the address
    const time = times[STEP_OF_TIMES];
    expect(await tdb.bookingsNamed(client.name), 'bookings of the client C before').toEqual([]);
    const submissionsBefore = await tdb.submissions(address);

    // Step 3: the copy with other name, phone, time, form token, a new solution of the check against robots and a foreign Origin
    const altcha = await solvedAltcha(request);
    botRows.trackChallengeOf(altcha);
    const copy = sample.copy.withFields({ name: client.name, phone: client.phone, time, formToken: randomUUID(), altcha });
    const since = await tdb.databaseNow();
    const probe = new Probe(playwright, tdb);
    const sent = await probe.send(copy.withOrigin(FOREIGN_ORIGIN), async () => JSON.stringify({ bookings: await tdb.bookingsNamed(client.name), submissions: await tdb.submissions(address) }));

    // Step 4: the answer is a refusal; no booking of C, the counter of the address and the audit log are as before
    const verdict = refusal(sent, { shape: 'with state', frameworkAllowed: true });
    expect(verdict.problems, 'the booking with a foreign Origin').toEqual([]);
    await testInfo.attach('refused-by', { body: String(verdict.layer), contentType: 'text/plain' });
    expect(await tdb.bookingsNamed(client.name), 'bookings of the client C after the refusal').toEqual([]);
    expect(await tdb.submissions(address), 'the counter of the address after the refusal').toBe(submissionsBefore);
    expect(await tdb.auditSince('booking.created', since), 'rows booking.created since just before step 3').toBe(0);

    // Step 5 (control): the same copy (the same solution) with the Origin of the site is saved
    const reply = await copy.withOrigin(copy.ownOrigin).send(playwright);
    expect(judgeControl(reply, { kind: 'saved' }), 'the same copy with the Origin of the site').toEqual([]);
    const saved = await tdb.bookingsNamed(client.name);
    expect(saved, 'bookings of the client C after the control').toHaveLength(1);
    expect(saved[0].status).toBe('pending');
  },
);

// TC-02-87
// TK-02/AK14: Když se odešle rezervace s hlavičkou Origin cizího webu (např. `https://evil.example`), pak server odešle odmítnutí a rezervace se neuloží.
test(
  'bookings sent with Origins that only look like the site are refused, and each of them with the Origin of the site is saved',
  { tag: ['@TK-02', '@TK-02/AK14', '@Z-3', '@Z-3/AK1', '@TC-02-87'] },
  async ({ page, request, playwright, extraHTTPHeaders, records, tdb, botRows }, testInfo) => {
    // Arrange: as in TC-02-86; four copies, each with its own client, time and solution
    const address = clientAddressOf(extraHTTPHeaders);
    const [day] = await records.days(1);
    const service = await records.service({ durationMinutes: 30 });
    const sampleClient = { name: uniqueName('QA Sprava vzor'), phone: uniquePhone() };
    records.trackBookingName(sampleClient.name);
    const flow = new FormsClientBooking(page, address);
    const times = await flow.showOffer(service.name, day);
    if (times.length <= STEP_OF_TIMES * 4) throw new Error(`BLOKOVÁNO: the day ${day} offers only ${times.length} times, five bookings 90 minutes apart do not fit`);

    // Step 1: the sample from the browser
    const sample = await flow.send(times[0], sampleClient);
    expect(sample.answerText, 'the answer to the booking sent in the browser').toContain('"status":"saved"');
    const port = Number(new URL(sample.copy.ownOrigin).port);
    const origins = [
      { label: '(a) the same machine, another port', origin: `http://127.0.0.1:${port + 1}` },
      { label: '(b) http://localhost and the same port', origin: `http://localhost:${port}` },
      { label: '(c) the own address as the start of a foreign one', origin: `http://127.0.0.1.evil.example:${port}` },
      { label: '(d) https://evil.example:443', origin: 'https://evil.example:443' },
    ];

    // Steps 2 to 4: for every Origin a copy of its own is sent with the foreign Origin and then, as a control, with the Origin of the site
    const probe = new Probe(playwright, tdb);
    const layers: string[] = [];
    for (const [index, item] of origins.entries()) {
      const client = { name: uniqueName('QA Sprava podobny web'), phone: uniquePhone() };
      records.trackBookingName(client.name);
      const altcha = await solvedAltcha(request);
      botRows.trackChallengeOf(altcha);
      const copy = sample.copy.withFields({
        name: client.name,
        phone: client.phone,
        time: times[STEP_OF_TIMES * (index + 1)],
        formToken: randomUUID(),
        altcha,
      });
      const submissionsBefore = await tdb.submissions(address);
      const sent = await probe.send(copy.withOrigin(item.origin), async () => JSON.stringify({ bookings: await tdb.bookingsNamed(client.name), submissions: await tdb.submissions(address) }));
      const verdict = refusal(sent, { shape: 'with state', frameworkAllowed: true });
      expect(verdict.problems, `the booking with the Origin ${item.label}`).toEqual([]);
      expect(await tdb.bookingsNamed(client.name), `bookings of its client after the Origin ${item.label}`).toEqual([]);
      expect(await tdb.submissions(address), `the counter of the address after the Origin ${item.label}`).toBe(submissionsBefore);
      layers.push(`${item.label}: ${verdict.layer}`);

      const reply = await copy.withOrigin(copy.ownOrigin).send(playwright);
      expect(judgeControl(reply, { kind: 'saved' }), `the same copy with the Origin of the site (${item.label})`).toEqual([]);
      const saved = await tdb.bookingsNamed(client.name);
      expect(saved, `bookings of its client after the control (${item.label})`).toHaveLength(1);
      expect(saved[0].status).toBe('pending');
    }
    await testInfo.attach('refused-by', { body: layers.join('\n'), contentType: 'text/plain' });
  },
);

// TC-02-96
// TK-02/AK20: Když se odeslání pošle s hlavičkou Origin vlastního webu a platnými údaji, pak se provede (kontrolní případ, že ochrana nebrání běžnému použití).
test(
  'a booking sent with the Origin of the site is saved, from the browser and as a copy from outside the browser',
  { tag: ['@TK-02', '@TK-02/AK20', '@Z-3', '@Z-3/AK1', '@TC-02-96'] },
  async ({ page, request, playwright, extraHTTPHeaders, records, tdb, botRows }) => {
    // Arrange: an own service and day; the clients A (browser) and B (copy) with different phones
    const address = clientAddressOf(extraHTTPHeaders);
    const [day] = await records.days(1);
    const service = await records.service({ durationMinutes: 30 });
    const clientA = { name: uniqueName('QA Sprava klient A'), phone: uniquePhone() };
    const clientB = { name: uniqueName('QA Sprava klient B'), phone: uniquePhone() };
    records.trackBookingName(clientA.name);
    records.trackBookingName(clientB.name);
    const submissionsBefore = await tdb.submissions(address);

    // Step 1: the client sends the form in the browser (the confirmation "Děkujeme, rezervaci jsme přijali" is awaited in the page object)
    const flow = new FormsClientBooking(page, address);
    const times = await flow.showOffer(service.name, day);
    if (times.length <= STEP_OF_TIMES) throw new Error(`BLOKOVÁNO: the day ${day} offers only ${times.length} times, a second one 90 minutes later is missing`);
    const browser = await flow.send(times[0], clientA);

    // Step 2: the copy for the client B on the second time, with a new form token, a new solution and the Origin of the site
    const altcha = await solvedAltcha(request);
    botRows.trackChallengeOf(altcha);
    const copy = browser.copy.withFields({ name: clientB.name, phone: clientB.phone, time: times[STEP_OF_TIMES], formToken: randomUUID(), altcha });
    const reply = await copy.withOrigin(copy.ownOrigin).send(playwright);

    // Step 3 (assert): both answers are "saved" and both bookings are pending
    expect(browser.answerText, 'the answer to the sending in the browser').toContain('"status":"saved"');
    expect(judgeControl(reply, { kind: 'saved' }), 'the answer to the copy').toEqual([]);
    expect(reply.text, 'the answer to the copy names its client').toContain(clientB.name);
    const savedA = await tdb.bookingsNamed(clientA.name);
    const savedB = await tdb.bookingsNamed(clientB.name);
    expect(savedA, 'bookings of A').toHaveLength(1);
    expect(savedB, 'bookings of B').toHaveLength(1);
    expect(savedA[0].status).toBe('pending');
    expect(savedB[0].status).toBe('pending');
    expect(await tdb.submissions(address), 'the counter of the address').toBe(submissionsBefore + 2);
  },
);
