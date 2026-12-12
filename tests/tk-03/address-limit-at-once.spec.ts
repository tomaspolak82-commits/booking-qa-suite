// TK-03 AK11: fifteen valid submissions from one address that arrive at the same moment save at most ten bookings.
// Test case: docs/test-cases/TK-03-ochrana-proti-robotum.md (TC-03-71).
// The overlap is made by the test: it holds the lock of bookings, sends all fifteen requests, waits until at least two transactions of
// the server wait for the lock and releases it (docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md). The application has two
// connections to the database, so the overlap is proved for two transactions and the others queue behind them. Which ones win is not assumed.
import { IP_LIMIT, IP_LIMIT_COUNT, refusedBy, SAVED, START_TIMES } from '../../data/bot-check';
import { captureFormCopies } from '../../pages/bot-check-capture';
import { type FormCopy, prepareBotDay } from '../../support/bot-check';
import { expect, test } from '../../support/bot-check-fixtures';

const FORMS = 15;

// TC-03-71
// TK-03/AK11: Když z jedné IP adresy dorazí současně 15 platných odeslání (každé s vlastním řešením ALTCHA, na různé časy a telefony), pak se uloží nejvýš 10 rezervací. (zdroj: R-18/AK3)
test(
  'fifteen valid simultaneous submissions from one address save ten bookings and refuse five by the limit',
  { tag: ['@TK-03', '@TK-03/AK11', '@R-18/AK3', '@TC-03-71'] },
  async ({ page, request, db, testServices, testSettings, testBookings, testAudit, botRows, writeLock, extraHTTPHeaders }) => {
    // Arrange: own service, day D with 24 starts; fifteen forms, each with its own name, phone, time, form number and solution
    const { service, day } = await prepareBotDay({ db, testServices, testSettings });
    const { copies, address } = await captureFormCopies({ page, request, extraHTTPHeaders, testBookings, botRows }, { serviceName: service.name, isoDay: day.iso });
    const submissionsBefore = await testAudit.submissionsFor(address);
    const forms: FormCopy[] = [];
    for (const time of START_TIMES.slice(0, FORMS)) forms.push(await copies.prepare({ time }));

    // Steps 4 to 7: the lock of writes is held, all fifteen go out together, the lock is released when two transactions wait for it
    const answers = await writeLock.sendTogether(forms.map((form) => () => form.submission.send(request)));
    const verdicts = forms.map((form, index) => copies.verdict(form, answers[index]));

    // The answers: ten saved bookings, five refusals by the limit of the address and nothing else
    const saved = forms.filter((_, index) => verdicts[index] === SAVED);
    expect(verdicts.filter((verdict) => verdict !== SAVED), 'every refusal is a refusal by the limit of the address').toEqual(Array(FORMS - IP_LIMIT_COUNT).fill(refusedBy(IP_LIMIT)));
    expect(saved).toHaveLength(IP_LIMIT_COUNT);

    // Step 8: ten bookings in the database, the ones the answers reported as saved, and ten records of the address
    const stored = await testBookings.namesStored(forms.map((form) => form.client.name));
    expect([...stored].sort()).toEqual(saved.map((form) => form.client.name).sort());
    for (const form of saved) {
      const rows = await testBookings.findByCustomerName(form.client.name);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ status: 'pending', customerPhone: form.client.phone, startsOnDay: day.iso, startsAtTime: form.time });
    }
    expect(await testAudit.submissionsFor(address)).toBe(submissionsBefore + IP_LIMIT_COUNT);
  },
);
