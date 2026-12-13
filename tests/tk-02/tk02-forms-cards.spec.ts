// TK-02 AK12: Když se operace kartotéky pošle s cizím Origin, pak server nic nevrátí a nic nezmění, i když je cookie platná. (zdroj: M-6/AK7, Z-3/AK1)
// Test cases: docs/test-cases/TK-02-ochrana-formularu.md (TC-02-84, TC-02-85).
import { FOREIGN_ORIGIN } from '../../data/tk02';
import { FormsCapture } from '../../pages/tk02-forms-capture';
import { clientAddressOf } from '../../support/audit';
import { fingerprintIn } from '../../support/client-delete-replay';
import { signInOwner } from '../../support/overview-session';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { columnOf, judgeControl, Probe, refusal, versionOf, type Shape } from '../../support/tk02-forms-judge';
import { expect, test } from '../../support/tk02-forms-fixtures';

// TC-02-84
// TK-02/AK12: Když se operace kartotéky pošle s cizím Origin, pak server nic nevrátí a nic nezmění, i když je cookie platná.
test(
  'the seven operations of the card file with a foreign Origin change nothing and return nothing, though the cookie is valid',
  { tag: ['@TK-02', '@TK-02/AK12', '@M-6/AK7', '@Z-3/AK1', '@TC-02-84'] },
  async ({ page, context, playwright, extraHTTPHeaders, ownerPassword, testOwner, records, tdb }, testInfo) => {
    // Arrange: targets K1 (with the notes P1 and P2), A (confirmed, no client), C1 and C2 (pending, no card); samples of their own
    const [day] = await records.days(1);
    const service = await records.service();
    const k1 = await records.card();
    const p1 = await records.note(k1.id);
    const p2 = await records.note(k1.id);
    const a = await records.booking({ service, isoDay: day, from: '09:00', to: '10:00', status: 'confirmed' });
    const c1 = await records.booking({ service, isoDay: day, from: '10:00', to: '11:00', status: 'pending' });
    const c2 = await records.booking({ service, isoDay: day, from: '11:00', to: '12:00', status: 'pending' });
    records.trackCardPhone(c1.phone);
    records.trackCardPhone(c2.phone);
    const sampleCard = await records.card();
    const sampleNotes = [await records.note(sampleCard.id), await records.note(sampleCard.id)];
    const sampleConfirmed = await records.booking({ service, isoDay: day, from: '12:00', to: '13:00', status: 'confirmed' });
    const sampleDetail = await records.booking({ service, isoDay: day, from: '13:00', to: '14:00', status: 'pending' });
    const sampleOverview = await records.booking({ service, isoDay: day, from: '14:00', to: '15:00', status: 'pending' });
    records.trackCardPhone(sampleDetail.phone);
    records.trackCardPhone(sampleOverview.phone);
    await signInOwner(page, ownerPassword, testOwner);

    // Step 1: the rows of K1, P1, P2 (with versions), the notes of K1, the cards and the bookings A, C1 and C2
    const k1Before = await tdb.card(k1.id);
    const p1Before = await tdb.note(p1.id);
    const p2Before = await tdb.note(p2.id);
    const notesBefore = await tdb.notesOf(k1.id);
    const aBefore = await tdb.booking(a.id);
    const c1Before = await tdb.booking(c1.id);
    const c2Before = await tdb.booking(c2.id);
    const cardsBefore = await tdb.cardCount();

    // Step 2: the owner's seven operations in the browser on the samples; the requests are captured
    const capture = new FormsCapture(context, clientAddressOf(extraHTTPHeaders));
    const editCard = await capture.cardSave(sampleCard.id);
    const addNote = await capture.noteAdd(sampleCard.id);
    const editNote = await capture.noteSave(sampleCard.id, sampleNotes[0].id);
    const removeNote = await capture.noteDelete(sampleCard.id, sampleNotes[1].id);
    const assign = await capture.assign(sampleConfirmed.id, sampleConfirmed.name, sampleCard.id);
    const confirmDetail = await capture.confirmFromDetail(sampleDetail.id, sampleDetail.name);
    const confirmOverview = await capture.confirmFromOverview(sampleOverview.name);

    // Step 3: the copies aimed at K1, K1, P1, P2, A, C1 and C2, with distinguishable values
    const steps: { label: string; shape: Shape; copy: typeof editCard; target: () => Promise<string> }[] = [
      {
        label: 'editing the card K1',
        shape: 'with state',
        copy: editCard.withFields({ clientId: k1.id, version: versionOf(k1Before), name: uniqueName('QA Zmena jmeno'), phone: uniquePhone(), address: uniqueName('QA Zmena adresa') }),
        target: () => tdb.card(k1.id),
      },
      { label: 'adding a note to K1', shape: 'with state', copy: addNote.withFields({ clientId: k1.id, text: uniqueName('QA Nova poznamka') }), target: () => tdb.notesOf(k1.id) },
      {
        label: 'editing the note P1',
        shape: 'with state',
        copy: editNote.withFields({ noteId: p1.id, version: versionOf(p1Before), text: uniqueName('QA Zmenena poznamka') }),
        target: () => tdb.note(p1.id),
      },
      { label: 'deleting the note P2', shape: 'with state', copy: removeNote.withFields({ noteId: p2.id, version: versionOf(p2Before) }), target: () => tdb.note(p2.id) },
      { label: 'assigning K1 to A', shape: 'with state', copy: assign.withFields({ bookingId: a.id, version: versionOf(aBefore), client: k1.id }), target: () => tdb.booking(a.id) },
      { label: 'confirming C1 from the detail', shape: 'with state', copy: confirmDetail.withFields({ bookingId: c1.id, version: versionOf(c1Before) }), target: () => tdb.booking(c1.id) },
      { label: 'confirming C2 from the overview', shape: 'stateless', copy: confirmOverview.withFields({ bookingId: c2.id }), target: () => tdb.booking(c2.id) },
    ];
    const probe = new Probe(playwright, tdb);
    const hidden = [k1.name, k1.phone, k1.address, p1.text, p2.text];
    const layers: string[] = [];
    for (const step of steps) {
      const sent = await probe.send(step.copy.withOrigin(FOREIGN_ORIGIN), step.target);
      // Step 4: the answer holds no value of K1, P1 and P2
      const verdict = refusal(sent, { shape: step.shape, frameworkAllowed: true, hidden });
      expect(verdict.problems, `${step.label} with a foreign Origin`).toEqual([]);
      layers.push(`${step.label}: ${verdict.layer}`);
    }
    await testInfo.attach('refused-by', { body: layers.join('\n'), contentType: 'text/plain' });

    // Assert: everything as in step 1, no new note and no new card
    expect(await tdb.card(k1.id), 'K1').toBe(k1Before);
    expect(await tdb.note(p1.id), 'P1').toBe(p1Before);
    expect(await tdb.note(p2.id), 'P2').toBe(p2Before);
    expect(await tdb.notesOf(k1.id), 'the notes of K1').toBe(notesBefore);
    expect(await tdb.booking(a.id), 'the booking A').toBe(aBefore);
    expect(await tdb.booking(c1.id), 'the booking C1').toBe(c1Before);
    expect(await tdb.booking(c2.id), 'the booking C2').toBe(c2Before);
    expect(await tdb.cardCount(), 'the number of cards').toBe(cardsBefore);

    // Step 5 (control): the same copies with the Origin of the site are carried out
    for (const step of steps) {
      const reply = await step.copy.withOrigin(step.copy.ownOrigin).send(playwright);
      expect(judgeControl(reply, step.shape === 'stateless' ? { kind: 'done' } : { kind: 'saved' }), `${step.label} with the Origin of the site`).toEqual([]);
    }
    expect(columnOf(await tdb.booking(c1.id), 'status'), 'C1 after the control').toBe('confirmed');
    expect(columnOf(await tdb.booking(c2.id), 'status'), 'C2 after the control').toBe('confirmed');
    expect(columnOf(await tdb.booking(a.id), 'client_id'), 'A after the control').toBe(k1.id);
  },
);

// TC-02-85
// TK-02/AK12: Když se operace kartotéky pošle s cizím Origin, pak server nic nevrátí a nic nezmění, i když je cookie platná.
test(
  'deleting a client with a foreign Origin: the first question returns nothing and the confirmation with a valid fingerprint deletes nothing',
  { tag: ['@TK-02', '@TK-02/AK12', '@M-6/AK7', '@Z-3/AK1', '@TC-02-85'] },
  async ({ page, context, playwright, extraHTTPHeaders, ownerPassword, testOwner, records, tdb }, testInfo) => {
    // Arrange: K2 without bookings with two notes; two helper cards for the samples (the browser never deletes anything)
    const k2 = await records.card();
    const notes = [await records.note(k2.id), await records.note(k2.id)];
    const helperFirst = await records.card();
    const helperSecond = await records.card();
    await signInOwner(page, ownerPassword, testOwner);

    // Step 1: K2 and its notes as they are
    const k2Before = await tdb.card(k2.id);
    const notesBefore = await tdb.notesOf(k2.id);
    expect(JSON.parse(notesBefore), 'the notes of K2').toHaveLength(2);

    // Step 2: the owner deletes a client in the browser (the question, then the confirmation); the requests are captured
    const capture = new FormsCapture(context, clientAddressOf(extraHTTPHeaders));
    const question = await capture.clientDeleteFirst(helperFirst.id);
    const confirmation = await capture.clientDeleteConfirmed(helperSecond.id);

    // Step 3: the question about K2 with the Origin of the site and a valid cookie: it only asks (number of notes and fingerprint)
    const asked = await question.withFields({ clientId: k2.id }).send(playwright);
    expect(judgeControl(asked, { kind: 'confirm' }), 'the question about K2 with the Origin of the site').toEqual([]);
    expect(asked.text, 'the number of notes in the question').toContain('"noteCount":2');
    const fingerprint = fingerprintIn(asked.text);
    expect(fingerprint, 'the fingerprint of the question').not.toBe('');
    expect(await tdb.card(k2.id), 'K2 after the question').toBe(k2Before);
    expect(await tdb.notesOf(k2.id), 'the notes of K2 after the question').toBe(notesBefore);

    // Step 4: the question with a foreign Origin returns no fingerprint and no number of notes
    const probe = new Probe(playwright, tdb);
    const target = async (): Promise<string> => `${await tdb.card(k2.id)}${await tdb.notesOf(k2.id)}`;
    const hidden = [fingerprint, k2.name, k2.phone, k2.address, notes[0].text, notes[1].text];
    const askedForeign = await probe.send(question.withFields({ clientId: k2.id }).withOrigin(FOREIGN_ORIGIN), target);
    const askedVerdict = refusal(askedForeign, { shape: 'with state', frameworkAllowed: true, hidden });
    expect(askedVerdict.problems, 'the question about K2 with a foreign Origin').toEqual([]);
    expect(askedForeign.reply.text, 'the answer to the question with a foreign Origin').not.toContain('noteCount');

    // Step 5: the confirmation with the valid fingerprint and a foreign Origin
    const confirmedForeign = await probe.send(confirmation.withFields({ clientId: k2.id, confirm: fingerprint }).withOrigin(FOREIGN_ORIGIN), target);
    const confirmedVerdict = refusal(confirmedForeign, { shape: 'with state', frameworkAllowed: true, hidden: hidden.filter((value) => value !== fingerprint) });
    expect(confirmedVerdict.problems, 'the confirmation of the deletion of K2 with a foreign Origin').toEqual([]);
    await testInfo.attach('refused-by', { body: `question: ${askedVerdict.layer}\nconfirmation: ${confirmedVerdict.layer}`, contentType: 'text/plain' });

    // Step 6 (assert): K2 and both notes exist, unchanged
    expect(await tdb.card(k2.id), 'K2 after the foreign requests').toBe(k2Before);
    expect(await tdb.notesOf(k2.id), 'the notes of K2 after the foreign requests').toBe(notesBefore);

    // Step 7 (control): the confirmation with the fingerprint and the Origin of the site deletes the card and moves to the list
    const deleted = await confirmation.withFields({ clientId: k2.id, confirm: fingerprint }).withOrigin(confirmation.ownOrigin).send(playwright);
    expect(judgeControl(deleted, { kind: 'redirect', to: '/sprava/klienti' }), 'the confirmation with the Origin of the site').toEqual([]);
    expect(await tdb.card(k2.id), 'K2 after the control').toBe('none');
  },
);
