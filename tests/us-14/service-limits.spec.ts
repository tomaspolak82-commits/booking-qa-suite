// US-14 AK3 to AK8: the limits of the four values of a service. A valid value is saved (the database proves it), an invalid one is
// refused by the application (the answer of the server is an error INVALID_INPUT, the database keeps the old value). Every
// submission is awaited with its own answer, because the message of the earlier one stays on the page until a new answer comes.
// Test cases: docs/test-cases/US-14-sprava-sluzeb.md (TC-14-03 to TC-14-10).
import { serviceTexts } from '../../data/service-management';
import { expect, test } from '../../support/service-fixtures';
import { textOfLength } from '../../support/managed-services';
import { uniqueName, type PreparedService } from '../../support/services';

const INVALID = { status: 'error', code: 'INVALID_INPUT' };

// The whole row of a prepared service as the database must still hold it after a refused edit.
const rowOf = (service: PreparedService) => ({
  id: service.id,
  name: service.name,
  description: service.description,
  durationMinutes: service.durationMinutes,
  priceCzk: service.priceCzk,
  active: service.active,
});

// TC-14-03
// US-14/AK3: Když majitelka zadá délku služby 15 nebo 240 minut, pak se uloží; délka 10, 245 nebo 17 minut se neuloží. (zdroj: M-7/AK2)
test(
  'duration of 15 and of 240 minutes is saved',
  { tag: ['@US-14', '@US-14/AK3', '@M-7/AK2', '@TC-14-03'] },
  async ({ managedServices, ownerServices }) => {
    const name = uniqueName('Nova sluzba delka');
    managedServices.track(name);
    expect(await ownerServices.open()).toBe(200);

    // Step 1: a new service with 15 minutes
    const form = ownerServices.newService;
    await form.fill({ name, description: 'Popis služby.', durationMinutes: '15', priceCzk: '900' });
    const first = await form.submit();
    expect(await first.answer.state()).toEqual({ status: 'saved' });
    await expect(form.savedMessage).toHaveText(serviceTexts.saved);
    const rows = await managedServices.rowsByName(name);
    expect(rows).toHaveLength(1);
    expect(rows[0].durationMinutes).toBe(15);

    // Step 2: the same service (found by id) with 240 minutes
    const area = ownerServices.serviceById(rows[0].id);
    await area.fill({ durationMinutes: '240' });
    const second = await area.submit();
    expect(await second.answer.state()).toEqual({ status: 'saved' });
    await expect(area.savedMessage).toHaveText(serviceTexts.saved);
    expect((await managedServices.rowById(rows[0].id))?.durationMinutes).toBe(240);
  },
);

// TC-14-04
// US-14/AK3: Když majitelka zadá délku služby 15 nebo 240 minut, pak se uloží; délka 10, 245 nebo 17 minut (mimo rozsah nebo mimo krok 5 minut) se neuloží. (zdroj: M-7/AK2)
test(
  'duration of 10, 245 and 17 minutes is not saved',
  { tag: ['@US-14', '@US-14/AK3', '@M-7/AK2', '@TC-14-04', '@core'] },
  async ({ testServices, managedServices, ownerServices }) => {
    const service = await testServices.create({ name: uniqueName('QA Sluzba delka'), description: 'Popis služby.', durationMinutes: 60, priceCzk: 800, active: true });
    expect(await ownerServices.open()).toBe(200);
    const area = ownerServices.serviceById(service.id);

    // Steps 1 to 3: below the range, above the range, inside the range but not in steps of 5
    for (const duration of ['10', '245', '17']) {
      // A fresh load of the page before each step: a message of an earlier step stays on the page until a new answer comes and
      // cannot be told from this one, so the message read below is this step's own.
      expect(await ownerServices.open()).toBe(200);
      await area.fill({ durationMinutes: duration });
      const { answer } = await area.submit();
      expect(await answer.state(), `answer for ${duration}`).toEqual(INVALID);
      await expect(area.errorMessage).toHaveText(serviceTexts.invalidInput);
      expect(await managedServices.rowById(service.id), `database after ${duration}`).toMatchObject(rowOf(service));
    }
  },
);

// TC-14-05
// US-14/AK4: Když majitelka zadá cenu 0 nebo 20 000 Kč, pak se uloží; cena −1 nebo 20 001 se neuloží. (zdroj: M-7/AK2)
test(
  'price of 0 and of 20 000 CZK is saved',
  { tag: ['@US-14', '@US-14/AK4', '@M-7/AK2', '@TC-14-05'] },
  async ({ managedServices, ownerServices }) => {
    const name = uniqueName('Nova sluzba cena');
    managedServices.track(name);
    expect(await ownerServices.open()).toBe(200);

    // Step 1: a new service for 0 CZK
    const form = ownerServices.newService;
    await form.fill({ name, description: 'Popis služby.', durationMinutes: '60', priceCzk: '0' });
    const first = await form.submit();
    expect(await first.answer.state()).toEqual({ status: 'saved' });
    await expect(form.savedMessage).toHaveText(serviceTexts.saved);
    const rows = await managedServices.rowsByName(name);
    expect(rows).toHaveLength(1);
    expect(rows[0].priceCzk).toBe(0);

    // Step 2: the same service for 20 000 CZK (written without a space: the field takes digits only)
    const area = ownerServices.serviceById(rows[0].id);
    await area.fill({ priceCzk: '20000' });
    const second = await area.submit();
    expect(await second.answer.state()).toEqual({ status: 'saved' });
    await expect(area.savedMessage).toHaveText(serviceTexts.saved);
    expect((await managedServices.rowById(rows[0].id))?.priceCzk).toBe(20000);
  },
);

// TC-14-06
// US-14/AK4: Když majitelka zadá cenu 0 nebo 20 000 Kč, pak se uloží; cena −1 nebo 20 001 se neuloží. (zdroj: M-7/AK2)
test(
  'price of -1 and of 20 001 CZK is not saved, also for a new service',
  { tag: ['@US-14', '@US-14/AK4', '@M-7/AK2', '@TC-14-06'] },
  async ({ testServices, managedServices, ownerServices }) => {
    const service = await testServices.create({ name: uniqueName('QA Sluzba cena'), description: 'Popis služby.', durationMinutes: 60, priceCzk: 800, active: true });
    const newName = uniqueName('Nova sluzba cena');
    managedServices.track(newName);
    expect(await ownerServices.open()).toBe(200);
    const area = ownerServices.serviceById(service.id);

    // Steps 1 and 2: an edit with a negative price and with a price above the range
    for (const price of ['-1', '20001']) {
      // A fresh load before each step, so the message read below cannot be left from the step before
      expect(await ownerServices.open()).toBe(200);
      await area.fill({ priceCzk: price });
      const { answer } = await area.submit();
      expect(await answer.state(), `answer for ${price}`).toEqual(INVALID);
      await expect(area.errorMessage).toHaveText(serviceTexts.invalidInput);
      expect(await managedServices.rowById(service.id), `database after ${price}`).toMatchObject(rowOf(service));
    }

    // Step 3 is a form of its own (its message is its own too); the fresh load keeps it apart from the steps above
    expect(await ownerServices.open()).toBe(200);

    // Step 3: a new service with the price above the range; every other value is valid
    const form = ownerServices.newService;
    await form.fill({ name: newName, description: 'Popis služby.', durationMinutes: '60', priceCzk: '20001' });
    const { answer } = await form.submit();
    expect(await answer.state()).toEqual(INVALID);
    await expect(form.errorMessage).toHaveText(serviceTexts.invalidInput);
    expect(await managedServices.rowsByName(newName)).toHaveLength(0);
  },
);

// TC-14-07
// US-14/AK5: Když majitelka zadá název o 80 znacích, pak se uloží; název o 81 znacích, prázdný název nebo název jen z mezer se neuloží. (zdroj: M-7/AK2)
// US-14/AK7: Když majitelka zadá název o 1 znaku, pak se uloží. (zdroj: M-7/AK2)
test(
  'name of 80 characters and of one character is saved',
  { tag: ['@US-14', '@US-14/AK5', '@US-14/AK7', '@M-7/AK2', '@TC-14-07'] },
  async ({ managedServices, ownerServices }) => {
    const longName = textOfLength(uniqueName('Nova sluzba nazev'), 80);
    expect(longName).toHaveLength(80);
    managedServices.track(longName);
    expect(await ownerServices.open()).toBe(200);

    // Step 1: a new service with a name of exactly 80 characters; the field really holds all of them before it is sent
    const form = ownerServices.newService;
    await form.fill({ name: longName, description: 'Popis služby.', durationMinutes: '60', priceCzk: '900' });
    await expect(form.nameField).toHaveValue(longName);
    const first = await form.submit();
    expect(await first.answer.state()).toEqual({ status: 'saved' });
    await expect(form.savedMessage).toHaveText(serviceTexts.saved);
    const rows = await managedServices.rowsByName(longName);
    expect(rows).toHaveLength(1);
    expect(rows[0].name).toBe(longName);
    expect(rows[0].nameLength).toBe(80);

    // Step 2: the same service (found by id, the name is no longer unique) with a name of one character
    const area = ownerServices.serviceById(rows[0].id);
    await area.fill({ name: 'Ž' });
    const second = await area.submit();
    expect(await second.answer.state()).toEqual({ status: 'saved' });
    await expect(area.savedMessage).toHaveText(serviceTexts.saved);
    const changed = await managedServices.rowById(rows[0].id);
    expect(changed?.name).toBe('Ž');
    expect(changed?.nameLength).toBe(1);
  },
);

// TC-14-08
// US-14/AK5: Když majitelka zadá název o 80 znacích, pak se uloží; název o 81 znacích, prázdný název nebo název jen z mezer se neuloží. (zdroj: M-7/AK2)
test(
  'name of 81 characters, of spaces only and empty is not saved',
  { tag: ['@US-14', '@US-14/AK5', '@M-7/AK2', '@TC-14-08'] },
  async ({ testServices, managedServices, ownerServices }) => {
    const service = await testServices.create({ name: uniqueName('QA Sluzba nazev'), description: 'Popis služby.', durationMinutes: 60, priceCzk: 800, active: true });
    const tooLong = textOfLength('Prilis dlouhy nazev', 81);
    expect(tooLong).toHaveLength(81);
    expect(await ownerServices.open()).toBe(200);
    const area = ownerServices.serviceById(service.id);

    // Step 1: 81 characters. The browser limit of the field is taken away from this page, so the whole text reaches the server.
    await area.fillWithoutLengthLimit('name', tooLong);
    await expect(area.nameField).toHaveValue(tooLong);
    const first = await area.submit();
    expect(first.sent.fieldValue('name')).toBe(tooLong);
    expect(await first.answer.state()).toEqual(INVALID);
    await expect(area.errorMessage).toHaveText(serviceTexts.invalidInput);
    expect(await managedServices.rowById(service.id)).toMatchObject(rowOf(service));

    // Step 2: spaces only (the browser lets them through, the server trims them to nothing)
    // (a fresh load first: the message of step 1 would stay on the page and could not be told from this step's own)
    expect(await ownerServices.open()).toBe(200);
    await area.fill({ name: '   ' });
    const second = await area.submit();
    expect(second.sent.fieldValue('name')).toBe('   ');
    expect(await second.answer.state()).toEqual(INVALID);
    await expect(area.errorMessage).toHaveText(serviceTexts.invalidInput);
    expect(await managedServices.rowById(service.id)).toMatchObject(rowOf(service));

    // Step 3: nothing in the field; the check of the browser is switched off, so the refusal comes from the application
    expect(await ownerServices.open()).toBe(200);
    await area.disableBrowserChecks();
    await area.fill({ name: '' });
    const third = await area.submit();
    expect(third.sent.fieldValue('name')).toBe('');
    expect(await third.answer.state()).toEqual(INVALID);
    await expect(area.errorMessage).toHaveText(serviceTexts.invalidInput);
    expect(await managedServices.rowById(service.id)).toMatchObject(rowOf(service));
  },
);

// TC-14-09
// US-14/AK6: Když majitelka zadá popis o 500 znacích, pak se uloží; popis o 501 znacích, prázdný popis nebo popis jen z mezer se neuloží. (zdroj: M-7/AK2)
// US-14/AK8: Když majitelka zadá popis o 1 znaku, pak se uloží. (zdroj: M-7/AK2)
test(
  'description of 500 characters and of one character is saved',
  { tag: ['@US-14', '@US-14/AK6', '@US-14/AK8', '@M-7/AK2', '@TC-14-09'] },
  async ({ managedServices, ownerServices }) => {
    const name = uniqueName('Nova sluzba popis');
    const longDescription = textOfLength('Popis sluzby', 500);
    expect(longDescription).toHaveLength(500);
    managedServices.track(name);
    expect(await ownerServices.open()).toBe(200);

    // Step 1: a new service with a description of exactly 500 characters, on one line
    const form = ownerServices.newService;
    await form.fill({ name, description: longDescription, durationMinutes: '60', priceCzk: '900' });
    await expect(form.descriptionField).toHaveValue(longDescription);
    const first = await form.submit();
    expect(await first.answer.state()).toEqual({ status: 'saved' });
    await expect(form.savedMessage).toHaveText(serviceTexts.saved);
    const rows = await managedServices.rowsByName(name);
    expect(rows).toHaveLength(1);
    expect(rows[0].description).toBe(longDescription);
    expect(rows[0].descriptionLength).toBe(500);

    // Step 2: the same service with a description of one character
    const area = ownerServices.serviceById(rows[0].id);
    await area.fill({ description: 'Ž' });
    const second = await area.submit();
    expect(await second.answer.state()).toEqual({ status: 'saved' });
    await expect(area.savedMessage).toHaveText(serviceTexts.saved);
    const changed = await managedServices.rowById(rows[0].id);
    expect(changed?.description).toBe('Ž');
    expect(changed?.descriptionLength).toBe(1);
  },
);

// TC-14-10
// US-14/AK6: Když majitelka zadá popis o 500 znacích, pak se uloží; popis o 501 znacích, prázdný popis nebo popis jen z mezer se neuloží. (zdroj: M-7/AK2)
test(
  'description of 501 characters, of spaces only and empty is not saved',
  { tag: ['@US-14', '@US-14/AK6', '@M-7/AK2', '@TC-14-10'] },
  async ({ testServices, managedServices, ownerServices }) => {
    const service = await testServices.create({ name: uniqueName('QA Sluzba popis'), description: 'Krátký popis.', durationMinutes: 60, priceCzk: 800, active: true });
    const tooLong = textOfLength('Prilis dlouhy popis', 501);
    expect(tooLong).toHaveLength(501);
    expect(await ownerServices.open()).toBe(200);
    const area = ownerServices.serviceById(service.id);

    // Step 1: 501 characters (the browser limit of the field is taken away from this page, so the whole text reaches the server)
    await area.fillWithoutLengthLimit('description', tooLong);
    await expect(area.descriptionField).toHaveValue(tooLong);
    const first = await area.submit();
    expect(first.sent.fieldValue('description')).toBe(tooLong);
    expect(await first.answer.state()).toEqual(INVALID);
    await expect(area.errorMessage).toHaveText(serviceTexts.invalidInput);
    expect(await managedServices.rowById(service.id)).toMatchObject(rowOf(service));

    // Step 2: spaces only
    // (a fresh load first: the message of step 1 would stay on the page and could not be told from this step's own)
    expect(await ownerServices.open()).toBe(200);
    await area.fill({ description: '   ' });
    const second = await area.submit();
    expect(second.sent.fieldValue('description')).toBe('   ');
    expect(await second.answer.state()).toEqual(INVALID);
    await expect(area.errorMessage).toHaveText(serviceTexts.invalidInput);
    expect(await managedServices.rowById(service.id)).toMatchObject(rowOf(service));

    // Step 3: nothing in the field; the check of the browser is switched off, so the refusal comes from the application
    expect(await ownerServices.open()).toBe(200);
    await area.disableBrowserChecks();
    await area.fill({ description: '' });
    const third = await area.submit();
    expect(third.sent.fieldValue('description')).toBe('');
    expect(await third.answer.state()).toEqual(INVALID);
    await expect(area.errorMessage).toHaveText(serviceTexts.invalidInput);
    expect(await managedServices.rowById(service.id)).toMatchObject(rowOf(service));
  },
);
