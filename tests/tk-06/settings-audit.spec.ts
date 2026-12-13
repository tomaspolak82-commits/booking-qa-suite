// TK-06 AK5, AK6, AK7 and AK9: the owner's changes of the working hours, the rules and the contact write one audit record with
// only the changed values; saving without a change writes none; when the audit write fails nothing changes.
// Test cases: docs/test-cases/TK-06-zapis-a-obsah-auditu.md (TC-06-70, TC-06-71, TC-06-72, TC-06-73, TC-06-75).
import { CONTACT_PHONE_BEFORE, CONTACT_PHONE_NEW, SAVED_TEXT } from '../../data/us15';
import { ADMIN_UNEXPECTED_TEXT, WEDNESDAY } from '../../data/tk06';
import { OwnerServicesPage } from '../../pages/owner-services-page';
import { Tk06SettingsPage } from '../../pages/tk06-settings';
import { signInOwner } from '../../support/overview-session';
import { uniqueName } from '../../support/services';
import { expect, test } from '../../support/tk06-fixtures';
import { requireNoOpenFutureBookings } from '../../support/us15-settings';

const OPEN_FROM_NINE = { closed: false, opensAt: '09:00', closesAt: '17:00' } as const;

// TC-06-70
// TK-06/AK5: Když majitelka změní službu, aktivuje ji, deaktivuje nebo smaže, nebo změní rozvrh, pravidla či kontakt, pak vznikne v téže transakci auditní záznam se stavem před a po a jen se změněnými hodnotami. (zdroj: L-1/AK4)
test(
  'a changed working time of one Wednesday writes one record for Wednesday only',
  { tag: ['@TK-06', '@TK-06/AK5', '@L-1/AK4', '@TC-06-70'] },
  async ({ page, db, ownerPassword, testOwner, settingsGuard, auditTrail }) => {
    // Arrange: Wednesday is open 9:00 to 17:00; no foreign open booking can make the form warn
    await requireNoOpenFutureBookings(db);
    await settingsGuard.writeWeekday(WEDNESDAY, OPEN_FROM_NINE);
    await signInOwner(page, ownerPassword, testOwner);
    const settings = new Tk06SettingsPage(page).base;
    await settings.open();
    const mark = await auditTrail.mark();

    // Act: Wednesday from 10:00 to 18:00 and "Uložit" of the working hours
    await settings.fillDay(WEDNESDAY, { from: '10:00', to: '18:00' });
    await settings.saveSchedule();

    // Assert: saved, Wednesday has the new times
    await expect(settings.scheduleStatus).toHaveText(SAVED_TEXT);
    expect(await settingsGuard.weekday(WEDNESDAY)).toMatchObject({ closed: false, opensAt: '10:00:00', closesAt: '18:00:00' });

    // Assert: one record only, about Wednesday, with the times before and after and nothing else
    const entries = await auditTrail.after(mark);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ action: 'schedule.updated', actor: 'owner', entityId: String(WEDNESDAY) });
    expect(entries[0].before).toEqual({ opensAt: '09:00', closesAt: '17:00' });
    expect(entries[0].after).toEqual({ opensAt: '10:00', closesAt: '18:00' });
  },
);

// TC-06-71
// TK-06/AK5: Když majitelka změní službu, aktivuje ji, deaktivuje nebo smaže, nebo změní rozvrh, pravidla či kontakt, pak vznikne v téže transakci auditní záznam se stavem před a po a jen se změněnými hodnotami. (zdroj: L-1/AK4)
// TK-06/AK9: Když majitelka změní limit rezervací na telefon z 2 na 3, pak vznikne záznam o změně pravidel jen s hodnotou limitu před a po. (zdroj: L-1/AK5)
test(
  'a limit of bookings per phone changed from 2 to 3 writes one record of the rules with the limit only',
  { tag: ['@TK-06', '@TK-06/AK5', '@L-1/AK4', '@TK-06/AK9', '@L-1/AK5', '@TC-06-71'] },
  async ({ page, ownerPassword, testOwner, settingsGuard, auditTrail }) => {
    // Arrange: default rules with the limit 2
    await settingsGuard.useRules({ maxBookingsPerPhone: 2 });
    await signInOwner(page, ownerPassword, testOwner);
    const settings = new Tk06SettingsPage(page).base;
    await settings.open();
    const mark = await auditTrail.mark();

    // Act: the limit 3 and "Uložit" of the rules
    await settings.fillRules({ maxPerPhone: '3' });
    await settings.saveRules();

    // Assert: saved, the limit is 3
    await expect(settings.rulesStatus).toHaveText(SAVED_TEXT);
    expect((await settingsGuard.rules()).maxBookingsPerPhone).toBe(3);

    // Assert: one record of the rules with the limit before and after and no other value
    const entries = await auditTrail.after(mark);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ action: 'rules.updated', actor: 'owner', entityId: 'booking_rules' });
    expect(entries[0].before).toEqual({ maxBookingsPerPhone: '2' });
    expect(entries[0].after).toEqual({ maxBookingsPerPhone: '3' });
  },
);

// TC-06-72
// TK-06/AK5: Když majitelka změní službu, aktivuje ji, deaktivuje nebo smaže, nebo změní rozvrh, pravidla či kontakt, pak vznikne v téže transakci auditní záznam se stavem před a po a jen se změněnými hodnotami. (zdroj: L-1/AK4)
test(
  'a changed contact phone writes one record with the old and the new phone',
  { tag: ['@TK-06', '@TK-06/AK5', '@L-1/AK4', '@TC-06-72'] },
  async ({ page, ownerPassword, testOwner, settingsGuard, auditTrail }) => {
    // Arrange: the contact phone is X
    await settingsGuard.writePhone(CONTACT_PHONE_BEFORE);
    await signInOwner(page, ownerPassword, testOwner);
    const settings = new Tk06SettingsPage(page).base;
    await settings.open();
    const mark = await auditTrail.mark();

    // Act: the phone Y and "Uložit" of the contact
    await settings.contactPhone.fill(CONTACT_PHONE_NEW);
    await settings.saveContact();

    // Assert: saved, the phone is Y
    await expect(settings.contactStatus).toHaveText(SAVED_TEXT);
    expect(await settingsGuard.phone()).toBe(CONTACT_PHONE_NEW);

    // Assert: one record of the contact, of the owner, with X before and Y after
    const entries = await auditTrail.after(mark);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ action: 'contact.updated', actor: 'owner', entityId: 'contact' });
    expect(entries[0].before).toEqual({ phone: CONTACT_PHONE_BEFORE });
    expect(entries[0].after).toEqual({ phone: CONTACT_PHONE_NEW });
  },
);

// TC-06-73
// TK-06/AK6: Když majitelka uloží formulář nastavení nebo služby beze změny hodnot, pak se počet auditních záznamů nezmění. (zdroj: L-1/AK4)
test(
  'saving a service and the three settings forms without a change writes nothing to the audit',
  { tag: ['@TK-06', '@TK-06/AK6', '@L-1/AK4', '@TC-06-73'] },
  async ({ page, db, ownerPassword, testOwner, testServices, managedServices, settingsGuard, auditTrail }) => {
    // Arrange: a service S, the settings as they are (a foreign open booking would make the working hours form warn: BLOKOVÁNO)
    await requireNoOpenFutureBookings(db);
    const service = await testServices.create({ name: uniqueName('QA Sluzba beze zmeny'), description: 'Popis služby.', durationMinutes: 60, priceCzk: 800, active: true });
    await signInOwner(page, ownerPassword, testOwner);
    const owner = new OwnerServicesPage(page);
    expect(await owner.open()).toBe(200);
    const mark = await auditTrail.mark();
    const serviceBefore = await managedServices.rowById(service.id);
    const rulesBefore = await settingsGuard.rules();
    const scheduleBefore = await settingsGuard.schedule();
    const phoneBefore = await settingsGuard.phone();

    // Steps 2 and 3: "Uložit změny" of S without a change
    const area = owner.serviceById(service.id);
    const { answer } = await area.submit();
    expect(await answer.state()).toEqual({ status: 'saved' });
    await expect(area.savedMessage).toBeVisible();
    expect(await auditTrail.after(mark), 'after the service').toEqual([]);

    // Steps 4 and 5: "Uložit" of the working hours without a change
    const settings = new Tk06SettingsPage(page).base;
    await settings.open();
    await settings.saveSchedule();
    await expect(settings.scheduleStatus).toHaveText(SAVED_TEXT);
    expect(await auditTrail.after(mark), 'after the working hours').toEqual([]);

    // Steps 6 and 7: "Uložit" of the rules without a change
    await settings.saveRules();
    await expect(settings.rulesStatus).toHaveText(SAVED_TEXT);
    expect(await auditTrail.after(mark), 'after the rules').toEqual([]);

    // Steps 8 and 9: "Uložit" of the contact without a change
    await settings.saveContact();
    await expect(settings.contactStatus).toHaveText(SAVED_TEXT);
    expect(await auditTrail.after(mark), 'after the contact').toEqual([]);

    // Assert: the values are the same as before
    expect(await managedServices.rowById(service.id)).toEqual(serviceBefore);
    expect(await settingsGuard.rules()).toEqual(rulesBefore);
    expect(await settingsGuard.schedule()).toEqual(scheduleBefore);
    expect(await settingsGuard.phone()).toBe(phoneBefore);
  },
);

// TC-06-75
// TK-06/AK7: Když při změně služby, rozvrhu, pravidel nebo kontaktu selže zápis auditního záznamu (simulovaná chyba), pak se změna neuloží a hodnota v databázi zůstane původní. (zdroj: L-1/AK4)
test(
  'when the audit write fails the rules, the contact and the working hours are not changed',
  { tag: ['@TK-06', '@TK-06/AK7', '@L-1/AK4', '@TC-06-75'] },
  async ({ page, db, ownerPassword, testOwner, settingsGuard, auditTrail, entityFailure }) => {
    // Arrange: limit 2, contact X, Wednesday 9:00 to 17:00; the audit write of the rules, the contact and Wednesday fails (each proved independently)
    await requireNoOpenFutureBookings(db);
    await settingsGuard.useRules({ maxBookingsPerPhone: 2 });
    await settingsGuard.writePhone(CONTACT_PHONE_BEFORE);
    await settingsGuard.writeWeekday(WEDNESDAY, OPEN_FROM_NINE);
    await signInOwner(page, ownerPassword, testOwner);
    const owner = new Tk06SettingsPage(page);
    const settings = owner.base;
    await settings.open();
    const failures: { action: string; entityId: string }[] = [
      { action: 'rules.updated', entityId: 'booking_rules' },
      { action: 'contact.updated', entityId: 'contact' },
      { action: 'schedule.updated', entityId: String(WEDNESDAY) },
    ];
    for (const failure of failures) {
      await entityFailure.arm(failure.action, failure.entityId);
      await entityFailure.proveFires(failure.action, failure.entityId);
    }
    const mark = await auditTrail.mark();
    const rulesBefore = await settingsGuard.rules();
    const scheduleBefore = await settingsGuard.schedule();

    // Step 2: the limit 3 and "Uložit" of the rules: an error, no "Uloženo."
    await settings.fillRules({ maxPerPhone: '3' });
    await settings.saveRules();
    await expect(settings.rulesError).toContainText(ADMIN_UNEXPECTED_TEXT);
    await expect(settings.rulesStatus).toHaveCount(0);

    // Step 3: another contact phone and "Uložit" of the contact: an error
    await settings.contactPhone.fill(CONTACT_PHONE_NEW);
    await settings.saveContact();
    await expect(settings.contactError).toContainText(ADMIN_UNEXPECTED_TEXT);
    await expect(settings.contactStatus).toHaveCount(0);

    // Step 4: Wednesday 10:00 to 18:00 and "Uložit" of the working hours: an error
    await settings.fillDay(WEDNESDAY, { from: '10:00', to: '18:00' });
    await settings.saveSchedule();
    await expect(owner.scheduleAlert).toContainText(ADMIN_UNEXPECTED_TEXT);
    await expect(settings.scheduleStatus).toHaveCount(0);

    // Assert: the limit, the phone and the times of Wednesday are as in step 1, and the audit has nothing new
    expect(await settingsGuard.rules()).toEqual(rulesBefore);
    expect(await settingsGuard.phone()).toBe(CONTACT_PHONE_BEFORE);
    expect(await settingsGuard.schedule()).toEqual(scheduleBefore);
    expect(await auditTrail.after(mark)).toEqual([]);
  },
);
