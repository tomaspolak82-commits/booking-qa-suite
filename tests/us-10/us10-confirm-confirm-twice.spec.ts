// US-10 AK2: two confirmations of the same pending booking at once (two tabs): one confirmation and one audit record are written.
// Test cases: docs/test-cases/US-10-potvrzeni-a-zruseni.md (TC-10-03, TC-10-04). The race is made as in TK-04: the test holds the lock of
// bookings (key 4210001), sends the clicks, waits until the database shows two waiting requests, lets the lock go and compares the end with
// the allowed ends (it does not decide which click wins).
import { codes, us10Texts } from '../../data/us10-confirm';
import { outcomeOf } from '../../support/us10-confirm-round';
import { Us10ConfirmDetail } from '../../pages/us10-confirm-detail';
import { Us10ConfirmOverview } from '../../pages/us10-confirm-overview';
import { expect, test } from '../../support/us10-confirm-fixtures';
import { startUs10 } from '../../support/us10-confirm-start';

// TC-10-03
// US-10/AK2: Když dvě potvrzení téže čekající rezervace přijdou současně (např. ve dvou záložkách), pak se zapíše jediné potvrzení a jediný auditní záznam. (zdroj: M-3/AK4)
test(
  'two confirmations of one booking from the detail in two tabs write one confirmation, the other is refused as not pending',
  { tag: ['@US-10', '@US-10/AK2', '@M-3/AK4', '@TC-10-03'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock }) => {
    // Arrange: a pending booking R; the detail is open in two tabs, both show the button "Potvrdit"
    const { service, day } = await startUs10({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const booking = await confirmData.addBooking({ service, isoDay: day, from: '10:00', to: '11:00', status: 'pending' });
    const tabA = new Us10ConfirmDetail(page);
    const tabB = new Us10ConfirmDetail(await page.context().newPage());
    await tabA.open(booking.id);
    await tabB.open(booking.id);
    await expect(tabA.confirmButton(booking.name)).toBeVisible();
    await expect(tabB.confirmButton(booking.name)).toBeVisible();

    // Act: both clicks are on the server at the same moment (the lock is let go when two requests wait for it)
    await writeLock.hold();
    const first = await tabA.startOperation('confirm', booking.name);
    const second = await tabB.startOperation('confirm', booking.name);
    await writeLock.releaseWhenTwoWait();
    const answers = await Promise.all([first.answer, second.answer]);
    const outcomes = await Promise.all(answers.map((answer) => outcomeOf(answer)));

    // Assert: both answers are HTTP 200, one without an error and one with the code NOT_PENDING (which one is not decided)
    for (const answer of answers) expect(answer.status).toBe(200);
    expect([...outcomes].sort()).toEqual([`error ${codes.notPending}`, 'saved']);

    // The detail after a reload shows "potvrzená"
    await tabA.open(booking.id);
    await expect(tabA.status).toHaveText(us10Texts.status.confirmed);

    // Assert: confirmed once (version 2), one record of the confirmation and no other record of the booking
    const after = await confirmData.snapshot(booking.id);
    expect(after.row).toMatchObject({ status: 'confirmed', cancelledBy: null, version: 2 });
    expect(after.audit).toHaveLength(1);
    expect(after.audit[0]).toMatchObject({ action: 'booking.confirmed', actor: 'owner', before: { status: 'pending' } });
  },
);

// TC-10-04
// US-10/AK2: Když dvě potvrzení téže čekající rezervace přijdou současně (např. ve dvou záložkách), pak se zapíše jediné potvrzení a jediný auditní záznam. (zdroj: M-3/AK4)
// Tady z přehledu, a třetí opožděné potvrzení z neaktuální záložky.
test(
  'two confirmations from the overview at once and a third from an out-of-date tab write one confirmation',
  { tag: ['@US-10', '@US-10/AK2', '@M-3/AK4', '@TC-10-04'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, writeLock }) => {
    // Arrange: a pending booking R; the overview of the day is open in three tabs, every one shows R as pending
    const { service, day } = await startUs10({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const booking = await confirmData.addBooking({ service, isoDay: day, from: '10:00', to: '11:00', status: 'pending' });
    const tabA = new Us10ConfirmOverview(page);
    const tabB = new Us10ConfirmOverview(await page.context().newPage());
    const tabC = new Us10ConfirmOverview(await page.context().newPage());
    for (const tab of [tabA, tabB, tabC]) {
      await tab.openDay(day);
      await expect(tab.dayStatus(day, booking.name)).toHaveText(us10Texts.status.pending);
    }

    // Steps 2 and 3: A and B confirm at the same moment, then the database
    await writeLock.hold();
    const first = await tabA.startConfirmInDayRow(booking.name);
    const second = await tabB.startConfirmInDayRow(booking.name);
    await writeLock.releaseWhenTwoWait();
    const answers = await Promise.all([first.answer, second.answer]);
    for (const answer of answers) expect(answer.status).toBe(200);
    const afterRace = await confirmData.snapshot(booking.id);
    expect(afterRace.row).toMatchObject({ status: 'confirmed', cancelledBy: null, version: 2 });
    expect(afterRace.audit).toHaveLength(1);
    expect(afterRace.audit[0]).toMatchObject({ action: 'booking.confirmed', actor: 'owner', before: { status: 'pending' } });

    // Steps 4 and 5: the late confirmation from the out-of-date tab C changes nothing and C shows the real state
    const late = await tabC.confirmInDayRow(booking.name);
    expect(late.status).toBe(200);
    await expect(tabC.dayStatus(day, booking.name)).toHaveText(us10Texts.status.confirmed);
    await expect(tabC.confirmInDay(booking.name)).toHaveCount(0);
    const afterLate = await confirmData.snapshot(booking.id);
    expect(afterLate).toEqual(afterRace);
  },
);
