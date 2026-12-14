// US-13 AK1, AK2, AK7: what the owner's form of blocks refuses and what it saves at the edges: a time off the 5 minute step (in the form and in a
// request sent from outside the browser), an end before or equal to the start, a block over midnight, and the times of the nights of the clock
// change (a time that does not exist or repeats is refused, a block over the missing or the repeated hour is saved with its real length).
// Test cases: docs/test-cases/US-13-zapis-a-ucinek-blokace.md (TC-13-04, TC-13-05, TC-13-14, TC-13-18, TC-13-19, TC-13-20).
// Every click or copy is judged by the answer of the server to that very request (HTTP 200 and the state with its code); what the page shows is
// read after it, and what is stored is read from the database (no new row, the count of the audit records of "Blokace přidána" unchanged).
import { OWNER_ERROR_TEXT, SAVED_TEXT } from '../../data/us13';
import { BlockForm } from '../../pages/us13-block-form';
import { clientAddressOf } from '../../support/audit';
import { captureOf, sendCopy, withBlock } from '../../support/us13-copies';
import { expect, test } from '../../support/us13-fixtures';
import { startClockChangeDay, startDay } from '../../support/us13-start';

// TC-13-04
// US-13/AK2: Když majitelka zablokuje úsek dne s časem, který není na 5minutovém kroku (např. 13:03–15:00), pak se blokace neuloží. (zdroj: M-5/AK1)
// Tady formulář: prohlížeč pole „Od“ označí, a když se jeho kontrola vypne, odmítne blokaci aplikace.
test(
  'a time off the 5 minute step is marked by the browser and refused by the application when the browser does not check',
  { tag: ['@US-13', '@US-13/AK2', '@M-5/AK1', '@TC-13-04'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact, us13 }) => {
    const { day } = await startDay({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact });
    const form = new BlockForm(page);
    await form.open();
    const createdBefore = await us13.auditCount('block.created');
    await us13.mark();

    // Step 1: the browser itself marks the field "Od" (13:03 is not on the step of 5 minutes)
    await form.fillBlock(day.iso, '13:03', '15:00');
    expect(await form.fromStepMismatch()).toBe(true);
    expect(await form.browserAcceptsForm()).toBe(false);
    // Steps 2 and 3: the check of the browser is off, the application decides
    await form.switchOffBrowserChecks();
    const refused = await form.submit();
    expect(refused.verdict).toBe('HTTP 200 error INVALID_INPUT');
    await expect(form.errorMessage).toHaveText(OWNER_ERROR_TEXT.INVALID_INPUT);
    expect(await us13.added()).toEqual([]);
    expect(await us13.auditCount('block.created')).toBe(createdBefore);

    // Step 4: the same block with 13:05 is saved, so only the time 13:03 was the cause
    await form.fillBlock(day.iso, '13:05', '15:00');
    const saved = await form.submit();
    expect(saved.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    await expect(form.rowOfBlock(day.iso, '13:05', '15:00')).toHaveCount(1);
    const added = await us13.added();
    expect(added.map((block) => [block.startsAt, block.endsAt])).toEqual([[`${day.iso} 13:05`, `${day.iso} 15:00`]]);
    expect(await us13.auditCount('block.created')).toBe(createdBefore + 1);
  },
);

// TC-13-05
// US-13/AK2: Když majitelka zablokuje úsek dne s časem, který není na 5minutovém kroku (např. 13:03–15:00), pak se blokace neuloží. (zdroj: M-5/AK1)
// Tady server: požadavek formuláře poslaný mimo prohlížeč s časem mimo krok nebo s prázdným časem se odmítne.
test(
  'the server refuses a time off the 5 minute step and an empty time sent from outside the browser, and writes nothing',
  { tag: ['@US-13', '@US-13/AK2', '@M-5/AK1', '@TC-13-05'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact, us13, extraHTTPHeaders }) => {
    const { day, day2 } = await startDay({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact });
    const form = new BlockForm(page);
    await form.open();

    // Step 1: a block of D2 written by the form is the request that is copied; the block is removed at once
    const createdBeforePreparation = await us13.auditCount('block.created');
    await us13.mark();
    const preparation = await form.submitBlock(day2.iso, '13:05', '15:00');
    const captured = await captureOf(preparation, clientAddressOf(extraHTTPHeaders));
    const removed = await form.remove(form.rowOfBlock(day2.iso, '13:05', '15:00'));
    await expect(form.rowOfBlock(day2.iso, '13:05', '15:00')).toHaveCount(0);
    // The counter works: the preparation raised it by one
    const createdAfterPreparation = await us13.auditCount('block.created');
    await us13.mark();

    // Step 2: five copies with D and a time the server must refuse
    const refusedValues = [
      { name: '(a) 13:03-15:00', from: '13:03', to: '15:00' },
      { name: '(b) 13:00-15:03', from: '13:00', to: '15:03' },
      { name: '(c) 13:07-15:00', from: '13:07', to: '15:00' },
      { name: '(d) empty from', from: '', to: '15:00' },
      { name: '(e) empty to', from: '13:00', to: '' },
    ];
    for (const { name, from, to } of refusedValues) {
      const reply = await sendCopy(withBlock(captured, { date: day.iso, from, to }), page.context().request);
      expect(`${name}: ${reply.verdict}`).toBe(`${name}: HTTP 200 error INVALID_INPUT`);
    }
    const blocksAfterRefusals = await us13.added();
    const createdAfterRefusals = await us13.auditCount('block.created');

    // Step 3: the control copy with 13:05-15:00 is saved, so only the time was the cause
    const control = await sendCopy(withBlock(captured, { date: day.iso, from: '13:05', to: '15:00' }), page.context().request);
    const blocksAfterControl = await us13.added();

    expect(preparation.verdict).toBe('HTTP 200 saved');
    expect(removed.verdict).toBe('HTTP 200 saved');
    expect(createdAfterPreparation).toBe(createdBeforePreparation + 1);
    expect(blocksAfterRefusals).toEqual([]);
    expect(createdAfterRefusals).toBe(createdAfterPreparation);
    expect(control.verdict).toBe('HTTP 200 saved');
    expect(blocksAfterControl.map((block) => [block.startsAt, block.endsAt])).toEqual([[`${day.iso} 13:05`, `${day.iso} 15:00`]]);
    expect(await us13.auditCount('block.created')).toBe(createdAfterRefusals + 1);
  },
);

// TC-13-14
// US-13/AK7: Když majitelka zadá blokaci s koncem dřív než začátek (15:00–13:00) nebo se stejným koncem jako začátek (13:00–13:00), pak se blokace neuloží. (zdroj: M-5/AK2)
// Konec před začátkem a stejný konec se odmítnou, konec o 5 minut později se uloží.
test(
  'a block that ends before it starts or at the same minute is refused, one that ends 5 minutes later is saved',
  { tag: ['@US-13', '@US-13/AK7', '@M-5/AK2', '@TC-13-14', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact, us13 }) => {
    const { day } = await startDay({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact });
    const form = new BlockForm(page);
    await form.open();
    const createdBefore = await us13.auditCount('block.created');
    await us13.mark();

    // Steps 1 and 2: 15:00-13:00 and 13:00-13:00 (both times are on the 5 minute step, so the browser lets them go); the message and the code
    // are the same, so the second click is proved by the answer of the server, not by the page
    const reversed = await form.submitBlock(day.iso, '15:00', '13:00');
    expect(reversed.verdict).toBe('HTTP 200 error BLOCK_ENDS_BEFORE_START');
    await expect(form.errorMessage).toHaveText(OWNER_ERROR_TEXT.BLOCK_ENDS_BEFORE_START);
    const equal = await form.submitBlock(day.iso, '13:00', '13:00');
    expect(equal.verdict).toBe('HTTP 200 error BLOCK_ENDS_BEFORE_START');
    await expect(form.errorMessage).toHaveText(OWNER_ERROR_TEXT.BLOCK_ENDS_BEFORE_START);
    expect(await us13.added()).toEqual([]);
    expect(await us13.auditCount('block.created')).toBe(createdBefore);

    // Step 3: 13:00-13:05 is saved
    const saved = await form.submitBlock(day.iso, '13:00', '13:05');
    expect(saved.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    await expect(form.rowOfBlock(day.iso, '13:00', '13:05')).toHaveCount(1);
    const added = await us13.added();
    expect(added.map((block) => [block.startsAt, block.endsAt])).toEqual([[`${day.iso} 13:00`, `${day.iso} 13:05`]]);
    expect(await us13.auditCount('block.created')).toBe(createdBefore + 1);
  },
);

// TC-13-18
// US-13/AK7: Když majitelka zadá blokaci s koncem dřív než začátek (15:00–13:00) nebo se stejným koncem jako začátek (13:00–13:00), pak se blokace neuloží. (zdroj: M-5/AK2)
// Hraniční případ: blokace přes půlnoc v témže dni (23:55 do 00:00 nebo 24:00) se neuloží.
test(
  'a block over midnight in one day is refused, 00:00 as the end is before the start and 24:00 is not a time',
  { tag: ['@US-13', '@US-13/AK7', '@M-5/AK2', '@TC-13-18'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact, us13, extraHTTPHeaders }) => {
    const { day, day2 } = await startDay({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact });
    const form = new BlockForm(page);
    await form.open();

    // Step 1: a block of D2 written by the form is the request that is copied; the block is removed at once
    await us13.mark();
    const preparation = await form.submitBlock(day2.iso, '13:05', '15:00');
    const captured = await captureOf(preparation, clientAddressOf(extraHTTPHeaders));
    const removed = await form.remove(form.rowOfBlock(day2.iso, '13:05', '15:00'));
    await expect(form.rowOfBlock(day2.iso, '13:05', '15:00')).toHaveCount(0);
    const createdAfterPreparation = await us13.auditCount('block.created');
    await us13.mark();

    // Step 2: 23:55-00:00 in the form (the browser lets both values go): the end is the midnight at the start of the same day
    const overMidnight = await form.submitBlock(day.iso, '23:55', '00:00');
    expect(overMidnight.verdict).toBe('HTTP 200 error BLOCK_ENDS_BEFORE_START');
    await expect(form.errorMessage).toHaveText(OWNER_ERROR_TEXT.BLOCK_ENDS_BEFORE_START);

    // Steps 3 and 4: copies with the end 24:00 (a value the pattern of the time does not accept); the body really carries 24:00
    const copyFrom2355 = withBlock(captured, { date: day.iso, from: '23:55', to: '24:00' });
    const copyFrom2350 = withBlock(captured, { date: day.iso, from: '23:50', to: '24:00' });
    expect(copyFrom2355.fieldValue('to')).toBe('24:00');
    expect(copyFrom2350.fieldValue('to')).toBe('24:00');
    const refused2355 = await sendCopy(copyFrom2355, page.context().request);
    const refused2350 = await sendCopy(copyFrom2350, page.context().request);
    const blocksAfterRefusals = await us13.added();
    const createdAfterRefusals = await us13.auditCount('block.created');

    // Step 5: the control copy 23:50-23:55 is saved, so the cause of the refusals was the value 24:00
    const control = await sendCopy(withBlock(captured, { date: day.iso, from: '23:50', to: '23:55' }), page.context().request);
    const blocksAfterControl = await us13.added();

    expect(preparation.verdict).toBe('HTTP 200 saved');
    expect(removed.verdict).toBe('HTTP 200 saved');
    expect(refused2355.verdict).toBe('HTTP 200 error INVALID_INPUT');
    expect(refused2350.verdict).toBe('HTTP 200 error INVALID_INPUT');
    expect(blocksAfterRefusals).toEqual([]);
    expect(createdAfterRefusals).toBe(createdAfterPreparation);
    expect(control.verdict).toBe('HTTP 200 saved');
    expect(blocksAfterControl.map((block) => [block.startsAt, block.endsAt])).toEqual([[`${day.iso} 23:50`, `${day.iso} 23:55`]]);
    expect(await us13.auditCount('block.created')).toBe(createdAfterRefusals + 1);
  },
);

// TC-13-19
// US-13/AK1: Když majitelka zablokuje úsek dne 13:00–15:00 (od–do po 5 minutách), pak se klientům čas v tomto úseku nenabídne a odeslání rezervace na něj neprojde. (zdroj: M-5, M-5/AK1)
// Hraniční případ: den jarní změny času. Časy se počítají v pražském čase: blokace přes přeskočenou hodinu trvá 60 minut, neexistující čas se odmítne.
test(
  'a block over the skipped hour of the change to summer time lasts 60 real minutes, a time that does not exist is refused',
  { tag: ['@US-13', '@US-13/AK1', '@M-5/AK1', '@TC-13-19', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testContact, us13 }) => {
    const { week } = await startClockChangeDay({ page, db, ownerPassword, testOwner, serverClock, testContact }, 'spring');
    const y = week.change.iso;
    const form = new BlockForm(page);
    await form.open();
    const createdBefore = await us13.auditCount('block.created');
    await us13.mark();

    // Step 1: 1:30 to 3:30 is saved and lasts 60 minutes (the hour from 2:00 to 3:00 does not exist)
    const saved = await form.submitBlock(y, '01:30', '03:30');
    expect(saved.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    const [block] = await us13.added();
    expect([block.startsAt, block.endsAt]).toEqual([`${y} 01:30`, `${y} 03:30`]);
    expect(await us13.lengthMinutes(block.id)).toBe(60);

    // Steps 2 to 4: 2:05 does not exist, also as the end and also in the reversed order (the refusal is for the time, not for the order)
    for (const [from, to] of [
      ['02:05', '03:30'],
      ['01:30', '02:05'],
      ['03:00', '02:05'],
    ]) {
      const refused = await form.submitBlock(y, from, to);
      expect(`${from}-${to}: ${refused.verdict}`).toBe(`${from}-${to}: HTTP 200 error TIME_NOT_OFFERED`);
      await expect(form.errorMessage).toHaveText(OWNER_ERROR_TEXT.TIME_NOT_OFFERED);
    }

    // Step 5: 2:03 is off the 5 minute step (the check of the browser is off so the form can be sent)
    await form.switchOffBrowserChecks();
    const offStep = await form.submitBlock(y, '02:03', '03:30');
    expect(offStep.verdict).toBe('HTTP 200 error INVALID_INPUT');
    await expect(form.errorMessage).toHaveText(OWNER_ERROR_TEXT.INVALID_INPUT);

    // Only the first block was written
    expect((await us13.added()).map((row) => row.id)).toEqual([block.id]);
    expect(await us13.auditCount('block.created')).toBe(createdBefore + 1);
  },
);

// TC-13-20
// US-13/AK1: Když majitelka zablokuje úsek dne 13:00–15:00 (od–do po 5 minutách), pak se klientům čas v tomto úseku nenabídne a odeslání rezervace na něj neprojde. (zdroj: M-5, M-5/AK1)
// Hraniční případ: den podzimní změny času. Blokace přes opakovanou hodinu trvá 180 minut, opakovaný čas se odmítne.
test(
  'a block over the repeated hour of the change to winter time lasts 180 real minutes, a time that repeats is refused',
  { tag: ['@US-13', '@US-13/AK1', '@M-5/AK1', '@TC-13-20'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testContact, us13 }) => {
    const { week } = await startClockChangeDay({ page, db, ownerPassword, testOwner, serverClock, testContact }, 'autumn');
    const y = week.change.iso;
    const form = new BlockForm(page);
    await form.open();
    const createdBefore = await us13.auditCount('block.created');
    await us13.mark();

    // Step 1: 1:30 to 3:30 is saved and lasts 180 minutes (the hour from 2:00 to 3:00 happens twice)
    const saved = await form.submitBlock(y, '01:30', '03:30');
    expect(saved.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    const [block] = await us13.added();
    expect([block.startsAt, block.endsAt]).toEqual([`${y} 01:30`, `${y} 03:30`]);
    expect(await us13.lengthMinutes(block.id)).toBe(180);

    // Steps 2 to 4: 2:05 happens twice, also as the end and also in the reversed order
    for (const [from, to] of [
      ['02:05', '03:30'],
      ['01:30', '02:05'],
      ['03:00', '02:05'],
    ]) {
      const refused = await form.submitBlock(y, from, to);
      expect(`${from}-${to}: ${refused.verdict}`).toBe(`${from}-${to}: HTTP 200 error TIME_NOT_OFFERED`);
      await expect(form.errorMessage).toHaveText(OWNER_ERROR_TEXT.TIME_NOT_OFFERED);
    }

    // Step 5: 2:03 is off the 5 minute step (the check of the browser is off so the form can be sent)
    await form.switchOffBrowserChecks();
    const offStep = await form.submitBlock(y, '02:03', '03:30');
    expect(offStep.verdict).toBe('HTTP 200 error INVALID_INPUT');
    await expect(form.errorMessage).toHaveText(OWNER_ERROR_TEXT.INVALID_INPUT);

    expect((await us13.added()).map((row) => row.id)).toEqual([block.id]);
    expect(await us13.auditCount('block.created')).toBe(createdBefore + 1);
  },
);
