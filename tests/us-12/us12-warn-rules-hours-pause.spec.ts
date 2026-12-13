// US-12 AK7, AK12, AK13 and AK35: the owner writes a booking that breaks the working hours or the pause, breaks four rules at once, lies in
// the past, or is sent a second time with the original button. The first sending saves nothing; only "Přesto uložit" saves.
// Test cases: docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md (TC-12-46, TC-12-47, TC-12-48, TC-12-59, TC-12-61).
// The page is read only after the answer of the sending (the form keeps the message of the last sending until a new answer comes).
import { PLACE, VIOLATION } from '../../data/us12';
import { AUDIT_ACTION, CLIENT_ADDRESS, PLACE_LABEL, VIOLATION_TEXT } from '../../data/us12-warn';
import { WarnManualForm } from '../../pages/us12-warn-forms';
import { dayFromToday, daysAfter, openDayAfter } from '../../support/dates';
import { expect, test } from '../../support/us12-fixtures';
import { detailPath, newWritten, startOwnerDay } from '../../support/us12-start';
import {
  asksFor,
  confirmOf,
  fingerprintOf,
  instantMs,
  lastSending,
  MOVED_TO_DETAIL,
  NOTHING,
  placeBooking,
  plusMinutes,
  prepareDays,
  savedOf,
  shapeOf,
} from '../../support/us12-warn-flow';

const HOUR = 60;

// TC-12-46
// US-12/AK12: Když majitelka zapíše rezervaci, která zčásti leží mimo pracovní dobu (60minutová služba od 16:30 při pracovní době do 17:00), pak aplikace upozorní na porušené pravidlo (pracovní doba) a uloží rezervaci až po potvrzení. (zdroj: R-07/AK1)
test(
  'a booking partly outside the working hours is warned about, one ending exactly at closing time is saved at once',
  { tag: ['@US-12', '@US-12/AK12', '@R-07/AK1', '@TC-12-46'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 }) => {
    // Arrange: D and D2 are open 9:00 to 17:00, the grid is 30 minutes
    const env = { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 };
    const { day, service } = await startOwnerDay(env);
    const day2 = openDayAfter(day);
    await prepareDays(env, [day2]);
    const form = new WarnManualForm(page);
    const createdBefore = await us12.auditCount(AUDIT_ACTION.created);
    const late = newWritten(us12);

    // Act: step 1 (16:30 to 17:30)
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: day.iso, time: '16:30', ...late });
    const warned = await form.submit();

    // Assert: the warning is about the working hours, nothing is saved
    expect(shapeOf(warned)).toEqual(asksFor(VIOLATION.outsideHours));
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.OUTSIDE_HOURS]);
    expect(await savedOf(us12, late)).toEqual(NOTHING);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore);

    // Act: step 2 (confirmation)
    const saved = await form.submitAnyway();
    const bookingId = await form.waitForSavedBooking();

    // Assert: confirmed from 16:30 to 17:30 with one record of creation
    expect(saved.redirect).toBe(detailPath(bookingId));
    const row = await us12.onlyBookingNamed(late.name);
    expect(row).toMatchObject({ id: bookingId, status: 'confirmed', source: 'owner' });
    expect(row.startsAtMs).toBe(instantMs(day.iso, '16:30'));
    expect(row.endsAtMs).toBe(plusMinutes(instantMs(day.iso, '16:30'), HOUR));
    expect((await us12.auditOf(row.id)).map((entry) => entry.action)).toEqual([AUDIT_ACTION.created]);

    // Act: step 3 (16:00 to 17:00 on D2 ends exactly at closing time)
    const exact = newWritten(us12);
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: day2.iso, time: '16:00', ...exact });
    const savedAtOnce = await form.submit();
    await form.waitForSavedBooking();

    // Assert: saved at once from 16:00 to 17:00
    expect(shapeOf(savedAtOnce)).toEqual(MOVED_TO_DETAIL);
    const rowAtOnce = await us12.onlyBookingNamed(exact.name);
    expect(rowAtOnce.startsAtMs).toBe(instantMs(day2.iso, '16:00'));
    expect(rowAtOnce.endsAtMs).toBe(instantMs(day2.iso, '17:00'));

    // Act: step 4 (8:30, before the opening time)
    const early = newWritten(us12);
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: day2.iso, time: '08:30', ...early });
    const warnedEarly = await form.submit();

    // Assert: the same warning, nothing is saved
    expect(shapeOf(warnedEarly)).toEqual(asksFor(VIOLATION.outsideHours));
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.OUTSIDE_HOURS]);
    expect(await savedOf(us12, early)).toEqual(NOTHING);
  },
);

// TC-12-47
// US-12/AK13: Když majitelka zapíše rezervaci s kratší pauzou, než je nastavená (masáž u klienta 10:00–11:00 a další u klienta od 11:15 při pauze na přesun 30 minut), pak aplikace upozorní na porušené pravidlo (pauza) a uloží rezervaci až po potvrzení. (zdroj: R-07/AK1)
test(
  'a shorter pause between massages is warned about, a pause of exactly the set length is saved at once',
  { tag: ['@US-12', '@US-12/AK13', '@R-07/AK1', '@TC-12-47'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: travel pause 30, grid 15; P on D and P2 on D2 at the client 10:00 to 11:00, P3 on D3 at the studio 10:00 to 11:00
    const env = { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 };
    const { day, service } = await startOwnerDay(env, { rules: { slotIntervalMinutes: 15 } });
    const day2 = openDayAfter(day);
    const day3 = openDayAfter(day2);
    await prepareDays(env, [day2, day3]);
    await placeBooking(testBookings, service, { isoDay: day.iso, from: '10:00', to: '11:00', status: 'confirmed', location: 'client_home' });
    await placeBooking(testBookings, service, { isoDay: day2.iso, from: '10:00', to: '11:00', status: 'confirmed', location: 'client_home' });
    await placeBooking(testBookings, service, { isoDay: day3.iso, from: '10:00', to: '11:00', status: 'confirmed', location: 'studio' });
    const form = new WarnManualForm(page);
    const createdBefore = await us12.auditCount(AUDIT_ACTION.created);
    const gap15 = newWritten(us12);

    // Act: steps 1 and 2 (at the client from 11:15, the gap after P is 15 minutes)
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.clientHome, isoDay: day.iso, time: '11:15', address: CLIENT_ADDRESS, ...gap15 });
    const warned = await form.submit();

    // Assert: the warning is about the pause only, nothing is saved
    expect(shapeOf(warned)).toEqual(asksFor(VIOLATION.pause));
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.PAUSE]);
    expect(await savedOf(us12, gap15)).toEqual(NOTHING);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore);

    const saved = await form.submitAnyway();
    const bookingId = await form.waitForSavedBooking();
    expect(saved.redirect).toBe(detailPath(bookingId));
    const row = await us12.onlyBookingNamed(gap15.name);
    expect(row).toMatchObject({ id: bookingId, status: 'confirmed', source: 'owner', location: PLACE.clientHome });
    expect(row.startsAtMs).toBe(instantMs(day.iso, '11:15'));
    expect(row.endsAtMs).toBe(instantMs(day.iso, '12:15'));
    expect((await us12.auditOf(row.id)).map((entry) => entry.action)).toEqual([AUDIT_ACTION.created]);

    // Act: step 3 (D2, at the client from 11:30: the gap is exactly 30 minutes)
    const gap30 = newWritten(us12);
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.clientHome, isoDay: day2.iso, time: '11:30', address: CLIENT_ADDRESS, ...gap30 });
    const savedAtOnce = await form.submit();
    await form.waitForSavedBooking();

    // Assert: saved at once from 11:30 to 12:30
    expect(shapeOf(savedAtOnce)).toEqual(MOVED_TO_DETAIL);
    const rowAtOnce = await us12.onlyBookingNamed(gap30.name);
    expect(rowAtOnce.startsAtMs).toBe(instantMs(day2.iso, '11:30'));
    expect(rowAtOnce.endsAtMs).toBe(instantMs(day2.iso, '12:30'));

    // Act: step 4 (D2, at the studio from 12:45: 15 minutes after the massage at the client that ends 12:30)
    const nextToClient = newWritten(us12);
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: day2.iso, time: '12:45', ...nextToClient });
    const warnedStudio = await form.submit();

    // Assert: the travel pause applies to a massage at the studio next to one at the client too
    expect(shapeOf(warnedStudio)).toEqual(asksFor(VIOLATION.pause));
    expect(await savedOf(us12, nextToClient)).toEqual(NOTHING);

    // Act: step 5 (the pause at the studio is set to 15 minutes; D3 at the studio from 11:00, the gap after P3 is 0)
    await rules.useRules({ slotIntervalMinutes: 15, homePauseMinutes: 15 });
    const studioGap0 = newWritten(us12);
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: day3.iso, time: '11:00', ...studioGap0 });
    const warnedGap0 = await form.submit();

    // Assert: warned about the pause, nothing is saved
    expect(shapeOf(warnedGap0)).toEqual(asksFor(VIOLATION.pause));
    expect(await savedOf(us12, studioGap0)).toEqual(NOTHING);

    // Act: step 6 (D3 from 11:15: the gap is exactly the 15 minutes of the setting)
    const studioGap15 = newWritten(us12);
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: day3.iso, time: '11:15', ...studioGap15 });
    const savedStudio = await form.submit();
    await form.waitForSavedBooking();

    // Assert: saved at once from 11:15 to 12:15
    expect(shapeOf(savedStudio)).toEqual(MOVED_TO_DETAIL);
    const rowStudio = await us12.onlyBookingNamed(studioGap15.name);
    expect(rowStudio.startsAtMs).toBe(instantMs(day3.iso, '11:15'));
    expect(rowStudio.endsAtMs).toBe(instantMs(day3.iso, '12:15'));
  },
);

// TC-12-48
// US-12/AK7: Když majitelka zapíše čas mimo mřížku (9:15 při intervalu 30 minut), pak se rezervace neuloží hned, aplikace vyjmenuje porušené pravidlo a uloží ji až po potvrzení. (zdroj: R-07, R-07/AK1)
test(
  'a booking that breaks four rules at once lists each of them once and is saved by one confirmation',
  { tag: ['@US-12', '@US-12/AK7', '@R-07', '@R-07/AK1', '@TC-12-48'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: today 12:00, open 9:00 to 17:00, grid 30, pause 30; P at the client today 15:30 to 16:30
    const env = { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 };
    const { service } = await startOwnerDay(env);
    const today = dayFromToday(0);
    await prepareDays(env, [today]);
    await placeBooking(testBookings, service, { isoDay: today.iso, from: '15:30', to: '16:30', status: 'confirmed', location: 'client_home' });
    const form = new WarnManualForm(page);
    const createdBefore = await us12.auditCount(AUDIT_ACTION.created);
    const written = newWritten(us12);

    // Act: steps 1 and 2 (at the client today from 16:45 to 17:45)
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.clientHome, isoDay: today.iso, time: '16:45', address: CLIENT_ADDRESS, ...written });
    const warned = await form.submit();

    // Assert: four rules, each once, the order is not part of the criterion; nothing is saved
    expect(shapeOf(warned)).toEqual(asksFor(VIOLATION.today, VIOLATION.notOnGrid, VIOLATION.outsideHours, VIOLATION.pause));
    await expect(form.warningItems).toHaveCount(4);
    await expect(form.warning).toContainText(VIOLATION_TEXT.BOOKING_CLOSED);
    await expect(form.warning).toContainText(VIOLATION_TEXT.NOT_ON_GRID);
    await expect(form.warning).toContainText(VIOLATION_TEXT.OUTSIDE_HOURS);
    await expect(form.warning).toContainText(VIOLATION_TEXT.PAUSE);
    expect(await savedOf(us12, written)).toEqual(NOTHING);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore);

    // Act: step 3
    const saved = await form.submitAnyway();
    const bookingId = await form.waitForSavedBooking();

    // Assert: confirmed today from 16:45 to 17:45 with one record of creation
    expect(saved.redirect).toBe(detailPath(bookingId));
    const row = await us12.onlyBookingNamed(written.name);
    expect(row).toMatchObject({ id: bookingId, status: 'confirmed', source: 'owner', location: PLACE.clientHome });
    expect(row.startsAtMs).toBe(instantMs(today.iso, '16:45'));
    expect(row.endsAtMs).toBe(instantMs(today.iso, '17:45'));
    expect((await us12.auditOf(row.id)).map((entry) => entry.action)).toEqual([AUDIT_ACTION.created]);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore + 1);
  },
);

// TC-12-59
// US-12/AK35: Když majitelka zapíše rezervaci na termín v minulosti, pak ji aplikace upozorní a po jejím potvrzení se rezervace v minulosti uloží. (zdroj: R-07/AK1) (kód: availability.ts:55)
test(
  'a booking in the past is warned about and saved after "Přesto uložit"',
  { tag: ['@US-12', '@US-12/AK35', '@R-07/AK1', '@TC-12-59'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 }) => {
    // Arrange: yesterday and the day 30 days ago are open 9:00 to 17:00, so the past is the only broken rule
    const env = { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 };
    const { service } = await startOwnerDay(env);
    const yesterday = dayFromToday(-1);
    const longAgo = daysAfter(dayFromToday(0), -30);
    await prepareDays(env, [yesterday, longAgo]);
    const form = new WarnManualForm(page);
    const createdBefore = await us12.auditCount(AUDIT_ACTION.created);
    const first = newWritten(us12);

    // Act: step 1 (yesterday 10:00)
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: yesterday.iso, time: '10:00', ...first });
    const warned = await form.submit();

    // Assert: the warning is shown, nothing is saved
    expect(shapeOf(warned)).toEqual(asksFor(VIOLATION.today));
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.BOOKING_CLOSED]);
    expect(await savedOf(us12, first)).toEqual(NOTHING);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore);

    // Act: step 2
    const saved = await form.submitAnyway();
    const bookingId = await form.waitForSavedBooking();

    // Assert: confirmed yesterday from 10:00 to 11:00, written by the owner, with one record of creation
    expect(saved.redirect).toBe(detailPath(bookingId));
    const row = await us12.onlyBookingNamed(first.name);
    expect(row).toMatchObject({ id: bookingId, status: 'confirmed', source: 'owner' });
    expect(row.startsAtMs).toBe(instantMs(yesterday.iso, '10:00'));
    expect(row.endsAtMs).toBe(plusMinutes(instantMs(yesterday.iso, '10:00'), HOUR));
    expect((await us12.auditOf(row.id)).map((entry) => entry.action)).toEqual([AUDIT_ACTION.created]);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore + 1);

    // Act: step 3 (30 days ago, not confirmed)
    const second = newWritten(us12);
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: longAgo.iso, time: '10:00', ...second });
    const warnedAgain = await form.submit();

    // Assert: warned again, nothing is saved
    expect(shapeOf(warnedAgain)).toEqual(asksFor(VIOLATION.today));
    expect(await savedOf(us12, second)).toEqual(NOTHING);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore + 1);
  },
);

// TC-12-61
// US-12/AK7: Když majitelka zapíše čas mimo mřížku (9:15 při intervalu 30 minut), pak se rezervace neuloží hned, aplikace vyjmenuje porušené pravidlo a uloží ji až po potvrzení. (zdroj: R-07, R-07/AK1)
test(
  'sending again with the original button after a warning is not a confirmation',
  { tag: ['@US-12', '@US-12/AK7', '@R-07', '@R-07/AK1', '@TC-12-61'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 }) => {
    // Arrange: day D, 9:15 (only the grid is broken), a unique client; every sending of the page is watched
    const env = { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 };
    const { day, service } = await startOwnerDay(env);
    const form = new WarnManualForm(page);
    const sendings = form.watchSendings();
    const createdBefore = await us12.auditCount(AUDIT_ACTION.created);
    const written = newWritten(us12);

    // Act: step 1
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: day.iso, time: '09:15', ...written });
    const warned = await form.submit();
    expect(shapeOf(warned)).toEqual(asksFor(VIOLATION.notOnGrid));

    // Act: step 2 (the original button again, nothing changed)
    const again = await form.submit();

    // Assert: the second sending carries no confirmation, so it warns again and saves nothing
    expect(confirmOf(lastSending(sendings))).toBeUndefined();
    expect(shapeOf(again)).toEqual(asksFor(VIOLATION.notOnGrid));
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.NOT_ON_GRID]);
    await expect(form.saveAnywayButton).toBeVisible();
    await expect(form.nameField).toHaveValue(written.name);
    expect(await savedOf(us12, written)).toEqual(NOTHING);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore);

    // Act: step 3
    const saved = await form.submitAnyway();
    const bookingId = await form.waitForSavedBooking();

    // Assert: only the confirmation saves; it carries the fingerprint of the last warning
    expect(confirmOf(lastSending(sendings))).toBe(fingerprintOf(again));
    expect(saved.redirect).toBe(detailPath(bookingId));
    const row = await us12.onlyBookingNamed(written.name);
    expect(row).toMatchObject({ id: bookingId, status: 'confirmed', source: 'owner' });
    expect(row.startsAtMs).toBe(instantMs(day.iso, '09:15'));
    expect(row.endsAtMs).toBe(plusMinutes(instantMs(day.iso, '09:15'), HOUR));
    expect((await us12.auditOf(row.id)).map((entry) => entry.action)).toEqual([AUDIT_ACTION.created]);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore + 1);
  },
);
