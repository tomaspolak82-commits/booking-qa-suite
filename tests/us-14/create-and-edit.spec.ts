// US-14 AK1 and AK2: a new service and a changed price reach the client at once. The client is a second browser context without a
// login; every opening of the home page is a new load.
// Test cases: docs/test-cases/US-14-sprava-sluzeb.md (TC-14-01, TC-14-02).
import { clientServiceLine, serviceTexts } from '../../data/service-management';
import { expect, test } from '../../support/service-fixtures';
import { uniqueName } from '../../support/services';

// TC-14-01
// US-14/AK1: Když majitelka přidá službu (název, popis, délka, cena), pak se nová služba hned nabízí klientům. (zdroj: M-7, M-7/AK1)
test(
  'a service the owner adds is offered to the client at once',
  { tag: ['@US-14', '@US-14/AK1', '@M-7/AK1', '@TC-14-01', '@core'] },
  async ({ managedServices, ownerServices, clientServices }) => {
    // Arrange: a name nobody uses, registered for the cleanup before the form is sent
    const name = uniqueName('Nova sluzba');
    const description = 'Popis nové služby pro zkoušku.';
    managedServices.track(name);

    // Step 1: the client does not see the service yet
    await clientServices.open();
    await expect(clientServices.serviceCard(name)).toHaveCount(0);
    await expect(clientServices.serviceOption(name)).toHaveCount(0);

    // Act: the owner fills the form "Nová služba" and clicks "Přidat službu"
    expect(await ownerServices.open()).toBe(200);
    const form = ownerServices.newService;
    await form.fill({ name, description, durationMinutes: '60', priceCzk: '900' });
    const { answer } = await form.submit();

    // Assert: the server saved it, and the owner's list shows the service as offered
    expect(await answer.state()).toEqual({ status: 'saved' });
    await expect(form.savedMessage).toHaveText(serviceTexts.saved);
    const area = ownerServices.serviceByName(name);
    await expect(area.scope).toHaveCount(1);
    await expect(area.offeredLabel).toBeVisible();

    // Assert: the database has one new offered service with the values entered
    const rows = await managedServices.rowsByName(name);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ name, description, durationMinutes: 60, priceCzk: 900, active: true });

    // Step 5: the client opens the home page again: the service is in the list and can be chosen
    await clientServices.open();
    const card = clientServices.serviceCard(name);
    await expect(card).toHaveCount(1);
    await expect(card).toContainText(description);
    await expect(card).toContainText(clientServiceLine(60, 900));
    await expect(clientServices.serviceOption(name)).toHaveCount(1);
    await clientServices.choose(name);
    await expect(clientServices.serviceSelect).toHaveValue(rows[0].id);
  },
);

// TC-14-02
// US-14/AK2: Když majitelka upraví službu (např. změní cenu), pak se úprava hned projeví v nabídce klientům. (zdroj: M-7/AK2)
test(
  'a changed price is shown to the client at once and the rest of the service stays',
  { tag: ['@US-14', '@US-14/AK2', '@M-7/AK2', '@TC-14-02'] },
  async ({ testServices, managedServices, ownerServices, clientServices }) => {
    // Arrange: an offered service of 60 minutes and 800 CZK
    const service = await testServices.create({ name: uniqueName('QA Sluzba cena'), description: 'Popis služby.', durationMinutes: 60, priceCzk: 800, active: true });

    // Step 1: the client sees 800 CZK
    await clientServices.open();
    await expect(clientServices.serviceCard(service.name)).toContainText(clientServiceLine(60, 800));

    // Act: the owner changes the price to 1000 and saves
    expect(await ownerServices.open()).toBe(200);
    const area = ownerServices.serviceById(service.id);
    await area.fill({ priceCzk: '1000' });
    const { answer } = await area.submit();

    // Assert: "Uloženo." and the saved state in the answer
    expect(await answer.state()).toEqual({ status: 'saved' });
    await expect(area.savedMessage).toHaveText(serviceTexts.saved);

    // Assert: the database has the new price and the other values as before
    const row = await managedServices.rowById(service.id);
    expect(row).toMatchObject({ name: service.name, description: service.description, durationMinutes: 60, priceCzk: 1000, active: true });

    // Step 4: the client opens the home page again and sees 1000 CZK, with the same name, description and length
    await clientServices.open();
    const card = clientServices.serviceCard(service.name);
    await expect(card).toContainText(clientServiceLine(60, 1000));
    await expect(card).toContainText(service.description);
  },
);
