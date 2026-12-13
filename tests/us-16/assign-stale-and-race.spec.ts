// US-16 AK13 and AK14: "Uložit klienta" from a form that is out of date is refused and the page shows the current state; two changes of the
// client of one booking at the same moment: exactly one is valid. Test cases: docs/test-cases/US-16-prirazeni-rezervace-ke-klientovi.md
// (TC-16-19, TC-16-20). The race is made as in TK-04: the test holds the lock of bookings (key 4210001), sends both clicks, waits until the
// database shows two waiting requests, lets the lock go and compares the end with the allowed ends (it does not decide which click wins).
import { us16Texts } from '../../data/us16';
import { Us16Detail } from '../../pages/us16-owner-pages';
import { signInOwner } from '../../support/overview-session';
import { cardLabel } from '../../support/us16-data';
import { expect, test } from '../../support/us16-fixtures';
import { createService, farDay } from '../../support/us16-start';
import { uniqueName } from '../../support/services';

// TC-16-19
// US-16/AK13: Když majitelka změní klienta ze zastaralého formuláře (rezervace se mezitím změnila), pak se změna neuloží a aplikace ukáže aktuální stav. (zdroj: M-6/AK6)
test(
  'changing the client from an out-of-date form saves nothing and shows the current state, the next try with the new form is saved',
  { tag: ['@US-16', '@US-16/AK13', '@M-6/AK6', '@TC-16-19'] },
  async ({ page, ownerPassword, testOwner, testServices, assignData }) => {
    // Arrange: a confirmed booking R at the studio that belongs to C0; client C1 exists; two tabs show the detail of R
    const service = await createService(testServices);
    const clientC0 = await assignData.createCard();
    const clientC1 = await assignData.createCard();
    const booking = await assignData.addBooking({ service, isoDay: farDay(19), from: '10:00', to: '11:00', status: 'confirmed', clientId: clientC0.id });
    await signInOwner(page, ownerPassword, testOwner);
    const firstTab = new Us16Detail(page);
    await firstTab.open(booking.id);
    const secondTab = new Us16Detail(await page.context().newPage());
    await secondTab.open(booking.id);

    // Step 2: the second tab changes the note of the booking
    const note = uniqueName('QA Poznamka');
    expect((await secondTab.changeNoteAndSave(note)).status).toBe(200);
    expect(await assignData.booking(booking.id)).toMatchObject({ version: 2, note, clientId: clientC0.id });

    // Step 3: the first tab (the old version) chooses C1 and sends: refused as out of date, the message stays in the page
    await firstTab.choice(booking.name).choose(cardLabel(clientC1));
    const refused = await firstTab.assign();
    expect(refused.status).toBe(200);
    expect(await refused.state()).toEqual({ status: 'error', code: us16Texts.codes.stale });
    await expect(firstTab.alertWith(us16Texts.errors.stale)).toBeVisible();
    expect(await assignData.booking(booking.id)).toMatchObject({ version: 2, clientId: clientC0.id });
    expect(await assignData.auditActions(booking.id, 'booking.client_assigned')).toEqual([]);

    // Step 4: the first tab shows the current state: the new note and still C0
    await expect(firstTab.detail).toContainText(note);
    await expect(firstTab.client).toHaveText(cardLabel(clientC0));
    expect(await firstTab.choice(booking.name).chosenLabel()).toBe(cardLabel(clientC0));

    // Step 5: C1 chosen again from the refreshed form: saved (so the refusal was caused only by the old version)
    await firstTab.choice(booking.name).choose(cardLabel(clientC1));
    const saved = await firstTab.assign();
    expect(saved.status).toBe(200);
    expect(await saved.state()).toMatchObject({ status: 'saved' });
    await expect(firstTab.client).toHaveText(cardLabel(clientC1));
    expect(await assignData.booking(booking.id)).toMatchObject({ version: 3, clientId: clientC1.id });
    const records = await assignData.auditActions(booking.id, 'booking.client_assigned');
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({ before: { clientId: clientC0.id }, after: { clientId: clientC1.id } });
  },
);

// TC-16-20
// US-16/AK14: Když dvě změny klienta téže rezervace přijdou současně, pak platí právě jedna. (zdroj: M-6/AK6)
test(
  'two simultaneous changes of the client of one booking: exactly one is valid and the audit has one record',
  { tag: ['@US-16', '@US-16/AK14', '@M-6/AK6', '@TC-16-20'] },
  async ({ page, ownerPassword, testOwner, testServices, assignData, writeLock }) => {
    // Arrange: clients E and F; the owner is logged in
    const service = await createService(testServices);
    const clientE = await assignData.createCard();
    const clientF = await assignData.createCard();
    await signInOwner(page, ownerPassword, testOwner);

    // Two rounds: in the first the click of the tab with E is sent first, in the second the click of the tab with F
    for (const round of [{ number: 1, time: '10:00', end: '11:00', eFirst: true }, { number: 2, time: '12:00', end: '13:00', eFirst: false }]) {
      const booking = await assignData.addBooking({ service, isoDay: farDay(20), from: round.time, to: round.end, status: 'confirmed' });
      const tabE = new Us16Detail(round.number === 1 ? page : await page.context().newPage());
      const tabF = new Us16Detail(await page.context().newPage());
      await tabE.open(booking.id);
      await tabF.open(booking.id);
      await tabE.choice(booking.name).choose(cardLabel(clientE));
      await tabF.choice(booking.name).choose(cardLabel(clientF));

      await writeLock.hold();
      const first = round.eFirst ? await tabE.startAssign() : await tabF.startAssign();
      const second = round.eFirst ? await tabF.startAssign() : await tabE.startAssign();
      await writeLock.releaseWhenTwoWait();
      const answers = await Promise.all([first.answer, second.answer]);
      for (const answer of answers) expect(answer.status, `round ${round.number}`).toBe(200);
      const states = await Promise.all(answers.map((answer) => answer.state()));
      const verdicts = states.map((state) => (state?.status === 'saved' ? 'saved' : `${state?.status} ${state?.code}`));
      expect([...verdicts].sort(), `round ${round.number}: one saved, one out of date`).toEqual(['error STALE', 'saved']);

      // Assert: the winner is the one that was saved; the booking belongs to its client, in version 2, with one record
      const savedIsFirst = verdicts[0] === 'saved';
      const winnerIsE = round.eFirst ? savedIsFirst : !savedIsFirst;
      const winner = winnerIsE ? clientE : clientF;
      expect(await assignData.booking(booking.id), `round ${round.number}`).toMatchObject({ status: 'confirmed', version: 2, clientId: winner.id });
      const records = await assignData.auditActions(booking.id, 'booking.client_assigned');
      expect(records, `round ${round.number}`).toHaveLength(1);
      expect(records[0]).toMatchObject({ before: null, after: { clientId: winner.id } });
    }
  },
);
