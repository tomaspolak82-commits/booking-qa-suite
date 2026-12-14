// TK-03 AK4, AK6, AK7: one solution of the check against robots serves at most one submission. A solution that the server has already
// accepted for a submission is refused for a new form, also when that submission was refused for another reason, when the solution
// is written another way, and for another time and phone.
// Test cases: docs/test-cases/TK-03-ochrana-proti-robotum.md (TC-03-64, TC-03-66, TC-03-67).
// The first send is made in the browser and cancelled before it reaches the server; its request is copied and sent from outside the browser.
import { BOT_CHECK_USED, refusedBy, SAVED, SLOT_TAKEN, START_TIMES } from '../../data/bot-check';
import { captureFormCopies } from '../../pages/bot-check-capture';
import { withFieldFirst } from '../../support/bot-check-replay';
import { prepareBotDay, readLikeTheServer, writtenUrlSafe, writtenWithOtherOrderAndSpaces } from '../../support/bot-check';
import { expect, test } from '../../support/bot-check-fixtures';
import { foreignClient } from '../../support/clients';

// TC-03-64
// TK-03/AK4: Když se formulář odešle s řešením, které už jednou posloužilo k odeslání jiné rezervace, pak server ho odmítne a druhá rezervace se neuloží. (zdroj: R-18/AK1)
// Tady případ, kdy první odeslání bylo odmítnuté (obsazený čas): řešení je tím použité i tak.
test(
  'a solution that served a submission refused for a taken time cannot be used again, a new one can',
  { tag: ['@TK-03', '@TK-03/AK4', '@R-18/AK1', '@TC-03-64'] },
  async ({ page, request, db, testServices, testSettings, testBookings, botRows, extraHTTPHeaders }) => {
    // Arrange: own service, day D; time T1 is taken by a booking of somebody else, time T2 (the first start of the day) is free
    const { service, day } = await prepareBotDay({ db, testServices, testSettings });
    const takenTime = START_TIMES[5];
    const foreign = foreignClient();
    await testBookings.insertOccupying({
      service,
      isoDay: day.iso,
      from: takenTime,
      to: START_TIMES[6],
      status: 'pending',
      location: 'studio',
      address: null,
      customerName: foreign.name,
      customerPhone: foreign.phone,
    });
    const { copies, template } = await captureFormCopies({ page, request, extraHTTPHeaders, testBookings, botRows }, { serviceName: service.name, isoDay: day.iso });

    // Step 3: two valid solutions, A and B
    const solutionA = await copies.solve();
    const solutionB = await copies.solve();

    // Step 4: the form for the taken time T1 with the solution A is refused because the time is taken
    const forTaken = await copies.prepare({ time: takenTime, altcha: solutionA });
    expect(await copies.attempt(forTaken)).toBe(refusedBy(SLOT_TAKEN));

    // Step 5: the form for the free time T2 with the same solution A (another form number) is refused because of the solution
    const forFree = await copies.prepare({ time: START_TIMES[0], altcha: solutionA });
    expect(await copies.attempt(forFree)).toBe(refusedBy(BOT_CHECK_USED));

    // Step 6: nothing is saved for any of the three clients
    for (const client of [template.client, forTaken.client, forFree.client]) {
      expect(await testBookings.findByCustomerName(client.name), `rows of ${client.name}`).toEqual([]);
    }

    // Steps 7 and 8: the form for T2 with the new solution B is saved: the time was free and only the solution was the reason
    expect(await copies.attempt(forFree, forFree.submission.withFields({ altcha: solutionB }))).toBe(SAVED);
    const stored = await testBookings.findByCustomerName(forFree.client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ status: 'pending', startsOnDay: day.iso, startsAtTime: START_TIMES[0] });
  },
);

// TC-03-66
// TK-03/AK6: Když se stejné řešení ALTCHA pošle podruhé v jinak zapsaném požadavku (např. jiné pořadí polí nebo jiný zápis téhož řešení) než poprvé, pak se uloží jen jedna rezervace a druhé odeslání se odmítne. (zdroj: R-18/AK2)
test(
  'the same solution of the check against robots written in another order of fields, another JSON and another encoding is refused as used',
  { tag: ['@TK-03', '@TK-03/AK6', '@R-18/AK2', '@TC-03-66'] },
  async ({ page, request, db, testServices, testSettings, testBookings, botRows, extraHTTPHeaders }) => {
    // Arrange: own service, day D; one solution; four forms, each with a time, a phone and a form number of its own
    const { service, day } = await prepareBotDay({ db, testServices, testSettings });
    const { copies } = await captureFormCopies({ page, request, extraHTTPHeaders, testBookings, botRows }, { serviceName: service.name, isoDay: day.iso });
    const solution = await copies.solve();
    const original = await copies.prepare({ time: START_TIMES[1], altcha: solution });
    const otherOrderOfFields = await copies.prepare({ time: START_TIMES[2], altcha: solution });
    const otherJson = await copies.prepare({ time: START_TIMES[3], altcha: writtenWithOtherOrderAndSpaces(solution) });
    const otherEncoding = await copies.prepare({ time: START_TIMES[4], altcha: writtenUrlSafe(solution) });

    // The three other writings are the same solution once the server has read them, and a text of their own
    const jsonWriting = otherJson.submission.fieldValue('altcha') ?? '';
    const encodingWriting = otherEncoding.submission.fieldValue('altcha') ?? '';
    for (const writing of [jsonWriting, encodingWriting]) {
      expect(writing).not.toBe('');
      expect(writing).not.toBe(solution);
      expect(readLikeTheServer(writing)).toEqual(readLikeTheServer(solution));
    }
    expect(jsonWriting).not.toBe(encodingWriting);

    // Step 4: the first form is saved
    expect(await copies.attempt(original)).toBe(SAVED);

    // Step 5: the same solution in a form whose fields are in another order (the field "altcha" first) is refused as used
    const reordered = withFieldFirst(otherOrderOfFields.submission, 'altcha');
    expect(reordered.fieldValue('altcha')).toBe(solution);
    expect(await copies.attempt(otherOrderOfFields, reordered)).toBe(refusedBy(BOT_CHECK_USED));

    // Steps 6 and 7: the same solution written with another order of keys and other spaces, and written with another encoding
    expect(await copies.attempt(otherJson)).toBe(refusedBy(BOT_CHECK_USED));
    expect(await copies.attempt(otherEncoding)).toBe(refusedBy(BOT_CHECK_USED));

    // Step 8: only the first booking is saved
    const stored = await testBookings.namesStored([original, otherOrderOfFields, otherJson, otherEncoding].map((copy) => copy.client.name));
    expect(stored).toEqual([original.client.name]);
  },
);

// TC-03-67
// TK-03/AK4: Když se formulář odešle s řešením, které už jednou posloužilo k odeslání jiné rezervace, pak server ho odmítne a druhá rezervace se neuloží. (zdroj: R-18/AK1)
// TK-03/AK7: Když se jedno řešení ALTCHA použije nejdřív pro rezervaci na jeden čas a potom pro nový formulář (jiný formToken) na jiný volný čas a s jiným telefonem, pak se uloží jen první a druhé odeslání se odmítne; opakování téhož formuláře (stejný formToken) do tohoto AK nepatří. (zdroj: R-18/AK2)
test(
  'a solution that saved a booking is refused for a new form with another time and phone; a new solution saves that form',
  { tag: ['@TK-03', '@TK-03/AK4', '@TK-03/AK7', '@R-18/AK1', '@R-18/AK2', '@TC-03-67', '@core'] },
  async ({ page, request, db, testServices, testSettings, testBookings, botRows, extraHTTPHeaders }) => {
    // Arrange: own service, day D; one solution; two different forms (time T1 and phone P1, time T2 and phone P2, form numbers of their own)
    const { service, day } = await prepareBotDay({ db, testServices, testSettings });
    const { copies } = await captureFormCopies({ page, request, extraHTTPHeaders, testBookings, botRows }, { serviceName: service.name, isoDay: day.iso });
    const solution = await copies.solve();
    const first = await copies.prepare({ time: START_TIMES[1], altcha: solution });
    const second = await copies.prepare({ time: START_TIMES[2], altcha: solution });
    expect(second.client.phone).not.toBe(first.client.phone);
    expect(second.submission.fieldValue('formToken')).not.toBe(first.submission.fieldValue('formToken'));

    // Step 4: the first form is saved
    expect(await copies.attempt(first)).toBe(SAVED);

    // Steps 5 and 6: the second form with the same solution is refused as used; only the first booking is in the database
    expect(await copies.attempt(second)).toBe(refusedBy(BOT_CHECK_USED));
    expect(await testBookings.findByCustomerName(first.client.name)).toHaveLength(1);
    expect(await testBookings.findByCustomerName(second.client.name)).toEqual([]);
    expect(await testBookings.findByPhone(second.client.phone)).toEqual([]);

    // Steps 7 and 8: the same second form with a new solution is saved, so the time and the phone were free and valid
    expect(await copies.attempt(second, second.submission.withFields({ altcha: await copies.solve() }))).toBe(SAVED);
    const stored = await testBookings.findByCustomerName(second.client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ status: 'pending', customerPhone: second.client.phone, startsOnDay: day.iso, startsAtTime: START_TIMES[2] });
    expect(await testBookings.findByCustomerName(first.client.name)).toHaveLength(1);
  },
);
