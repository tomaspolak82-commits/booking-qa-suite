// TK-03 AK3: a solution of the check against robots is valid for 10 minutes. After 9 minutes it still saves a booking, after 11 minutes
// the server refuses it, and a new solution saves the same form.
// Test case: docs/test-cases/TK-03-ochrana-proti-robotum.md (TC-03-63).
// The clock of the server is set by the test; the solutions are worked out after the first setting, so their validity is measured
// from that time. The exact edge of 10:00 is not tried: neither the criterion nor the specification fixes it (the test case says so).
import { BOT_CHECK_FAILED, refusedBy, SAVED, START_TIMES } from '../../data/bot-check';
import { captureFormCopies } from '../../pages/bot-check-capture';
import { prepareBotDay } from '../../support/bot-check';
import { expect, test } from '../../support/bot-check-fixtures';
import { dayFromToday, pragueInstant } from '../../support/dates';

// TC-03-63
// TK-03/AK3: Když se formulář odešle s řešením, jehož platnost už uplynula, pak server ho odmítne a rezervace se neuloží. (zdroj: R-18/AK1)
test(
  'a solution of the check against robots still works after 9 minutes and is refused after 11 minutes; a new one saves the same form',
  { tag: ['@TK-03', '@TK-03/AK3', '@R-18/AK1', '@TC-03-63'] },
  async ({ page, request, db, serverClock, testServices, testSettings, testBookings, botRows, extraHTTPHeaders }) => {
    // Arrange: own service, day D from the real today, then the clock of the server at today 10:00 (Prague time)
    const { service, day } = await prepareBotDay({ db, testServices, testSettings });
    const today = dayFromToday(0).iso;
    await serverClock.set(pragueInstant(today, '10:00'));
    const { copies, template } = await captureFormCopies({ page, request, extraHTTPHeaders, testBookings, botRows }, { serviceName: service.name, isoDay: day.iso });

    // Step 4: two valid solutions, A and B, worked out at 10:00
    const solutionA = await copies.solve();
    const solutionB = await copies.solve();

    // Steps 5 to 7: at 10:09 the solution A saves the form of the browser's client
    await serverClock.set(pragueInstant(today, '10:09'));
    expect(await copies.attempt(template, template.submission.withFields({ altcha: solutionA }))).toBe(SAVED);
    const first = await testBookings.findByCustomerName(template.client.name);
    expect(first).toHaveLength(1);
    expect(first[0]).toMatchObject({ status: 'pending', startsOnDay: day.iso, startsAtTime: START_TIMES[0] });

    // Steps 8 to 10: at 10:11 the solution B is out of date; a second form (another time, phone and name) is refused and not saved
    await serverClock.set(pragueInstant(today, '10:11'));
    const second = await copies.prepare({ time: START_TIMES[1], altcha: solutionB });
    expect(await copies.attempt(second)).toBe(refusedBy(BOT_CHECK_FAILED));
    expect(await testBookings.findByCustomerName(second.client.name)).toEqual([]);

    // Steps 11 and 12: a new solution worked out at 10:11 saves the same second form, so only the age of the solution was the reason
    const fresh = await copies.solve();
    expect(await copies.attempt(second, second.submission.withFields({ altcha: fresh }))).toBe(SAVED);
    const stored = await testBookings.findByCustomerName(second.client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ status: 'pending', startsOnDay: day.iso, startsAtTime: START_TIMES[1] });
  },
);
