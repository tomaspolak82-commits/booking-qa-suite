// TK-03 AK9: the limit of 10 saved bookings per address counts the last hour. At 10:59 the first of ten bookings is not yet an hour old
// and the eleventh form is refused; at 11:01 it is older than an hour, does not count any more, and the eleventh form is saved.
// Test case: docs/test-cases/TK-03-ochrana-proti-robotum.md (TC-03-69).
// The clock of the server is set by the test; every solution is worked out after the clock has been set to the time it belongs to.
// The exact edge of 60:00 is not tried: neither the criterion nor the specification fixes it (the test case says so).
import { IP_LIMIT, IP_LIMIT_COUNT, refusedBy, SAVED, START_TIMES } from '../../data/bot-check';
import { captureFormCopies } from '../../pages/bot-check-capture';
import { prepareBotDay } from '../../support/bot-check';
import { expect, test } from '../../support/bot-check-fixtures';
import { dayFromToday, pragueInstant } from '../../support/dates';

const MINUTE_MS = 60_000;

// TC-03-69
// TK-03/AK9: Když od uložení první z deseti rezervací z jedné IP adresy uplyne hodina, pak další odeslání z této adresy projde. (zdroj: R-18/AK3)
test(
  'after an hour from the first of ten bookings the address can save again, and then the limit applies again',
  { tag: ['@TK-03', '@TK-03/AK9', '@R-18/AK3', '@TC-03-69'] },
  async ({ page, request, db, serverClock, testServices, testSettings, testBookings, testAudit, botRows, extraHTTPHeaders }) => {
    // Arrange: own service, day D from the real today, the clock of the server at today 10:00 (Prague time)
    const { service, day } = await prepareBotDay({ db, testServices, testSettings });
    const today = dayFromToday(0).iso;
    const at = (time: string): Date => pragueInstant(today, time);
    await serverClock.set(at('10:00'));
    const { copies, address } = await captureFormCopies({ page, request, extraHTTPHeaders, testBookings, botRows }, { serviceName: service.name, isoDay: day.iso });
    const submissionsBefore = await testAudit.submissionsFor(address);

    // Step 4: the first booking is saved at 10:00; the record of the address shows the time of the clock, not the real time
    const firstForm = await copies.saveOneByOne([START_TIMES[0]]);
    const [firstSavedAt] = await botRows.savedAt(address);
    expect(firstSavedAt.getTime(), 'the record of the first booking is not at 10:00 of the clock of the server').toBeGreaterThanOrEqual(at('10:00').getTime());
    // The first booking must be saved within the first minute, or at 11:01 it would still count (the preparation is too slow for the test)
    expect(firstSavedAt.getTime(), 'BLOKOVÁNO: the first booking was saved a minute or more after 10:00, the hour would end too late').toBeLessThan(at('10:00').getTime() + MINUTE_MS);

    // Steps 5 and 6: at 10:30 nine more forms one after another
    await serverClock.set(at('10:30'));
    const nine = await copies.saveOneByOne(START_TIMES.slice(1, IP_LIMIT_COUNT));
    const savedNames = [...firstForm, ...nine].map((copy) => copy.client.name);
    expect(await testAudit.submissionsFor(address)).toBe(submissionsBefore + IP_LIMIT_COUNT);

    // Steps 7 and 8: at 10:59 the first booking is 59 minutes old, ten count, the eleventh form is refused
    await serverClock.set(at('10:59'));
    const eleventh = await copies.prepare({ time: START_TIMES[10] });
    expect(await copies.attempt(eleventh)).toBe(refusedBy(IP_LIMIT));
    expect(await testBookings.findByCustomerName(eleventh.client.name)).toEqual([]);

    // Steps 9 and 10: at 11:01 the first booking is an hour and a minute old and does not count; the same eleventh form with a new solution is saved
    await serverClock.set(at('11:01'));
    expect(await copies.attempt(eleventh, eleventh.submission.withFields({ altcha: await copies.solve() }))).toBe(SAVED);

    // Step 11: the twelfth form is refused again, because nine bookings of 10:30 and the one of 11:01 are in the last hour
    const twelfth = await copies.prepare({ time: START_TIMES[11] });
    expect(await copies.attempt(twelfth)).toBe(refusedBy(IP_LIMIT));

    // Step 12: eleven saved bookings, the eleventh name exactly once, none for the twelfth
    expect(await testBookings.namesStored([...savedNames, eleventh.client.name, twelfth.client.name]).then((names) => [...names].sort())).toEqual(
      [...savedNames, eleventh.client.name].sort(),
    );
    expect(await testBookings.findByCustomerName(eleventh.client.name)).toHaveLength(1);
    expect(await testBookings.findByCustomerName(twelfth.client.name)).toEqual([]);

    // The records of the address: the one of 10:00 is gone (forgotten when the eleventh booking was saved), nine are from 10:30, one from 11:01
    const savedAt = (await botRows.savedAt(address)).map((moment) => moment.getTime());
    expect(savedAt).toHaveLength(IP_LIMIT_COUNT);
    expect(Math.min(...savedAt), 'the record of the booking of 10:00 is still there').toBeGreaterThanOrEqual(at('10:30').getTime());
  },
);
