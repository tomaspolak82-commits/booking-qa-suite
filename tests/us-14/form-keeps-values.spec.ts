// US-14 AK13: when a service is not saved, the form shows the error and the values the owner sent, not the values of the service.
// Test cases: docs/test-cases/US-14-sprava-sluzeb.md (TC-14-16, TC-14-17).
import { serviceTexts } from '../../data/service-management';
import { expect, test } from '../../support/service-fixtures';
import { uniqueName } from '../../support/services';

// TC-14-16
// US-14/AK13: Když se úprava nebo nová služba neuloží (např. délka 17 minut), pak formulář ukáže chybovou hlášku a hodnoty, které majitelka odeslala, ne původní hodnoty služby. (zdroj: M-7/AK5)
test(
  'a new service with a wrong duration is not saved and the form keeps what was sent',
  { tag: ['@US-14', '@US-14/AK13', '@M-7/AK5', '@TC-14-16'] },
  async ({ managedServices, ownerServices }) => {
    // Arrange: a name nobody uses, registered for the cleanup before the form is sent
    const name = uniqueName('Nova sluzba chyba');
    const description = 'Popis nové služby.';
    managedServices.track(name);

    // Act: the owner fills the form "Nová služba" with 17 minutes and clicks "Přidat službu"
    expect(await ownerServices.open()).toBe(200);
    const form = ownerServices.newService;
    await form.fill({ name, description, durationMinutes: '17', priceCzk: '900' });
    const { answer } = await form.submit();

    // Assert: the error, and all four values stay in the form (the form is not emptied)
    expect(await answer.state()).toEqual({ status: 'error', code: 'INVALID_INPUT' });
    await expect(form.errorMessage).toHaveText(serviceTexts.invalidInput);
    await expect(form.nameField).toHaveValue(name);
    await expect(form.descriptionField).toHaveValue(description);
    await expect(form.durationField).toHaveValue('17');
    await expect(form.priceField).toHaveValue('900');

    // Assert: no service with this name was made
    expect(await managedServices.rowsByName(name)).toHaveLength(0);
  },
);

// TC-14-17
// US-14/AK13: Když se úprava nebo nová služba neuloží (např. délka 17 minut), pak formulář ukáže chybovou hlášku a hodnoty, které majitelka odeslala, ne původní hodnoty služby. (zdroj: M-7/AK5)
test(
  'an edit with a wrong duration is not saved and the form keeps what was sent, not the old values',
  { tag: ['@US-14', '@US-14/AK13', '@M-7/AK5', '@TC-14-17'] },
  async ({ testServices, managedServices, ownerServices }) => {
    // Arrange: an offered service S of 60 minutes and 800 CZK
    const service = await testServices.create({ name: uniqueName('QA Sluzba puvodni'), description: 'Původní popis.', durationMinutes: 60, priceCzk: 800, active: true });
    const sent = { name: uniqueName('QA Sluzba nova'), description: 'Nový popis.', durationMinutes: '17', priceCzk: '950' };

    // Act: the owner changes all four fields (the duration to 17 minutes) and clicks "Uložit změny"
    expect(await ownerServices.open()).toBe(200);
    const area = ownerServices.serviceById(service.id);
    await area.fill(sent);
    const { answer } = await area.submit();

    // Assert: the error, and the form shows the new values in every field, none of the old ones
    expect(await answer.state()).toEqual({ status: 'error', code: 'INVALID_INPUT' });
    await expect(area.errorMessage).toHaveText(serviceTexts.invalidInput);
    await expect(area.nameField).toHaveValue(sent.name);
    await expect(area.descriptionField).toHaveValue(sent.description);
    await expect(area.durationField).toHaveValue(sent.durationMinutes);
    await expect(area.priceField).toHaveValue(sent.priceCzk);

    // Assert: S has its old values in the database
    expect(await managedServices.rowById(service.id)).toMatchObject({ name: service.name, description: service.description, durationMinutes: 60, priceCzk: 800, active: true });
  },
);
