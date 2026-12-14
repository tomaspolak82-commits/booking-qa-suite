// TK-03 AK5: two submissions with the same solution of the check against robots and different form numbers that arrive at the same
// moment save exactly one booking.
// Test case: docs/test-cases/TK-03-ochrana-proti-robotum.md (TC-03-65).
// The overlap is made by the test: it holds the lock of bookings, sends both requests, waits until at least two transactions of
// the server wait for the lock and releases it (docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md). Which of the two wins is not assumed.
import { BOT_CHECK_USED, refusedBy, SAVED, START_TIMES } from '../../data/bot-check';
import { captureFormCopies } from '../../pages/bot-check-capture';
import { prepareBotDay } from '../../support/bot-check';
import { expect, test } from '../../support/bot-check-fixtures';

// TC-03-65
// TK-03/AK5: Když dvě odeslání s týmž řešením ALTCHA ale různým formToken dorazí současně, pak se uloží právě jedna rezervace. (zdroj: R-18/AK2)
test(
  'two simultaneous submissions with the same solution of the check against robots save exactly one booking',
  { tag: ['@TK-03', '@TK-03/AK5', '@R-18/AK2', '@TC-03-65', '@core'] },
  async ({ page, request, db, testServices, testSettings, testBookings, botRows, writeLock, extraHTTPHeaders }) => {
    // Arrange: own service, day D; one solution; two different forms (own form number, name, phone and time), both with that solution
    const { service, day } = await prepareBotDay({ db, testServices, testSettings });
    const { copies } = await captureFormCopies({ page, request, extraHTTPHeaders, testBookings, botRows }, { serviceName: service.name, isoDay: day.iso });
    const solution = await copies.solve();
    const k1 = await copies.prepare({ time: START_TIMES[1], altcha: solution });
    const k2 = await copies.prepare({ time: START_TIMES[2], altcha: solution });
    expect(k1.submission.fieldValue('altcha')).toBe(k2.submission.fieldValue('altcha'));
    expect(k1.submission.fieldValue('formToken')).not.toBe(k2.submission.fieldValue('formToken'));
    expect(k1.client.name).not.toBe(k2.client.name);

    // Steps 5 to 8: the lock of writes is held, both go out together, the lock is released when two transactions wait for it
    const answers = await writeLock.sendTogether([() => k1.submission.send(request), () => k2.submission.send(request)]);
    const verdicts = [copies.verdict(k1, answers[0]), copies.verdict(k2, answers[1])];

    // The answers: one saved booking and one refusal because of the used solution (not which of them)
    expect([...verdicts].sort()).toEqual([refusedBy(BOT_CHECK_USED), SAVED]);

    // Step 9: exactly one booking of the two names, and it is the one the answer reported as saved
    const winner = verdicts[0] === SAVED ? k1 : k2;
    const loser = winner === k1 ? k2 : k1;
    const stored = await testBookings.namesStored([k1.client.name, k2.client.name]);
    expect(stored).toEqual([winner.client.name]);
    const rows = await testBookings.findByCustomerName(winner.client.name);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: 'pending', customerPhone: winner.client.phone, startsOnDay: day.iso, startsAtTime: winner.time });
    expect(await testBookings.findByCustomerName(loser.client.name)).toEqual([]);
  },
);
