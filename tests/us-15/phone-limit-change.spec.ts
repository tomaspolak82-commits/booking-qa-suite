// US-15 AK23, AK24 and AK25: a change of the limit of bookings per phone applies to the next submission (also from a form that was open
// before), is written to the audit log as a change of the rules, and does not cancel what exists.
// Test cases: docs/test-cases/US-15-zmeny-a-rezervace.md (TC-15-76 to TC-15-79).
import { TEST_SERVICE } from '../../data/booking-data';
import { phoneLimitAlertText } from '../../data/phone-limit';
import { AUDIT_RULES_UPDATED_TEXT, auditPhoneLimitLine, SAVED_TEXT } from '../../data/us15';
import { OwnerAuditPage } from '../../pages/owner-audit-page';
import { ClientOfferView } from '../../pages/client-offer-view';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { insertBooking, rowsByNames, rowsByPhone, trackedName } from '../../support/phone-limit';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { expect, openSettingsAsOwner, test } from '../../support/us15-fixtures';
import { auditRowsAfter, lastAuditId } from '../../support/us15-evidence';

// TC-15-76
// US-15/AK23: Když majitelka změní limit rezervací na telefon, pak se změna projeví u dalšího odeslání rezervace. (zdroj: R-06/AK4)
test(
  'a lowered limit applies to a form that was already open, and a raised limit lets the next send through',
  { tag: ['@US-15', '@US-15/AK23', '@R-06/AK4', '@TC-15-76'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, testServices, testBookings, settingsGuard }) => {
    // Arrange: limit 2, day D open 09:00-17:00 and empty, phone P with one future booking written through the web
    const dayD = firstOpenDayFromDayAfterTomorrow();
    await requireEmptyDays(db, [dayD.iso]);
    await settingsGuard.useRules({ maxBookingsPerPhone: 2 });
    await settingsGuard.openWeekdayOf(dayD, '09:00', '17:00');
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const phone = uniquePhone();
    await insertBooking(db, testBookings, {
      service,
      isoDay: dayD.iso,
      from: '09:00',
      to: '10:00',
      status: 'pending',
      customerName: uniqueName('QA Cizi'),
      customerPhone: phone,
    });
    const ownerPhone = await settingsGuard.phone();
    const view = new ClientOfferView(clientPage);
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Step 1: the client has the form filled in for 11:00 with phone P and does not send it
    const firstName = trackedName(testBookings);
    await view.show(service.name, dayD.iso);
    await view.offer.chooseTime('11:00');
    await view.booking.fillClient(firstName, phone);

    // Step 2: the owner lowers the limit to 1
    await settings.fillRules({ maxPerPhone: '1' });
    await settings.saveRules();
    await expect(settings.rulesStatus).toHaveText(SAVED_TEXT);
    expect((await settingsGuard.rules()).maxBookingsPerPhone).toBe(1);

    // Step 3: the form that was open is refused by the limit and nothing is stored
    await view.booking.submitAndWaitForReply();
    await expect(view.booking.errorAlert).toHaveText(phoneLimitAlertText(ownerPhone));
    await expect(view.booking.confirmation).toHaveCount(0);
    expect(await rowsByNames(db, [firstName])).toEqual([]);

    // Step 4: the owner puts the limit back to 2
    await settings.fillRules({ maxPerPhone: '2' });
    await settings.saveRules();
    await expect(settings.rulesStatus).toHaveText(SAVED_TEXT);
    expect((await settingsGuard.rules()).maxBookingsPerPhone).toBe(2);

    // Step 5: a new offer (the refusal spent the check against robots), the same time, the same phone, another name: it is saved
    const secondName = trackedName(testBookings);
    await view.show(service.name, dayD.iso);
    await view.offer.chooseTime('11:00');
    await view.booking.fillClient(secondName, phone);
    await view.booking.submitAndWaitForReply();
    await expect(view.booking.confirmation).toBeVisible();
    const saved = await rowsByNames(db, [secondName]);
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ customerPhone: phone, status: 'pending', startsOnDay: dayD.iso, startsAtTime: '11:00' });
  },
);

// TC-15-77
// US-15/AK23: Když majitelka změní limit rezervací na telefon, pak se změna projeví u dalšího odeslání rezervace. (zdroj: R-06/AK4)
test(
  'a raised limit applies to the next send of a form that was already open',
  { tag: ['@US-15', '@US-15/AK23', '@R-06/AK4', '@TC-15-77'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, testServices, testBookings, settingsGuard }) => {
    // Arrange: limit 2, phone P with two future bookings, 11:00 is free
    const dayD = firstOpenDayFromDayAfterTomorrow();
    await requireEmptyDays(db, [dayD.iso]);
    await settingsGuard.useRules({ maxBookingsPerPhone: 2 });
    await settingsGuard.openWeekdayOf(dayD, '09:00', '17:00');
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const phone = uniquePhone();
    for (const [from, to] of [['09:00', '10:00'], ['10:00', '11:00']]) {
      await insertBooking(db, testBookings, { service, isoDay: dayD.iso, from, to, status: 'pending', customerName: uniqueName('QA Cizi'), customerPhone: phone });
    }
    const view = new ClientOfferView(clientPage);
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Step 1: the client has the form filled in for 11:00 with phone P and does not send it
    const name = trackedName(testBookings);
    await view.show(service.name, dayD.iso);
    await view.offer.chooseTime('11:00');
    await view.booking.fillClient(name, phone);

    // Step 2: the owner raises the limit to 3
    await settings.fillRules({ maxPerPhone: '3' });
    await settings.saveRules();
    await expect(settings.rulesStatus).toHaveText(SAVED_TEXT);
    expect((await settingsGuard.rules()).maxBookingsPerPhone).toBe(3);

    // Step 3: the send passes and the booking waits for the confirmation
    await view.booking.submitAndWaitForReply();
    await expect(view.booking.confirmation).toBeVisible();
    const onPhone = await rowsByPhone(db, phone);
    expect(onPhone).toHaveLength(3);
    const own = onPhone.filter((row) => row.customerName === name);
    expect(own).toHaveLength(1);
    expect(own[0]).toMatchObject({ status: 'pending', startsOnDay: dayD.iso, startsAtTime: '11:00' });
  },
);

// TC-15-78
// US-15/AK24: Když majitelka změní limit rezervací na telefon, pak se změna zapíše do auditního logu jako změna pravidel. (zdroj: L-1/AK5, R-06/AK4)
test(
  'a changed limit of bookings per phone is written to the audit log as a change of the rules',
  { tag: ['@US-15', '@US-15/AK24', '@L-1/AK5', '@R-06/AK4', '@TC-15-78'] },
  async ({ page, db, ownerPassword, testOwner, settingsGuard }) => {
    await settingsGuard.useRules({ maxBookingsPerPhone: 2 });
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);

    // Step 1: the newest record of the log now
    const lastBefore = await lastAuditId(db);

    // Step 2: the owner writes limit 5 and saves
    await settings.fillRules({ maxPerPhone: '5' });
    await settings.saveRules();
    await expect(settings.rulesStatus).toHaveText(SAVED_TEXT);

    // Assert: exactly one new record, of the owner, about the rules, holding only the limit with the value before and after
    const added = await auditRowsAfter(db, lastBefore);
    expect(added).toHaveLength(1);
    expect(added[0]).toMatchObject({ action: 'rules.updated', actor: 'owner', entityId: 'booking_rules' });
    // Exactly the limit and no other rule, in the audit log the values are texts
    expect(added[0].before).toEqual({ maxBookingsPerPhone: '2' });
    expect(added[0].after).toEqual({ maxBookingsPerPhone: '5' });

    // Step 3: the log of the owner shows the newest entry as a change of the rules with the line of the limit
    const audit = new OwnerAuditPage(page);
    await audit.openFiltered('rules.updated');
    await expect(audit.newestEntry).toContainText(AUDIT_RULES_UPDATED_TEXT);
    await expect(audit.newestEntry).toContainText(auditPhoneLimitLine(2, 5));
  },
);

// TC-15-79
// US-15/AK25: Když majitelka sníží limit pod počet rezervací, které už nějaký telefon má, pak se existující rezervace nezruší a další rezervace z toho telefonu přes web neprojde. (zdroj: R-06/AK4)
test(
  'a limit lowered below the bookings of a phone cancels none of them and refuses the next one from that phone',
  { tag: ['@US-15', '@US-15/AK25', '@R-06/AK4', '@TC-15-79', '@core'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, testServices, testBookings, settingsGuard }) => {
    // Arrange: limit 2, phone P with a pending and a confirmed future booking, 13:00 is free
    const dayD = firstOpenDayFromDayAfterTomorrow();
    await requireEmptyDays(db, [dayD.iso]);
    await settingsGuard.useRules({ maxBookingsPerPhone: 2 });
    await settingsGuard.openWeekdayOf(dayD, '09:00', '17:00');
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const phone = uniquePhone();
    await insertBooking(db, testBookings, { service, isoDay: dayD.iso, from: '09:00', to: '10:00', status: 'pending', customerName: uniqueName('QA Cizi'), customerPhone: phone });
    await insertBooking(db, testBookings, { service, isoDay: dayD.iso, from: '10:00', to: '11:00', status: 'confirmed', customerName: uniqueName('QA Cizi'), customerPhone: phone });
    const ownerPhone = await settingsGuard.phone();
    const view = new ClientOfferView(clientPage);

    // Step 1: the two bookings of P as they are
    const before = await rowsByPhone(db, phone);
    expect(before.map((row) => row.status)).toEqual(['pending', 'confirmed']);

    // Step 2: the owner lowers the limit to 1; both bookings stay
    const settings = await openSettingsAsOwner(page, ownerPassword, testOwner);
    await settings.fillRules({ maxPerPhone: '1' });
    await settings.saveRules();
    await expect(settings.rulesStatus).toHaveText(SAVED_TEXT);
    expect(await rowsByPhone(db, phone)).toEqual(before);

    // Step 3: the client sends a booking with phone P for 13:00: refused by the limit
    const name = trackedName(testBookings);
    await view.show(service.name, dayD.iso);
    await view.offer.chooseTime('13:00');
    await view.booking.fillClient(name, phone);
    await view.booking.submitAndWaitForReply();
    await expect(view.booking.errorAlert).toHaveText(phoneLimitAlertText(ownerPhone));
    await expect(view.booking.confirmation).toHaveCount(0);

    // Assert: the two bookings are as before and no third one came
    expect(await rowsByPhone(db, phone)).toEqual(before);
    expect(await rowsByNames(db, [name])).toEqual([]);
  },
);
