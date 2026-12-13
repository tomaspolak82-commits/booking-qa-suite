// TK-06 AK3, AK5 and AK7: the owner's changes of a service write one audit record with the state before and after and only the changed
// values; a change that is refused or whose audit write fails writes nothing and changes nothing.
// Test cases: docs/test-cases/TK-06-zapis-a-obsah-auditu.md (TC-06-64, TC-06-67, TC-06-68, TC-06-69, TC-06-74).
import { serviceTexts } from '../../data/service-management';
import { ADMIN_UNEXPECTED_TEXT } from '../../data/tk06';
import { OwnerServicesPage } from '../../pages/owner-services-page';
import { signInOwner } from '../../support/overview-session';
import { uniqueName } from '../../support/services';
import { expect, test } from '../../support/tk06-fixtures';

const SERVICE = { description: 'Popis služby.', durationMinutes: 60, priceCzk: 800, active: true } as const;

// TC-06-64
// TK-06/AK3: Když se změna neuloží (např. odeslání rezervace na obsazený čas), pak nevznikne žádný auditní záznam. (zdroj: L-1/AK3)
test(
  'a service with a price above the range is not saved and nothing is written to the audit',
  { tag: ['@TK-06', '@TK-06/AK3', '@L-1/AK3', '@TC-06-64'] },
  async ({ page, ownerPassword, testOwner, testServices, managedServices, auditTrail }) => {
    // Arrange: an offered service of 60 minutes and 800 CZK, the owner signed in
    const service = await testServices.create({ name: uniqueName('QA Sluzba cena'), ...SERVICE });
    await signInOwner(page, ownerPassword, testOwner);
    const owner = new OwnerServicesPage(page);
    expect(await owner.open()).toBe(200);
    const mark = await auditTrail.mark();

    // Act: the price 20001 and "Uložit změny"
    const area = owner.serviceById(service.id);
    await area.fill({ priceCzk: '20001' });
    const { answer } = await area.submit();

    // Assert: the server refuses it as a wrong value, and the form shows the message
    expect(await answer.state()).toEqual({ status: 'error', code: 'INVALID_INPUT' });
    await expect(area.errorMessage).toHaveText(serviceTexts.invalidInput);

    // Assert: the service is as it was and not one audit record was written
    expect(await managedServices.rowById(service.id)).toMatchObject({ name: service.name, description: service.description, durationMinutes: 60, priceCzk: 800, active: true });
    expect(await auditTrail.after(mark)).toEqual([]);
  },
);

// TC-06-67
// TK-06/AK5: Když majitelka změní službu, aktivuje ji, deaktivuje nebo smaže, nebo změní rozvrh, pravidla či kontakt, pak vznikne v téže transakci auditní záznam se stavem před a po a jen se změněnými hodnotami. (zdroj: L-1/AK4)
test(
  'a changed name and price of a service write one record holding only these two values before and after',
  { tag: ['@TK-06', '@TK-06/AK5', '@L-1/AK4', '@TC-06-67'] },
  async ({ page, ownerPassword, testOwner, testServices, managedServices, auditTrail }) => {
    // Arrange: an offered service S
    const service = await testServices.create({ name: uniqueName('QA Sluzba puvodni'), ...SERVICE });
    const newName = uniqueName('QA Sluzba prejmenovana');
    await signInOwner(page, ownerPassword, testOwner);
    const owner = new OwnerServicesPage(page);
    expect(await owner.open()).toBe(200);
    const mark = await auditTrail.mark();

    // Act: the owner changes the name and the price to 1000 and saves
    const area = owner.serviceById(service.id);
    await area.fill({ name: newName, priceCzk: '1000' });
    const { answer } = await area.submit();

    // Assert: saved, the database has the new name and price
    expect(await answer.state()).toEqual({ status: 'saved' });
    expect(await managedServices.rowById(service.id)).toMatchObject({ name: newName, priceCzk: 1000, description: service.description, durationMinutes: 60, active: true });

    // Assert: one new record about S, of the owner, with the name and the price only (the other three values did not change)
    const entries = await auditTrail.after(mark);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ action: 'service.updated', actor: 'owner', entityId: service.id });
    expect(entries[0].before).toEqual({ name: service.name, priceCzk: '800' });
    expect(entries[0].after).toEqual({ name: newName, priceCzk: '1000' });
  },
);

// TC-06-68
// TK-06/AK5: Když majitelka změní službu, aktivuje ji, deaktivuje nebo smaže, nebo změní rozvrh, pravidla či kontakt, pak vznikne v téže transakci auditní záznam se stavem před a po a jen se změněnými hodnotami. (zdroj: L-1/AK4)
test(
  'switching a service off and on again writes two records, each with the one value "offered" only',
  { tag: ['@TK-06', '@TK-06/AK5', '@L-1/AK4', '@TC-06-68'] },
  async ({ page, ownerPassword, testOwner, testServices, auditTrail }) => {
    // Arrange: an offered service S
    const service = await testServices.create({ name: uniqueName('QA Sluzba vypnuti'), ...SERVICE });
    await signInOwner(page, ownerPassword, testOwner);
    const owner = new OwnerServicesPage(page);
    expect(await owner.open()).toBe(200);
    const area = owner.serviceById(service.id);
    const markOff = await auditTrail.mark();

    // Steps 2 and 3: "Vypnout"; the label of the service changes, and one record about the switching off appears
    expect(await (await area.deactivate()).answer.state()).toEqual({ status: 'saved' });
    await expect(area.switchedOffLabel).toBeVisible();
    const afterOff = await auditTrail.after(markOff);
    expect(afterOff).toHaveLength(1);
    expect(afterOff[0]).toMatchObject({ action: 'service.deactivated', actor: 'owner', entityId: service.id });
    expect(afterOff[0].before).toEqual({ active: 'true' });
    expect(afterOff[0].after).toEqual({ active: 'false' });

    // Steps 4 and 5: "Znovu zapnout"; one more record, with the opposite change
    const markOn = await auditTrail.mark();
    expect(await (await area.activate()).answer.state()).toEqual({ status: 'saved' });
    await expect(area.offeredLabel).toBeVisible();
    const afterOn = await auditTrail.after(markOn);
    expect(afterOn).toHaveLength(1);
    expect(afterOn[0]).toMatchObject({ action: 'service.activated', actor: 'owner', entityId: service.id });
    expect(afterOn[0].before).toEqual({ active: 'false' });
    expect(afterOn[0].after).toEqual({ active: 'true' });
  },
);

// TC-06-69
// TK-06/AK5: Když majitelka změní službu, aktivuje ji, deaktivuje nebo smaže, nebo změní rozvrh, pravidla či kontakt, pak vznikne v téže transakci auditní záznam se stavem před a po a jen se změněnými hodnotami. (zdroj: L-1/AK4)
test(
  'deleting a service writes one record with the state before and an empty state after',
  { tag: ['@TK-06', '@TK-06/AK5', '@L-1/AK4', '@TC-06-69'] },
  async ({ page, ownerPassword, testOwner, testServices, managedServices, auditTrail }) => {
    // Arrange: an offered service S nobody booked; its values as the database holds them
    const service = await testServices.create({ name: uniqueName('QA Sluzba smazani'), ...SERVICE });
    const stored = await managedServices.rowById(service.id);
    if (!stored) throw new Error('the prepared service is not in the database');
    await signInOwner(page, ownerPassword, testOwner);
    const owner = new OwnerServicesPage(page);
    expect(await owner.open()).toBe(200);
    const mark = await auditTrail.mark();

    // Act: "Smazat" at S
    const area = owner.serviceById(service.id);
    const { answer } = await area.remove();

    // Assert: S is gone from the list and from the table
    expect(await answer.state()).toEqual({ status: 'saved' });
    await expect(area.scope).toHaveCount(0);
    expect(await managedServices.rowById(service.id)).toBeUndefined();

    // Assert: one record of the deleting, of the owner; "před" holds the five values of S, "po" is empty
    const entries = await auditTrail.after(mark);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ action: 'service.deleted', actor: 'owner', entityId: service.id, after: null });
    expect(entries[0].before).toEqual({
      name: stored.name,
      description: stored.description,
      durationMinutes: String(stored.durationMinutes),
      priceCzk: String(stored.priceCzk),
      active: String(stored.active),
    });
  },
);

// TC-06-74
// TK-06/AK7: Když při změně služby, rozvrhu, pravidel nebo kontaktu selže zápis auditního záznamu (simulovaná chyba), pak se změna neuloží a hodnota v databázi zůstane původní. (zdroj: L-1/AK4)
test(
  'when the audit write fails a changed service is not saved, and after the cause is removed the same change is saved',
  { tag: ['@TK-06', '@TK-06/AK7', '@L-1/AK4', '@TC-06-74'] },
  async ({ page, ownerPassword, testOwner, testServices, managedServices, auditTrail, entityFailure }) => {
    // Arrange: an offered service S; the audit write of its change fails (proved independently in a transaction that is rolled back)
    const service = await testServices.create({ name: uniqueName('QA Sluzba selhani'), ...SERVICE });
    await signInOwner(page, ownerPassword, testOwner);
    const owner = new OwnerServicesPage(page);
    expect(await owner.open()).toBe(200);
    await entityFailure.arm('service.updated', service.id);
    await entityFailure.proveFires('service.updated', service.id);
    const mark = await auditTrail.mark();

    // Step 2: the owner changes the price to 1000 and saves
    const area = owner.serviceById(service.id);
    await area.fill({ priceCzk: '1000' });
    const failed = await area.submit();

    // Assert: an error, no "Uloženo.", the service as it was, no audit record
    expect(await failed.answer.state()).toEqual({ status: 'error', code: 'UNEXPECTED' });
    await expect(area.errorMessage).toHaveText(ADMIN_UNEXPECTED_TEXT);
    await expect(area.savedMessage).toHaveCount(0);
    expect(await managedServices.rowById(service.id)).toMatchObject({ name: service.name, description: service.description, durationMinutes: 60, priceCzk: 800, active: true });
    expect(await auditTrail.after(mark)).toEqual([]);

    // Steps 4 and 5: the cause is removed and the owner saves again on the same page (the form kept the price she sent)
    await entityFailure.disarm();
    await expect(area.priceField).toHaveValue('1000');
    const saved = await area.submit();

    // Assert: now it is saved, with one record of the change 800 to 1000
    expect(await saved.answer.state()).toEqual({ status: 'saved' });
    expect(await managedServices.rowById(service.id)).toMatchObject({ priceCzk: 1000 });
    const entries = await auditTrail.after(mark);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ action: 'service.updated', actor: 'owner', entityId: service.id });
    expect(entries[0].before).toEqual({ priceCzk: '800' });
    expect(entries[0].after).toEqual({ priceCzk: '1000' });
  },
);
