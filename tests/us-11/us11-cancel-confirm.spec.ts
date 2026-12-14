// US-11 AK3, AK5 (a change that does not touch the list) and AK18: the confirmation cancels every booking of the list by the owner, each with its own audit
// entry, and the page names the clients to call. Test cases: docs/test-cases/US-11-hromadne-zruseni.md (TC-11-08, 13, 14, 15). Every test writes the
// bookings of its own block of days far ahead and removes them afterwards.
import { cancelTexts, cancelledByOwnerV2, cancelledEntry, cancelledV1, confirmedV1, pendingV1 } from '../../data/us11-cancel';
import { lineOf } from '../../support/us11-cancel-data';
import { blockDay, pragueTerm, pragueTermAcross, shiftDay } from '../../support/us11-cancel-days';
import { expect, test } from '../../support/us11-cancel-fixtures';

// TC-11-08
// US-11/AK3: Když majitelka zrušení potvrdí, pak jsou všechny rezervace ze seznamu zrušené (zrušila majitelka), každá má vlastní auditní záznam a aplikace vypíše jména a telefony dotčených klientů. (zdroj: M-12/AK1)
test(
  'the confirmation cancels all bookings of the list by the owner, each with its own audit entry, and names the clients',
  { tag: ['@US-11', '@US-11/AK3', '@M-12/AK1', '@TC-11-08', '@core'] },
  async ({ cancel }) => {
    // Arrange: range X to X+2 with P1, C1 (at the client's home, with a note) and P2; Z1 (cancelled) and Pe (the day after) stay as they are
    const x = blockDay(8, 0);
    const last = shiftDay(x, 2);
    const service = await cancel.start(x, shiftDay(x, 3));
    const p1 = await cancel.data.add({ service, term: pragueTerm(x, '09:00', '10:00'), status: 'pending' });
    const c1 = await cancel.data.add({ service, term: pragueTerm(shiftDay(x, 1), '11:00', '12:00'), status: 'confirmed', location: 'client_home', withNote: true });
    const p2 = await cancel.data.add({ service, term: pragueTerm(last, '15:00', '16:00'), status: 'pending' });
    const z1 = await cancel.data.add({ service, term: pragueTerm(shiftDay(x, 1), '13:00', '14:00'), status: 'cancelled' });
    const pe = await cancel.data.add({ service, term: pragueTerm(shiftDay(x, 3), '10:00', '11:00'), status: 'pending' });
    const listed = [p1.id, c1.id, p2.id];
    const all = [...listed, z1.id, pe.id];
    const before = await cancel.data.states(all);

    // Step 1 and 2: the owner shows the range and confirms with "Zrušit vše"
    const owner = await cancel.openPage();
    const shown = await owner.show(x, last);
    await cancel.data.requireOnlyOwn(shown.state.affected, x, last);
    expect(shown.verdict).toBe('HTTP 200 confirm');
    expect(shown.state.affected).toEqual(listed);
    const done = await owner.cancelAll();

    // Assert (the page): the three clients with their phones to call; no more "Zrušit vše"
    expect(done.verdict).toBe('HTTP 200 saved');
    expect(done.state.done).toEqual(listed);
    await expect(owner.doneHeading).toBeVisible();
    await expect(owner.count(3)).toBeVisible();
    await expect(owner.lines).toHaveText([lineOf(p1), lineOf(c1), lineOf(p2)]);
    await expect(owner.cancelAllButton).toHaveCount(0);

    // Assert (the database): P1, C1 and P2 are cancelled by the owner in version 2 and everything else of them is as it was; Z1 and Pe are untouched
    const after = await cancel.data.states(all);
    expect(after.slice(0, 3)).toEqual(before.slice(0, 3).map((row) => ({ ...row, ...cancelledByOwnerV2 })));
    expect(after.slice(3)).toEqual(before.slice(3));
    expect(after.slice(3)).toMatchObject([cancelledV1, pendingV1]);
    expect(await cancel.data.audit(p1.id)).toEqual([cancelledEntry('pending')]);
    expect(await cancel.data.audit(c1.id)).toEqual([cancelledEntry('confirmed')]);
    expect(await cancel.data.audit(p2.id)).toEqual([cancelledEntry('pending')]);
    expect(await cancel.data.auditOfAll([z1.id, pe.id])).toEqual([]);

    // Step 3: showing the range again: no pending or confirmed booking is left
    const again = await owner.show(x, last);
    expect(again.verdict).toBe('HTTP 200 saved');
    expect(again.state.done).toEqual([]);
    await expect(owner.nothing).toHaveText(cancelTexts.nothing);
  },
);

// TC-11-13
// US-11/AK5: Když se seznam rezervací mezi zobrazením a potvrzením změnil (např. přibyla nová rezervace), pak se nezruší nic a aplikace ukáže nový seznam. (zdroj: M-12/AK2; neměnící se seznam se potvrdí)
test(
  'a change that does not touch the list does not stop the confirmation',
  { tag: ['@US-11', '@US-11/AK5', '@M-12/AK2', '@TC-11-13'] },
  async ({ cancel }) => {
    // Arrange: range X to X+1 with P1 and P2. The outside bookings Q1 and Q2 and the cancelled Z are written only after the list was shown,
    // but their days are checked before anything is written.
    const x = blockDay(13, 0);
    const last = shiftDay(x, 1);
    const service = await cancel.start(shiftDay(x, -2), shiftDay(x, 3));
    const p1 = await cancel.data.add({ service, term: pragueTerm(x, '09:00', '10:00'), status: 'pending' });
    const p2 = await cancel.data.add({ service, term: pragueTerm(last, '10:00', '11:00'), status: 'pending' });

    // Step 1: the owner shows the range
    const owner = await cancel.openPage();
    const shown = await owner.show(x, last);
    await cancel.data.requireOnlyOwn(shown.state.affected, x, last);
    expect(shown.verdict).toBe('HTTP 200 confirm');
    expect(shown.state.affected).toEqual([p1.id, p2.id]);

    // Step 2: bookings appear that are not in the list (two outside the range, one cancelled inside it)
    const q1 = await cancel.data.add({ service, term: pragueTerm(shiftDay(x, -2), '10:00', '11:00'), status: 'pending' });
    const q2 = await cancel.data.add({ service, term: pragueTerm(shiftDay(x, 3), '10:00', '11:00'), status: 'pending' });
    const z = await cancel.data.add({ service, term: pragueTerm(x, '13:00', '14:00'), status: 'cancelled' });

    // Step 3: "Zrušit vše": the list did not change, so P1 and P2 are cancelled
    const done = await owner.cancelAll();
    expect(done.verdict).toBe('HTTP 200 saved');
    expect(done.state.done).toEqual([p1.id, p2.id]);
    await expect(owner.count(2)).toBeVisible();
    await expect(owner.lines).toHaveText([lineOf(p1), lineOf(p2)]);
    expect(await cancel.data.states([p1.id, p2.id])).toMatchObject([cancelledByOwnerV2, cancelledByOwnerV2]);
    expect(await cancel.data.audit(p1.id)).toEqual([cancelledEntry('pending')]);
    expect(await cancel.data.audit(p2.id)).toEqual([cancelledEntry('pending')]);
    expect(await cancel.data.states([q1.id, q2.id, z.id])).toMatchObject([pendingV1, pendingV1, cancelledV1]);
    expect(await cancel.data.auditOfAll([q1.id, q2.id, z.id])).toEqual([]);
  },
);

// TC-11-14
// US-11/AK18: Když majitelka hromadně ruší vybrané dny a rezervace začíná večer před zvoleným rozmezím a končí v jeho prvním dni, pak je v seznamu ke zrušení a po potvrzení se zruší také. (zdroj: M-12/AK1; kód: repository.ts:39)
test(
  'a booking that starts the evening before the range and ends in its first day is listed and cancelled',
  { tag: ['@US-11', '@US-11/AK18', '@M-12/AK1', '@TC-11-14'] },
  async ({ cancel }) => {
    // Arrange: range X only. E (confirmed) from 23:30 of X-1 to 00:30 of X, P (pending) on X; F (pending) ends at 22:00 of X-1
    const x = blockDay(14, 0);
    const evening = shiftDay(x, -1);
    const service = await cancel.start(evening, x);
    const e = await cancel.data.add({ service, term: pragueTermAcross(evening, '23:30', x, '00:30'), status: 'confirmed' });
    const p = await cancel.data.add({ service, term: pragueTerm(x, '09:00', '10:00'), status: 'pending' });
    const f = await cancel.data.add({ service, term: pragueTerm(evening, '21:00', '22:00'), status: 'pending' });

    // Step 1: the owner shows day X: E and P, not F
    const owner = await cancel.openPage();
    const shown = await owner.show(x);
    await cancel.data.requireOnlyOwn(shown.state.affected, x, x);
    expect(shown.verdict).toBe('HTTP 200 confirm');
    expect(shown.state.affected).toEqual([e.id, p.id]);
    expect(shown.fingerprint.bookings).toEqual([[e.id, 1], [p.id, 1]]);
    await expect(owner.count(2)).toBeVisible();
    await expect(owner.lines).toHaveText([lineOf(e), lineOf(p)]);
    await expect(owner.lineOf(f.name)).toHaveCount(0);

    // Step 2: "Zrušit vše": E and P are cancelled by the owner and named; F stays
    const done = await owner.cancelAll();
    expect(done.verdict).toBe('HTTP 200 saved');
    expect(done.state.done).toEqual([e.id, p.id]);
    await expect(owner.lines).toHaveText([lineOf(e), lineOf(p)]);
    expect(await cancel.data.states([e.id, p.id])).toMatchObject([cancelledByOwnerV2, cancelledByOwnerV2]);
    expect(await cancel.data.audit(e.id)).toEqual([cancelledEntry('confirmed')]);
    expect(await cancel.data.audit(p.id)).toEqual([cancelledEntry('pending')]);
    expect(await cancel.data.states([f.id])).toMatchObject([pendingV1]);
    expect(await cancel.data.auditOfAll([f.id])).toEqual([]);
  },
);

// TC-11-15, round 1 (bookings that only touch the range from outside)
// US-11/AK18: Když majitelka hromadně ruší vybrané dny a rezervace začíná večer před zvoleným rozmezím a končí v jeho prvním dni, pak je v seznamu ke zrušení a po potvrzení se zruší také. (zdroj: M-12/AK1; kód: repository.ts:39)
test(
  'a booking that ends exactly at midnight of the first day and one that starts exactly at midnight after the last day are not cancelled',
  { tag: ['@US-11', '@US-11/AK18', '@M-12/AK1', '@TC-11-15'] },
  async ({ cancel }) => {
    // Arrange: range X to X+1 with P on X. G (confirmed) ends at 00:00 of X, I (pending) starts at 00:00 of X+2
    const x = blockDay(15, 0);
    const last = shiftDay(x, 1);
    const service = await cancel.start(shiftDay(x, -1), shiftDay(x, 2));
    const p = await cancel.data.add({ service, term: pragueTerm(x, '10:00', '11:00'), status: 'pending' });
    const g = await cancel.data.add({ service, term: pragueTerm(shiftDay(x, -1), '23:00', '24:00'), status: 'confirmed' });
    const i = await cancel.data.add({ service, term: pragueTerm(shiftDay(x, 2), '00:00', '01:00'), status: 'pending' });

    // Step 1 and 2: show the range and confirm
    const owner = await cancel.openPage();
    const shown = await owner.show(x, last);
    await cancel.data.requireOnlyOwn(shown.state.affected, x, last);
    expect(shown.verdict).toBe('HTTP 200 confirm');
    expect(shown.state.affected).toEqual([p.id]);
    await expect(owner.count(1)).toBeVisible();
    await expect(owner.lines).toHaveText([lineOf(p)]);
    const done = await owner.cancelAll();

    // Assert: only P is cancelled; G and I stay in version 1 without an audit entry
    expect(done.verdict).toBe('HTTP 200 saved');
    expect(done.state.done).toEqual([p.id]);
    expect(await cancel.data.states([p.id])).toMatchObject([cancelledByOwnerV2]);
    expect(await cancel.data.audit(p.id)).toEqual([cancelledEntry('pending')]);
    expect(await cancel.data.states([g.id, i.id])).toMatchObject([confirmedV1, pendingV1]);
    expect(await cancel.data.auditOfAll([g.id, i.id])).toEqual([]);
  },
);

// TC-11-15, round 2 (a booking that reaches over the end of the range)
// US-11/AK18: Když majitelka hromadně ruší vybrané dny a rezervace začíná večer před zvoleným rozmezím a končí v jeho prvním dni, pak je v seznamu ke zrušení a po potvrzení se zruší také. (zdroj: M-12/AK1; kód: repository.ts:39)
test(
  'a booking that starts on the last day of the range and ends after its midnight is cancelled',
  { tag: ['@US-11', '@US-11/AK18', '@M-12/AK1', '@TC-11-15'] },
  async ({ cancel }) => {
    // Arrange: range X to X+1 with P on X; H (pending) from 23:30 of X+1 to 00:30 of X+2. A later round has a block of days of its own.
    const x = blockDay(15, 0, 2);
    const last = shiftDay(x, 1);
    const service = await cancel.start(shiftDay(x, -1), shiftDay(x, 2));
    const p = await cancel.data.add({ service, term: pragueTerm(x, '10:00', '11:00'), status: 'pending' });
    const h = await cancel.data.add({ service, term: pragueTermAcross(last, '23:30', shiftDay(x, 2), '00:30'), status: 'pending' });

    // Step 1 and 2: show the range and confirm
    const owner = await cancel.openPage();
    const shown = await owner.show(x, last);
    await cancel.data.requireOnlyOwn(shown.state.affected, x, last);
    expect(shown.verdict).toBe('HTTP 200 confirm');
    expect(shown.state.affected).toEqual([p.id, h.id]);
    await expect(owner.count(2)).toBeVisible();
    await expect(owner.lines).toHaveText([lineOf(p), lineOf(h)]);
    const done = await owner.cancelAll();

    // Assert: P and H are cancelled by the owner, each with one audit entry
    expect(done.verdict).toBe('HTTP 200 saved');
    expect(done.state.done).toEqual([p.id, h.id]);
    expect(await cancel.data.states([p.id, h.id])).toMatchObject([cancelledByOwnerV2, cancelledByOwnerV2]);
    expect(await cancel.data.audit(p.id)).toEqual([cancelledEntry('pending')]);
    expect(await cancel.data.audit(h.id)).toEqual([cancelledEntry('pending')]);
  },
);
