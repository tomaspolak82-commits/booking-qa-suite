// US-11 AK1 and AK2 at the level of the request (vrstva API): what the server does with a request of the form that is copied and changed outside the
// browser. Test cases: docs/test-cases/US-11-hromadne-zruseni.md (TC-11-02, TC-11-07). The answers are read as a structured result (status, code,
// fingerprint, ids), the database is the proof of what was and was not cancelled.
import { CANCEL_CODES, cancelledByOwnerV2, cancelledV1, confirmedV1, pendingV1 } from '../../data/us11-cancel';
import { blockDay, pragueTerm, shiftDay } from '../../support/us11-cancel-days';
import { expect, test } from '../../support/us11-cancel-fixtures';

// TC-11-02
// US-11/AK1: Když majitelka vybere den, pak aplikace ukáže počet a seznam čekajících a potvrzených rezervací toho dne a zeptá se; do potvrzení se nic nezruší. (zdroj: M-12, M-12/AK1)
test(
  'a request to cancel without a valid confirmation cancels nothing and the server asks again',
  { tag: ['@US-11', '@US-11/AK1', '@M-12/AK1', '@TC-11-02', '@core'] },
  async ({ cancel }) => {
    // Arrange: P pending, C confirmed and Z cancelled on day X
    const x = blockDay(2, 0);
    const service = await cancel.start(x, x);
    const p = await cancel.data.add({ service, term: pragueTerm(x, '09:00', '10:00'), status: 'pending' });
    const c = await cancel.data.add({ service, term: pragueTerm(x, '11:00', '12:00'), status: 'confirmed', location: 'client_home' });
    const z = await cancel.data.add({ service, term: pragueTerm(x, '13:00', '14:00'), status: 'cancelled' });
    const all = [p.id, c.id, z.id];

    // Step 1 and 2: the owner shows the day; the request of "Zrušit vše" is caught and its sending from the browser is cancelled
    const owner = await cancel.openPage();
    const shown = await owner.show(x);
    await cancel.data.requireOnlyOwn(shown.state.affected, x, x);
    expect(shown.verdict).toBe('HTTP 200 confirm');
    expect(shown.state.affected).toEqual([p.id, c.id]);
    const captured = await cancel.copyOf(await owner.captureCancelAll());
    expect(captured.fieldValue('confirm')).toBe(shown.state.fingerprint);
    expect(await cancel.data.states(all)).toMatchObject([pendingV1, confirmedV1, cancelledV1]);

    // Step 3 to 5: the same request without the confirmation, with an empty one and with "x": the server asks again with the same fingerprint
    const refused = [captured.without('confirm'), captured.withFields({ confirm: '' }), captured.withFields({ confirm: 'x' })];
    for (const copy of refused) {
      const reply = await copy.send(cancel.api);
      expect(reply.verdict).toBe('HTTP 200 confirm');
      expect(reply.state.code).toBeUndefined();
      expect(reply.state.fingerprint).toBe(shown.state.fingerprint);
      expect(await cancel.data.states(all)).toMatchObject([pendingV1, confirmedV1, cancelledV1]);
      expect(await cancel.data.auditOfAll(all)).toEqual([]);
    }

    // Step 6: the original request, unchanged: now P and C are cancelled by the owner in version 2, Z stays as it was
    const done = await captured.send(cancel.api);
    expect(done.verdict).toBe('HTTP 200 saved');
    expect(done.state.done).toEqual([p.id, c.id]);
    expect(await cancel.data.states(all)).toMatchObject([cancelledByOwnerV2, cancelledByOwnerV2, cancelledV1]);
  },
);

// TC-11-07
// US-11/AK2: Když majitelka vybere rozmezí dní (první a poslední den), pak seznam obsahuje čekající a potvrzené rezervace všech dnů v rozmezí. (zdroj: M-12; chyby neplatného rozmezí jsou z kódu: api.ts:777, 780)
test(
  'an invalid range cancels nothing, lists nothing and the server answers with an error',
  { tag: ['@US-11', '@US-11/AK2', '@M-12', '@TC-11-07'] },
  async ({ cancel }) => {
    // Arrange: P pending on day X, Pd pending on the day before
    const x = blockDay(7, 0);
    const before = shiftDay(x, -1);
    const service = await cancel.start(before, x);
    const p = await cancel.data.add({ service, term: pragueTerm(x, '10:00', '11:00'), status: 'pending' });
    const pd = await cancel.data.add({ service, term: pragueTerm(before, '10:00', '11:00'), status: 'pending' });
    const both = [p.id, pd.id];

    // Step 1: the owner shows day X and the request is kept
    const owner = await cancel.openPage();
    const shown = await owner.show(x);
    await cancel.data.requireOnlyOwn(shown.state.affected, x, x);
    expect(shown.verdict).toBe('HTTP 200 confirm');
    const original = await cancel.copyOf(shown.browserRequest);

    // Step 2 to 7: copies with a range that is not valid; the last one shows that the day is checked before the order of the days
    const year = x.slice(0, 4);
    const invalid: { fields: Record<string, string>; code: string }[] = [
      { fields: { from: x, to: before }, code: CANCEL_CODES.endsBeforeStart },
      { fields: { from: '' }, code: CANCEL_CODES.invalidInput },
      { fields: { from: 'neplatne' }, code: CANCEL_CODES.invalidInput },
      { fields: { from: `${year}-02-30` }, code: CANCEL_CODES.invalidInput },
      { fields: { from: x, to: 'zitra' }, code: CANCEL_CODES.invalidInput },
      { fields: { from: x, to: '0000-00-00' }, code: CANCEL_CODES.invalidInput },
    ];
    for (const attempt of invalid) {
      const reply = await original.withFields(attempt.fields).send(cancel.api);
      expect(reply.verdict).toBe(`HTTP 200 error ${attempt.code}`);
      expect(reply.state.affected).toBeUndefined();
      expect(reply.state.done).toBeUndefined();
      expect(reply.state.fingerprint).toBeUndefined();
      expect(await cancel.data.states(both)).toMatchObject([pendingV1, pendingV1]);
      expect(await cancel.data.auditOfAll(both)).toEqual([]);
    }

    // Step 8: the original request, unchanged: the list with P only
    const valid = await original.send(cancel.api);
    expect(valid.verdict).toBe('HTTP 200 confirm');
    expect(valid.state.affected).toEqual([p.id]);
    expect(await cancel.data.states(both)).toMatchObject([pendingV1, pendingV1]);
    expect(await cancel.data.auditOfAll(both)).toEqual([]);
  },
);
