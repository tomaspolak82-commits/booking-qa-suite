// TK-03 AK1, AK2: the server refuses a form without the check against robots (ALTCHA), with an empty one and with an altered one; the
// booking is not saved. Each refusal is followed by the same form with a valid (or the unchanged) solution, which is saved, so the
// refusal was caused by the check and by nothing else.
// Test cases: docs/test-cases/TK-03-ochrana-proti-robotum.md (TC-03-61, TC-03-62).
// The first send is made in the browser and cancelled before it reaches the server; its request is copied and sent from outside the browser.
import { BOT_CHECK_FAILED, refusedBy, SAVED, START_TIMES } from '../../data/bot-check';
import { captureFormCopies } from '../../pages/bot-check-capture';
import { withoutField } from '../../support/bot-check-replay';
import { prepareBotDay, withCostLowered, withCounterRaised, withSignatureChanged } from '../../support/bot-check';
import { expect, test } from '../../support/bot-check-fixtures';

// TC-03-61
// TK-03/AK1: Když se formulář rezervace odešle bez pole ALTCHA, pak server odešle odmítnutí a rezervace se neuloží. (zdroj: R-18/AK1)
test(
  'a form sent without the field of the check against robots, or with an empty one, is refused and saves nothing; with a valid check it is saved',
  { tag: ['@TK-03', '@TK-03/AK1', '@R-18/AK1', '@TC-03-61', '@core'] },
  async ({ page, request, db, testServices, testSettings, testBookings, testAudit, botRows, extraHTTPHeaders }) => {
    // Arrange: own service and client, day D open 08:00 to 20:00; the form is filled in the browser and the sending is cancelled
    const { service, day } = await prepareBotDay({ db, testServices, testSettings });
    const { copies, template, address } = await captureFormCopies(
      { page, request, extraHTTPHeaders, testBookings, botRows },
      { serviceName: service.name, isoDay: day.iso },
    );
    const { name, phone } = template.client;
    const submissionsBefore = await testAudit.submissionsFor(address);

    // Step 3: the same form without the field "altcha" is refused because of the check
    const withoutAltcha = withoutField(template.submission, 'altcha');
    expect(withoutAltcha.fieldValue('altcha')).toBeUndefined();
    expect(await copies.attempt(template, withoutAltcha)).toBe(refusedBy(BOT_CHECK_FAILED));

    // Step 4: nothing is saved under this name or phone and the address has no new record of a saved booking
    expect(await testBookings.findByCustomerName(name)).toEqual([]);
    expect(await testBookings.findByPhone(phone)).toEqual([]);
    expect(await testAudit.submissionsFor(address)).toBe(submissionsBefore);

    // Step 5: the same form with an empty field is refused the same way
    const emptyField = template.submission.withFields({ altcha: '' });
    expect(emptyField.fieldValue('altcha')).toBe('');
    expect(await copies.attempt(template, emptyField)).toBe(refusedBy(BOT_CHECK_FAILED));

    // Step 6: still nothing saved
    expect(await testBookings.findByCustomerName(name)).toEqual([]);
    expect(await testBookings.findByPhone(phone)).toEqual([]);
    expect(await testAudit.submissionsFor(address)).toBe(submissionsBefore);

    // Steps 7 and 8: the same form with a valid check is saved, so only the check was missing
    const valid = template.submission.withFields({ altcha: await copies.solve() });
    expect(await copies.attempt(template, valid)).toBe(SAVED);
    const stored = await testBookings.findByCustomerName(name);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ status: 'pending', location: 'studio', customerPhone: phone, startsOnDay: day.iso, startsAtTime: START_TIMES[0] });
    expect(await testAudit.submissionsFor(address)).toBe(submissionsBefore + 1);
  },
);

// TC-03-62
// TK-03/AK2: Když se formulář odešle s pozměněným řešením ALTCHA (neplatný podpis nebo nesprávný výsledek výpočtu), pak server ho odmítne a rezervace se neuloží. (zdroj: R-18/AK1)
test(
  'a form with a solution of the check against robots that was altered in its signature, its result or its task is refused; the unchanged solution is saved',
  { tag: ['@TK-03', '@TK-03/AK2', '@R-18/AK1', '@TC-03-62', '@core'] },
  async ({ page, request, db, testServices, testSettings, testBookings, testAudit, botRows, extraHTTPHeaders }) => {
    // Arrange: as TC-03-61
    const { service, day } = await prepareBotDay({ db, testServices, testSettings });
    const { copies, template, address } = await captureFormCopies(
      { page, request, extraHTTPHeaders, testBookings, botRows },
      { serviceName: service.name, isoDay: day.iso },
    );
    const { name, phone } = template.client;
    const submissionsBefore = await testAudit.submissionsFor(address);

    // Step 3: a valid solution
    const original = await copies.solve();

    // Steps 4 to 6: each altered solution changes one thing (the signature, the result of the calculation, the task of the calculation)
    for (const [what, altered] of [
      ['the signature', withSignatureChanged(original)],
      ['the result of the calculation', withCounterRaised(original)],
      ['the task of the calculation', withCostLowered(original)],
    ] as const) {
      expect(altered, `the solution with another ${what} must differ from the original`).not.toBe(original);
      expect(await copies.attempt(template, template.submission.withFields({ altcha: altered })), `altered ${what}`).toBe(refusedBy(BOT_CHECK_FAILED));
    }

    // Step 7: nothing is saved
    expect(await testBookings.findByCustomerName(name)).toEqual([]);
    expect(await testBookings.findByPhone(phone)).toEqual([]);
    expect(await testAudit.submissionsFor(address)).toBe(submissionsBefore);

    // Steps 8 and 9: the original solution was not spent by the refusals and saves the form
    expect(await copies.attempt(template, template.submission.withFields({ altcha: original }))).toBe(SAVED);
    const stored = await testBookings.findByCustomerName(name);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ status: 'pending', customerPhone: phone, startsOnDay: day.iso, startsAtTime: START_TIMES[0] });
  },
);
