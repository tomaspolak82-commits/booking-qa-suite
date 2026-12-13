// TK-02 AK10 (services): Když se operace z AK6 pošle s hlavičkou Origin cizího webu, pak server vrátí chybu a nic se nezmění, i když je cookie platná.
// (zdroj: M-7/AK3, Z-3/AK1)
// Test case: docs/test-cases/TK-02-ochrana-formularu.md (TC-02-81).
import { FOREIGN_ORIGIN } from '../../data/tk02';
import { FormsCapture } from '../../pages/tk02-forms-capture';
import { clientAddressOf } from '../../support/audit';
import { signInOwner } from '../../support/overview-session';
import { uniqueName } from '../../support/services';
import { judgeControl, Probe, refusal } from '../../support/tk02-forms-judge';
import { expect, test } from '../../support/tk02-forms-fixtures';

// TC-02-81
// TK-02/AK10: Když se operace z AK6 pošle s hlavičkou Origin cizího webu, pak server vrátí chybu a nic se nezmění, i když je cookie platná.
test(
  'adding, editing, switching off, switching on and deleting a service with a foreign Origin change nothing, though the cookie is valid',
  { tag: ['@TK-02', '@TK-02/AK10', '@M-7/AK3', '@Z-3/AK1', '@TC-02-81'] },
  async ({ page, context, playwright, extraHTTPHeaders, ownerPassword, testOwner, records, tdb }, testInfo) => {
    // Arrange: S1 (on) and S2 (off) are the targets; the samples are other services, so the targets are never touched by the browser
    const s1 = await records.service();
    const s2 = await records.service({ active: false });
    const sampleOn = await records.service();
    const sampleOff = await records.service({ active: false });
    const newName = uniqueName('QA Sprava nova sluzba');
    records.trackServiceName(newName);
    await signInOwner(page, ownerPassword, testOwner);

    // Step 1: the rows of S1 and S2 and the number of audit rows
    const s1Before = await tdb.service(s1.id);
    const s2Before = await tdb.service(s2.id);
    expect(s1Before, 'the row of S1').not.toBe('none');
    expect(s2Before, 'the row of S2').not.toBe('none');

    // Step 2: the owner's five operations in the browser, captured (the sending is cancelled before it reaches the server)
    const capture = new FormsCapture(context, clientAddressOf(extraHTTPHeaders));
    const add = await capture.serviceAdd();
    const edit = await capture.serviceSave(sampleOn.name);
    const switchOff = await capture.serviceDeactivate(sampleOn.name);
    const switchOn = await capture.serviceActivate(sampleOff.name);
    const remove = await capture.serviceDelete(sampleOn.name);

    // Step 3: the copies with distinguishable values, aimed at N, S1, S1, S2 and S1
    const changed = { name: uniqueName('QA Sprava zmena'), description: uniqueName('QA Sprava zmena popis'), durationMinutes: '45', priceCzk: '650' };
    const steps = [
      { label: 'adding N', copy: add.withFields({ ...changed, name: newName }), target: async () => String(await tdb.serviceCountNamed(newName)) },
      { label: 'editing S1', copy: edit.withFields({ serviceId: s1.id, ...changed }), target: () => tdb.service(s1.id) },
      { label: 'switching S1 off', copy: switchOff.withFields({ serviceId: s1.id }), target: () => tdb.service(s1.id) },
      { label: 'switching S2 on', copy: switchOn.withFields({ serviceId: s2.id }), target: () => tdb.service(s2.id) },
      { label: 'deleting S1', copy: remove.withFields({ serviceId: s1.id }), target: () => tdb.service(s1.id) },
    ];
    const probe = new Probe(playwright, tdb);
    const hidden = [s1.name, s1.description, s2.name, s2.description];
    const layers: string[] = [];
    for (const step of steps) {
      const sent = await probe.send(step.copy.withOrigin(FOREIGN_ORIGIN), step.target);
      // Step 4: the answer holds nothing of S1 and S2 (the values the sender did not send himself)
      const verdict = refusal(sent, { shape: 'with state', frameworkAllowed: true, hidden });
      expect(verdict.problems, `${step.label} with a foreign Origin`).toEqual([]);
      layers.push(`${step.label}: ${verdict.layer}`);
    }
    await testInfo.attach('refused-by', { body: layers.join('\n'), contentType: 'text/plain' });

    // Assert: S1 and S2 are as written in step 1, N does not exist
    expect(await tdb.service(s1.id), 'S1 after the five requests').toBe(s1Before);
    expect(await tdb.service(s2.id), 'S2 after the five requests').toBe(s2Before);
    expect(await tdb.serviceCountNamed(newName), 'service N after the five requests').toBe(0);

    // Step 5 (control): the same copies with the Origin of the site are carried out
    for (const step of steps) {
      const reply = await step.copy.withOrigin(step.copy.ownOrigin).send(playwright);
      expect(judgeControl(reply, { kind: 'saved' }), `${step.label} with the Origin of the site`).toEqual([]);
    }
    expect(await tdb.serviceCountNamed(newName), 'service N after the control').toBe(1);
    expect(await tdb.service(s1.id), 'S1 after its deletion in the control').toBe('none');
  },
);
