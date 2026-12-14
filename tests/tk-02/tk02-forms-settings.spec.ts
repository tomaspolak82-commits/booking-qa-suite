// TK-02 AK10 (settings): Když se operace z AK6 pošle s hlavičkou Origin cizího webu, pak server vrátí chybu a nic se nezmění, i když je cookie platná.
// (zdroj: M-7/AK3, Z-3/AK1)
// Test cases: docs/test-cases/TK-02-ochrana-formularu.md (TC-02-82, TC-02-83).
import { FOREIGN_ORIGIN } from '../../data/tk02';
import { FormsCapture } from '../../pages/tk02-forms-capture';
import { clientAddressOf } from '../../support/audit';
import { signInOwner } from '../../support/overview-session';
import { uniquePhone } from '../../support/phones';
import { columnOf, judgeControl, Probe, refusal } from '../../support/tk02-forms-judge';
import { expect, test } from '../../support/tk02-forms-fixtures';

// TC-02-82
// TK-02/AK10: Když se operace z AK6 pošle s hlavičkou Origin cizího webu, pak server vrátí chybu a nic se nezmění, i když je cookie platná.
test(
  'saving the schedule, the rules and the contact with a foreign Origin changes nothing, though the cookie is valid',
  { tag: ['@TK-02', '@TK-02/AK10', '@M-7/AK3', '@Z-3/AK1', '@TC-02-82'] },
  async ({ page, context, playwright, extraHTTPHeaders, ownerPassword, testOwner, tdb, globals }, testInfo) => {
    // Arrange: the schedule, the rules and the contact are put back after the test (fixture globals)
    void globals;
    const monday = await tdb.weekdayRow(1);
    if (monday.closed || monday.opensAt === '08:00') throw new Error(`BLOKOVÁNO: Monday is closed or already 08:00 to 12:00 (${JSON.stringify(monday)}), the copy would not be distinguishable`);
    // The control saves the schedule only when no unfinished booking lies outside the new hours (docs, "Kontrolní uložení rozvrhu")
    if ((await tdb.bookingsOutsideNewHours(1, '08:00', '12:00')) > 0) throw new Error('BLOKOVÁNO: rezervace mimo nové hodiny rozvrhu');
    await signInOwner(page, ownerPassword, testOwner);

    // Step 1: the schedule (7 rows), the rules and the contact
    const scheduleBefore = await tdb.schedule();
    const rulesBefore = await tdb.rules();
    const contactBefore = await tdb.contact();
    expect(JSON.parse(scheduleBefore), 'the schedule has seven rows').toHaveLength(7);
    if (columnOf(rulesBefore, 'slot_interval_minutes') === '15' || columnOf(rulesBefore, 'travel_pause_minutes') === '35') {
      throw new Error('BLOKOVÁNO: the rules already have the values of the copy (interval 15, travel pause 35), the copy would not be distinguishable');
    }

    // Step 2: the owner saves the three settings unchanged in the browser; the requests are captured
    const capture = new FormsCapture(context, clientAddressOf(extraHTTPHeaders));
    const schedule = await capture.scheduleSave();
    const rules = await capture.rulesSave();
    const contact = await capture.contactSave();

    // Step 3: the copies with new values: Monday 08:00 to 12:00, the step of 15 minutes, an invented phone
    const phone = uniquePhone();
    const steps = [
      { label: 'the schedule', copy: schedule.withFields({ 'opensAt-1': '08:00', 'closesAt-1': '12:00' }), target: () => tdb.schedule(), before: scheduleBefore },
      { label: 'the rules', copy: rules.withFields({ slotIntervalMinutes: '15', travelPauseMinutes: '35' }), target: () => tdb.rules(), before: rulesBefore },
      { label: 'the contact', copy: contact.withFields({ phone }), target: () => tdb.contact(), before: contactBefore },
    ];
    const probe = new Probe(playwright, tdb);
    const layers: string[] = [];
    for (const step of steps) {
      const sent = await probe.send(step.copy.withOrigin(FOREIGN_ORIGIN), step.target);
      const verdict = refusal(sent, { shape: 'with state', frameworkAllowed: true });
      expect(verdict.problems, `${step.label} with a foreign Origin`).toEqual([]);
      expect(sent.after, `${step.label} after the request`).toBe(step.before);
      layers.push(`${step.label}: ${verdict.layer}`);
    }
    await testInfo.attach('refused-by', { body: layers.join('\n'), contentType: 'text/plain' });

    // Step 4 (control): the same copies with the Origin of the site change the three settings
    for (const step of steps) {
      const reply = await step.copy.withOrigin(step.copy.ownOrigin).send(playwright);
      expect(judgeControl(reply, { kind: 'saved' }), `${step.label} with the Origin of the site`).toEqual([]);
      expect(await step.target(), `${step.label} after the control`).not.toBe(step.before);
    }
  },
);

// TC-02-83
// TK-02/AK10: Když se operace z AK6 pošle s hlavičkou Origin cizího webu, pak server vrátí chybu a nic se nezmění, i když je cookie platná.
test(
  'Origins that only look like the site (another port, another host name, a suffix) are refused too',
  { tag: ['@TK-02', '@TK-02/AK10', '@M-7/AK3', '@Z-3/AK1', '@TC-02-83', '@core'] },
  async ({ page, context, playwright, extraHTTPHeaders, ownerPassword, testOwner, tdb, testContact }, testInfo) => {
    // Arrange: the contact with the phone X (put back by the fixture testContact)
    const phoneX = uniquePhone();
    const phoneY = uniquePhone();
    await testContact.set(phoneX);
    await signInOwner(page, ownerPassword, testOwner);

    // Step 1: the contact saved unchanged in the browser; the request is captured
    const sample = await new FormsCapture(context, clientAddressOf(extraHTTPHeaders)).contactSave();
    const copy = sample.withFields({ phone: phoneY });
    const port = Number(new URL(sample.ownOrigin).port);
    const contactBefore = await tdb.contact();
    expect(columnOf(contactBefore, 'phone'), 'the contact before the copies').toBe(phoneX);

    // Steps 2 and 3: the four Origins that are not the site; after each the contact and the audit log are read
    const origins = [
      { label: '(a) the same machine, another port', origin: `http://127.0.0.1:${port + 1}` },
      { label: '(b) http://localhost and the same port', origin: `http://localhost:${port}` },
      { label: '(c) the own address as the start of a foreign one', origin: `http://127.0.0.1.evil.example:${port}` },
      { label: '(d) http://evil.example without a port', origin: 'http://evil.example' },
    ];
    const probe = new Probe(playwright, tdb);
    const layers: string[] = [];
    for (const item of origins) {
      const sent = await probe.send(copy.withOrigin(item.origin), () => tdb.contact());
      const verdict = refusal(sent, { shape: 'with state', frameworkAllowed: true });
      expect(verdict.problems, `Origin ${item.label}`).toEqual([]);
      expect(columnOf(sent.after, 'phone'), `the contact after Origin ${item.label}`).toBe(phoneX);
      layers.push(`${item.label}: ${verdict.layer}`);
    }
    await testInfo.attach('refused-by', { body: layers.join('\n'), contentType: 'text/plain' });

    // Step 4 (control): the same copy with the Origin of the site saves the phone Y
    const reply = await copy.withOrigin(copy.ownOrigin).send(playwright);
    expect(judgeControl(reply, { kind: 'saved' }), 'the copy with the Origin of the site').toEqual([]);
    expect(columnOf(await tdb.contact(), 'phone').replaceAll(' ', ''), 'the contact after the control').toBe(phoneY.replaceAll(' ', ''));
  },
);
