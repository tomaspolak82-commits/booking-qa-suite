// US-11 AK1 and AK2: the first step of cancelling days only lists the pending and confirmed bookings of the days (their count, names and phones) and
// cancels nothing. Test cases: docs/test-cases/US-11-hromadne-zruseni.md (TC-11-01, 03, 04, 05, 06). Every test writes the bookings of its own block of
// days far ahead (BLOKOVÁNO when somebody else's booking is there) and removes them afterwards.
import { cancelTexts, cancelledV1, confirmedV1, pendingV1 } from '../../data/us11-cancel';
import { lineOf } from '../../support/us11-cancel-data';
import { blockDay, clockChangeDay, pragueTerm, shiftDay, utcHour } from '../../support/us11-cancel-days';
import { expect, test } from '../../support/us11-cancel-fixtures';

// TC-11-01
// US-11/AK1: Když majitelka vybere den, pak aplikace ukáže počet a seznam čekajících a potvrzených rezervací toho dne a zeptá se; do potvrzení se nic nezruší. (zdroj: M-12, M-12/AK1)
test(
  'showing one day lists its pending and confirmed bookings with their count, asks and cancels nothing',
  { tag: ['@US-11', '@US-11/AK1', '@M-12/AK1', '@TC-11-01'] },
  async ({ cancel }) => {
    // Arrange: P pending, C confirmed (at the client's home) and Z cancelled on day X, N pending on the next day
    const x = blockDay(1, 0);
    const service = await cancel.start(x, shiftDay(x, 1));
    const p = await cancel.data.add({ service, term: pragueTerm(x, '09:00', '10:00'), status: 'pending' });
    const c = await cancel.data.add({ service, term: pragueTerm(x, '11:00', '12:00'), status: 'confirmed', location: 'client_home' });
    const z = await cancel.data.add({ service, term: pragueTerm(x, '13:00', '14:00'), status: 'cancelled' });
    const n = await cancel.data.add({ service, term: pragueTerm(shiftDay(x, 1), '09:00', '10:00'), status: 'pending' });
    const all = [p.id, c.id, z.id, n.id];

    // Act: only the first day, "Ukázat rezervace"
    const owner = await cancel.openPage();
    const shown = await owner.show(x);

    // Assert: the answer asks (state confirm) with the fingerprint of the day and of P and C in version 1; the page lists exactly P and C
    await cancel.data.requireOnlyOwn(shown.state.affected, x, x);
    expect(shown.verdict).toBe('HTTP 200 confirm');
    expect(shown.state.affected).toEqual([p.id, c.id]);
    expect(shown.fingerprint).toEqual({ operation: 'cancelRange', first: x, last: x, bookings: [[p.id, 1], [c.id, 1]] });
    await expect(owner.count(2)).toBeVisible();
    await expect(owner.lines).toHaveText([lineOf(p), lineOf(c)]);
    await expect(owner.lineOf(z.name)).toHaveCount(0);
    await expect(owner.lineOf(n.name)).toHaveCount(0);
    await expect(owner.cancelAllButton).toBeVisible();
    expect(await cancel.data.states(all)).toMatchObject([pendingV1, confirmedV1, cancelledV1, pendingV1]);
    expect(await cancel.data.auditOfAll(all)).toEqual([]);

    // Step 4: the owner leaves for another page of the administration and comes back: an empty form, no list, no "Zrušit vše"
    await owner.leaveAndComeBack();
    await expect(owner.firstDayField).toHaveValue('');
    await expect(owner.lastDayField).toHaveValue('');
    await expect(owner.lines).toHaveCount(0);
    await expect(owner.cancelAllButton).toHaveCount(0);
    expect(await cancel.data.states(all)).toMatchObject([pendingV1, confirmedV1, cancelledV1, pendingV1]);
  },
);

// TC-11-03
// US-11/AK1: Když majitelka vybere den, pak aplikace ukáže počet a seznam čekajících a potvrzených rezervací toho dne a zeptá se; do potvrzení se nic nezruší. (zdroj: M-12, M-12/AK1; prázdný seznam je z kódu: api.ts:788)
test(
  'a day without pending and confirmed bookings cancels nothing and the page says so',
  { tag: ['@US-11', '@US-11/AK1', '@M-12/AK1', '@TC-11-03'] },
  async ({ cancel }) => {
    // Arrange: day X is empty, day Y (three days later) has only a cancelled booking Z
    const x = blockDay(3, 0);
    const y = shiftDay(x, 3);
    const service = await cancel.start(x, y);
    const z = await cancel.data.add({ service, term: pragueTerm(y, '10:00', '11:00'), status: 'cancelled' });
    const owner = await cancel.openPage();

    // Step 1: only day X: nothing to cancel, so there is no list and nothing to confirm
    const emptyDay = await owner.show(x);
    expect(emptyDay.verdict).toBe('HTTP 200 saved');
    expect(emptyDay.state.done).toEqual([]);
    await expect(owner.nothing).toHaveText(cancelTexts.nothing);
    await expect(owner.list).toHaveCount(0);
    await expect(owner.cancelAllButton).toHaveCount(0);

    // Step 2: only day Y: the cancelled booking does not count
    const onlyCancelled = await owner.show(y);
    expect(onlyCancelled.verdict).toBe('HTTP 200 saved');
    expect(onlyCancelled.state.done).toEqual([]);
    await expect(owner.nothing).toHaveText(cancelTexts.nothing);
    await expect(owner.list).toHaveCount(0);
    await expect(owner.cancelAllButton).toHaveCount(0);

    // Assert: Z is still cancelled in version 1 and nothing was written to the audit
    expect(await cancel.data.states([z.id])).toMatchObject([cancelledV1]);
    expect(await cancel.data.auditOfAll([z.id])).toEqual([]);
  },
);

// TC-11-04
// US-11/AK2: Když majitelka vybere rozmezí dní (první a poslední den), pak seznam obsahuje čekající a potvrzené rezervace všech dnů v rozmezí. (zdroj: M-12)
test(
  'a range of days lists the pending and confirmed bookings of all its days in the order of their start',
  { tag: ['@US-11', '@US-11/AK2', '@M-12', '@TC-11-04'] },
  async ({ cancel }) => {
    // Arrange: range X to X+2 with P1, C1, P2 and a cancelled Z1; Pd the day before and Pe the day after the range
    const x = blockDay(4, 0);
    const service = await cancel.start(shiftDay(x, -1), shiftDay(x, 3));
    const p1 = await cancel.data.add({ service, term: pragueTerm(x, '09:00', '10:00'), status: 'pending' });
    const c1 = await cancel.data.add({ service, term: pragueTerm(shiftDay(x, 1), '11:00', '12:00'), status: 'confirmed' });
    const z1 = await cancel.data.add({ service, term: pragueTerm(shiftDay(x, 1), '13:00', '14:00'), status: 'cancelled' });
    const p2 = await cancel.data.add({ service, term: pragueTerm(shiftDay(x, 2), '15:00', '16:00'), status: 'pending' });
    const pd = await cancel.data.add({ service, term: pragueTerm(shiftDay(x, -1), '10:00', '11:00'), status: 'pending' });
    const pe = await cancel.data.add({ service, term: pragueTerm(shiftDay(x, 3), '10:00', '11:00'), status: 'pending' });
    const all = [p1.id, c1.id, z1.id, p2.id, pd.id, pe.id];

    // Act: the first and the last day of the range
    const owner = await cancel.openPage();
    const shown = await owner.show(x, shiftDay(x, 2));

    // Assert: three bookings in the order of their start, none of Z1, Pd and Pe; nothing is cancelled
    await cancel.data.requireOnlyOwn(shown.state.affected, x, shiftDay(x, 2));
    expect(shown.verdict).toBe('HTTP 200 confirm');
    expect(shown.state.affected).toEqual([p1.id, c1.id, p2.id]);
    await expect(owner.count(3)).toBeVisible();
    await expect(owner.lines).toHaveText([lineOf(p1), lineOf(c1), lineOf(p2)]);
    expect(await cancel.data.states(all)).toMatchObject([pendingV1, confirmedV1, cancelledV1, pendingV1, pendingV1, pendingV1]);
    expect(await cancel.data.auditOfAll(all)).toEqual([]);
  },
);

// TC-11-05
// US-11/AK2: Když majitelka vybere rozmezí dní (první a poslední den), pak seznam obsahuje čekající a potvrzené rezervace všech dnů v rozmezí. (zdroj: M-12; dny jsou pražské dny od půlnoci do půlnoci, R-16)
test(
  'the range takes the booking that starts at midnight of its first day and the one that ends at midnight after its last day, not the neighbours',
  { tag: ['@US-11', '@US-11/AK2', '@M-12', '@TC-11-05'] },
  async ({ cancel }) => {
    // Arrange: range X to X+1; A1 starts at 00:00 of X, A2 is the last hour of X+1; B1 is the day before, B2 starts at 00:00 of X+2
    const x = blockDay(5, 0);
    const last = shiftDay(x, 1);
    const service = await cancel.start(shiftDay(x, -1), shiftDay(x, 2));
    const a1 = await cancel.data.add({ service, term: pragueTerm(x, '00:00', '01:00'), status: 'pending' });
    const a2 = await cancel.data.add({ service, term: pragueTerm(last, '23:00', '24:00'), status: 'pending' });
    const b1 = await cancel.data.add({ service, term: pragueTerm(shiftDay(x, -1), '22:00', '23:00'), status: 'pending' });
    const b2 = await cancel.data.add({ service, term: pragueTerm(shiftDay(x, 2), '00:00', '01:00'), status: 'pending' });
    const all = [a1.id, a2.id, b1.id, b2.id];

    // Act
    const owner = await cancel.openPage();
    const shown = await owner.show(x, last);

    // Assert: A1 and A2 are listed, B1 and B2 are not (the boundaries are sharp); the fingerprint holds exactly A1 and A2
    await cancel.data.requireOnlyOwn(shown.state.affected, x, last);
    expect(shown.verdict).toBe('HTTP 200 confirm');
    expect(shown.state.affected).toEqual([a1.id, a2.id]);
    expect(shown.fingerprint.bookings).toEqual([[a1.id, 1], [a2.id, 1]]);
    await expect(owner.count(2)).toBeVisible();
    await expect(owner.lines).toHaveText([lineOf(a1), lineOf(a2)]);
    expect(await cancel.data.states(all)).toMatchObject([pendingV1, pendingV1, pendingV1, pendingV1]);
    expect(await cancel.data.auditOfAll(all)).toEqual([]);
  },
);

// TC-11-06, round 1 (spring)
// US-11/AK2: Když majitelka vybere rozmezí dní (první a poslední den), pak seznam obsahuje čekající a potvrzené rezervace všech dnů v rozmezí. (zdroj: M-12; pražský den od půlnoci do půlnoci i v den přechodu času, R-16)
test(
  'on the day the clock goes to summer time the day is counted from Prague midnight to midnight',
  { tag: ['@US-11', '@US-11/AK2', '@M-12', '@TC-11-06'] },
  async ({ cancel }) => {
    // Arrange: the last Sunday of March (the day has 23 hours). All terms are instants in UTC, each one hour long.
    const s = clockChangeDay(2);
    const dayBefore = shiftDay(s, -1);
    const service = await cancel.start(s, shiftDay(s, 1));
    const s1 = await cancel.data.add({ service, term: utcHour(dayBefore, '23:00'), status: 'pending' });
    const s2 = await cancel.data.add({ service, term: utcHour(s, '01:00'), status: 'pending' });
    const s3 = await cancel.data.add({ service, term: utcHour(s, '21:00'), status: 'pending' });
    const sb = await cancel.data.add({ service, term: utcHour(dayBefore, '22:00'), status: 'pending' });
    const sc = await cancel.data.add({ service, term: utcHour(s, '22:00'), status: 'pending' });
    const all = [s1.id, s2.id, s3.id, sb.id, sc.id];

    // Act: only the day of the change
    const owner = await cancel.openPage();
    const shown = await owner.show(s);

    // Assert: S1, S2 and S3 (first hour, the hour after the missing one, last hour); not Sb (the hour before the day) and not Sc (starts at 00:00 of the next day)
    await cancel.data.requireOnlyOwn(shown.state.affected, s, s);
    expect(shown.verdict).toBe('HTTP 200 confirm');
    expect(shown.state.affected).toEqual([s1.id, s2.id, s3.id]);
    expect(shown.fingerprint.bookings).toEqual([[s1.id, 1], [s2.id, 1], [s3.id, 1]]);
    await expect(owner.count(3)).toBeVisible();
    await expect(owner.lines).toHaveText([lineOf(s1), lineOf(s2), lineOf(s3)]);
    expect(await cancel.data.states(all)).toMatchObject([pendingV1, pendingV1, pendingV1, pendingV1, pendingV1]);
    expect(await cancel.data.auditOfAll(all)).toEqual([]);
  },
);

// TC-11-06, round 2 (autumn)
// US-11/AK2: Když majitelka vybere rozmezí dní (první a poslední den), pak seznam obsahuje čekající a potvrzené rezervace všech dnů v rozmezí. (zdroj: M-12; pražský den od půlnoci do půlnoci i v den přechodu času, R-16)
test(
  'on the day the clock goes back to winter time the day is counted from Prague midnight to midnight',
  { tag: ['@US-11', '@US-11/AK2', '@M-12', '@TC-11-06'] },
  async ({ cancel }) => {
    // Arrange: the last Sunday of October (the day has 25 hours). A2 and A3 have the same Prague wall-clock start 02:30, one hour apart.
    const a = clockChangeDay(9);
    const dayBefore = shiftDay(a, -1);
    const service = await cancel.start(a, shiftDay(a, 1));
    const a1 = await cancel.data.add({ service, term: utcHour(dayBefore, '22:00'), status: 'pending' });
    const a2 = await cancel.data.add({ service, term: utcHour(a, '00:30'), status: 'pending' });
    const a3 = await cancel.data.add({ service, term: utcHour(a, '01:30'), status: 'pending' });
    const a4 = await cancel.data.add({ service, term: utcHour(a, '22:00'), status: 'pending' });
    const ab = await cancel.data.add({ service, term: utcHour(dayBefore, '21:00'), status: 'pending' });
    const ac = await cancel.data.add({ service, term: utcHour(a, '23:00'), status: 'pending' });
    const all = [a1.id, a2.id, a3.id, a4.id, ab.id, ac.id];

    // Before the action: the database holds two different starts for A2 and A3 (00:30 UTC and 01:30 UTC)
    const stored = await cancel.data.states([a2.id, a3.id]);
    expect(stored[1].startsAtMs - stored[0].startsAtMs).toBe(60 * 60 * 1000);

    // Act: only the day of the change
    const owner = await cancel.openPage();
    const shown = await owner.show(a);

    // Assert: A1 to A4 (the first hour, both hours of 02:30 and the last hour); not Ab (the hour before the day) and not Ac (starts at 00:00 of the next day)
    await cancel.data.requireOnlyOwn(shown.state.affected, a, a);
    expect(shown.verdict).toBe('HTTP 200 confirm');
    expect(shown.state.affected).toEqual([a1.id, a2.id, a3.id, a4.id]);
    expect(shown.fingerprint.bookings).toEqual([[a1.id, 1], [a2.id, 1], [a3.id, 1], [a4.id, 1]]);
    await expect(owner.count(4)).toBeVisible();
    await expect(owner.lines).toHaveText([lineOf(a1), lineOf(a2), lineOf(a3), lineOf(a4)]);
    expect(await cancel.data.states(all)).toMatchObject([pendingV1, pendingV1, pendingV1, pendingV1, pendingV1, pendingV1]);
    expect(await cancel.data.auditOfAll(all)).toEqual([]);
  },
);
