// US-12 AK7 to AK11: the owner writes a booking that breaks a rule a client must keep (grid, today, cutoff, furthest day, closed day).
// The first sending saves nothing and lists the broken rule; "Přesto uložit" saves it as confirmed.
// Test cases: docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md (TC-12-41 to TC-12-45).
// The page is read only after the answer of the sending (the form keeps the message of the last sending until a new answer comes).
import { PLACE, VIOLATION } from '../../data/us12';
import { AUDIT_ACTION, NEW_FORM_URL, NOTE, PLACE_LABEL, VIOLATION_TEXT } from '../../data/us12-warn';
import { WarnManualForm } from '../../pages/us12-warn-forms';
import { firstWeekdayFromDayAfterTomorrow } from '../../support/clock-days';
import { dayFromToday, openDayAfter, pragueInstant } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { expect, test } from '../../support/us12-fixtures';
import { detailPath, newWritten, startOwnerDay } from '../../support/us12-start';
import { asksFor, ClockReader, instantMs, MOVED_TO_DETAIL, NOTHING, plusMinutes, prepareDays, savedOf, shapeOf } from '../../support/us12-warn-flow';

const HOUR = 60;

// TC-12-41
// US-12/AK7: Když majitelka zapíše čas mimo mřížku (9:15 při intervalu 30 minut), pak se rezervace neuloží hned, aplikace vyjmenuje porušené pravidlo a uloží ji až po potvrzení. (zdroj: R-07, R-07/AK1)
test(
  'a start off the grid is warned about, saved only after "Přesto uložit", and the grid counts from the opening time',
  { tag: ['@US-12', '@US-12/AK7', '@R-07', '@R-07/AK1', '@TC-12-41', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 }) => {
    // Arrange: day D (9:00 to 17:00) and day D2 opened 9:15 to 17:15; the count of the records of creation before the first sending
    const env = { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 };
    const { day, service } = await startOwnerDay(env);
    const day2 = openDayAfter(day);
    await prepareDays(env, [day2], { opensAt: '09:15', closesAt: '17:15' });
    const form = new WarnManualForm(page);
    const createdBefore = await us12.auditCount(AUDIT_ACTION.created);
    const first = newWritten(us12);

    // Act: steps 1 and 2 (9:15 on D)
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: day.iso, time: '09:15', ...first, note: NOTE.plain });
    const warned = await form.submit();

    // Assert: the warning names the grid and nothing is saved
    expect(shapeOf(warned)).toEqual(asksFor(VIOLATION.notOnGrid));
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.NOT_ON_GRID]);
    await expect(form.saveAnywayButton).toBeVisible();
    await expect(page).toHaveURL(NEW_FORM_URL);
    await expect(form.timeField).toHaveValue('09:15');
    await expect(form.noteField).toHaveValue(NOTE.plain);
    expect(await savedOf(us12, first)).toEqual(NOTHING);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore);

    // Act: step 3
    const saved = await form.submitAnyway();
    const bookingId = await form.waitForSavedBooking();

    // Assert: confirmed from 9:15 to 10:15 with the note and one record of creation
    expect(shapeOf(saved)).toEqual(MOVED_TO_DETAIL);
    expect(saved.redirect).toBe(detailPath(bookingId));
    const row = await us12.onlyBookingNamed(first.name);
    expect(row).toMatchObject({ id: bookingId, status: 'confirmed', source: 'owner', version: 1, location: PLACE.studio, note: NOTE.plain, customerAddress: null });
    expect(row.startsAtMs).toBe(instantMs(day.iso, '09:15'));
    expect(row.endsAtMs).toBe(plusMinutes(instantMs(day.iso, '09:15'), HOUR));
    expect((await us12.auditOf(row.id)).map((entry) => entry.action)).toEqual([AUDIT_ACTION.created]);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore + 1);

    // Act: step 4 (9:30 on D2, which opens at 9:15: off the grid although it is on the half hour)
    const second = newWritten(us12);
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: day2.iso, time: '09:30', ...second });
    const warnedAgain = await form.submit();

    // Assert: warned, nothing saved
    expect(shapeOf(warnedAgain)).toEqual(asksFor(VIOLATION.notOnGrid));
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.NOT_ON_GRID]);
    expect(await savedOf(us12, second)).toEqual(NOTHING);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore + 1);

    // Act: step 5 (9:45 on D2 is on the grid counted from 9:15)
    const third = newWritten(us12);
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: day2.iso, time: '09:45', ...third });
    const savedAtOnce = await form.submit();
    await form.waitForSavedBooking();

    // Assert: saved at once from 9:45 to 10:45, without a warning
    expect(shapeOf(savedAtOnce)).toEqual(MOVED_TO_DETAIL);
    const rowAtOnce = await us12.onlyBookingNamed(third.name);
    expect(rowAtOnce).toMatchObject({ status: 'confirmed', source: 'owner' });
    expect(rowAtOnce.startsAtMs).toBe(instantMs(day2.iso, '09:45'));
    expect(rowAtOnce.endsAtMs).toBe(plusMinutes(instantMs(day2.iso, '09:45'), HOUR));
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore + 2);
  },
);

// TC-12-42
// US-12/AK8: Když majitelka zapíše rezervaci na dnešek (např. dnes v 14:00), pak aplikace upozorní na porušené pravidlo (dnešek) a uloží rezervaci až po potvrzení. (zdroj: R-07/AK1)
test(
  'a booking for today is warned about and saved only after "Přesto uložit"',
  { tag: ['@US-12', '@US-12/AK8', '@R-07/AK1', '@TC-12-42'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 }) => {
    // Arrange: the server shows today 12:00, today is open 9:00 to 17:00 and holds nothing of anybody else
    const env = { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 };
    const { service } = await startOwnerDay(env);
    const today = dayFromToday(0);
    await prepareDays(env, [today]);
    const form = new WarnManualForm(page);
    const createdBefore = await us12.auditCount(AUDIT_ACTION.created);
    const written = newWritten(us12);

    // Act: steps 1 and 2
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: today.iso, time: '14:00', ...written });
    const warned = await form.submit();

    // Assert: the warning is about today, nothing is saved
    expect(shapeOf(warned)).toEqual(asksFor(VIOLATION.today));
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.BOOKING_CLOSED]);
    await expect(form.warning).toContainText('dnes');
    expect(await savedOf(us12, written)).toEqual(NOTHING);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore);

    // Act: step 3
    const saved = await form.submitAnyway();
    const bookingId = await form.waitForSavedBooking();

    // Assert: confirmed today from 14:00 to 15:00 with one record of creation
    expect(saved.redirect).toBe(detailPath(bookingId));
    const row = await us12.onlyBookingNamed(written.name);
    expect(row).toMatchObject({ id: bookingId, status: 'confirmed', source: 'owner' });
    expect(row.startsAtMs).toBe(instantMs(today.iso, '14:00'));
    expect(row.endsAtMs).toBe(plusMinutes(instantMs(today.iso, '14:00'), HOUR));
    expect((await us12.auditOf(row.id)).map((entry) => entry.action)).toEqual([AUDIT_ACTION.created]);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore + 1);
  },
);

// TC-12-43
// US-12/AK9: Když majitelka zapíše rezervaci na zítřek po uzávěrce (při výchozí uzávěrce zápis dnes v 18:00 na zítřejší 10:00), pak aplikace upozorní na porušené pravidlo (uzávěrka) a uloží rezervaci až po potvrzení. (zdroj: R-07/AK1)
test(
  'tomorrow after the cutoff (18:00) is warned about, tomorrow one minute before the cutoff (17:59) is saved at once',
  { tag: ['@US-12', '@US-12/AK9', '@R-07/AK1', '@TC-12-43', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, serverClockUrl, rules, testServices, us12 }) => {
    // Arrange: tomorrow is open 9:00 to 17:00; the default cutoff is 18:00
    const env = { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 };
    const { service } = await startOwnerDay(env);
    const today = dayFromToday(0);
    const tomorrow = dayFromToday(1);
    await prepareDays(env, [tomorrow]);
    const form = new WarnManualForm(page);
    const clock = new ClockReader(serverClockUrl);
    const createdBefore = await us12.auditCount(AUDIT_ACTION.created);
    const partA = newWritten(us12);

    // Act: part A, steps 1 and 2 (the clock is set last, just before the click, and read back after the answer)
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: tomorrow.iso, time: '10:00', ...partA });
    await serverClock.set(pragueInstant(today.iso, '18:00'));
    const warned = await form.submit();
    await clock.requireStillInMinute(today.iso, '18:00');

    // Assert: at 18:00 the warning is about the cutoff, nothing is saved
    expect(shapeOf(warned)).toEqual(asksFor(VIOLATION.today));
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.BOOKING_CLOSED]);
    expect(await savedOf(us12, partA)).toEqual(NOTHING);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore);

    // Act: part A, step 3 (the confirmation has no limit of time)
    const saved = await form.submitAnyway();
    const bookingId = await form.waitForSavedBooking();

    // Assert: confirmed tomorrow from 10:00 to 11:00 with one record of creation
    expect(saved.redirect).toBe(detailPath(bookingId));
    const row = await us12.onlyBookingNamed(partA.name);
    expect(row).toMatchObject({ id: bookingId, status: 'confirmed', source: 'owner' });
    expect(row.startsAtMs).toBe(instantMs(tomorrow.iso, '10:00'));
    expect(row.endsAtMs).toBe(plusMinutes(instantMs(tomorrow.iso, '10:00'), HOUR));
    expect((await us12.auditOf(row.id)).map((entry) => entry.action)).toEqual([AUDIT_ACTION.created]);

    // Act: part B, steps 4 and 5 (another time, so the two parts do not overlap)
    const partB = newWritten(us12);
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: tomorrow.iso, time: '14:00', ...partB });
    await serverClock.set(pragueInstant(today.iso, '17:59'));
    const savedAtOnce = await form.submit();
    await clock.requireStillInMinute(today.iso, '17:59');
    await form.waitForSavedBooking();

    // Assert: one minute before the cutoff the booking is saved at once, from 14:00 to 15:00, without a warning
    expect(shapeOf(savedAtOnce)).toEqual(MOVED_TO_DETAIL);
    await expect(form.warning).toHaveCount(0);
    await expect(form.saveAnywayButton).toHaveCount(0);
    const rowAtOnce = await us12.onlyBookingNamed(partB.name);
    expect(rowAtOnce).toMatchObject({ status: 'confirmed', source: 'owner' });
    expect(rowAtOnce.startsAtMs).toBe(instantMs(tomorrow.iso, '14:00'));
    expect(rowAtOnce.endsAtMs).toBe(plusMinutes(instantMs(tomorrow.iso, '14:00'), HOUR));
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore + 2);
  },
);

// TC-12-44
// US-12/AK10: Když majitelka zapíše rezervaci na den „dnes + 91 dní“ (při výchozím nejzazším termínu 90 dní), pak aplikace upozorní na porušené pravidlo (nejzazší termín) a uloží rezervaci až po potvrzení. (zdroj: R-07/AK1)
test(
  'the day today + 91 is warned about, the day today + 90 is saved at once',
  { tag: ['@US-12', '@US-12/AK10', '@R-07/AK1', '@TC-12-44'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 }) => {
    // Arrange: both days are open 9:00 to 17:00; the furthest day is the default 90 days
    const env = { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 };
    const { service } = await startOwnerDay(env);
    const day91 = dayFromToday(91);
    const day90 = dayFromToday(90);
    await prepareDays(env, [day91, day90]);
    const form = new WarnManualForm(page);
    const createdBefore = await us12.auditCount(AUDIT_ACTION.created);
    const far = newWritten(us12);

    // Act: step 1
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: day91.iso, time: '10:00', ...far });
    const warned = await form.submit();

    // Assert: the warning is about the furthest day, nothing is saved
    expect(shapeOf(warned)).toEqual(asksFor(VIOLATION.tooFar));
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.TOO_FAR_AHEAD]);
    expect(await savedOf(us12, far)).toEqual(NOTHING);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore);

    // Act: step 2
    const saved = await form.submitAnyway();
    const bookingId = await form.waitForSavedBooking();

    // Assert: confirmed on day + 91 from 10:00 with one record of creation
    expect(saved.redirect).toBe(detailPath(bookingId));
    const row = await us12.onlyBookingNamed(far.name);
    expect(row).toMatchObject({ id: bookingId, status: 'confirmed', source: 'owner' });
    expect(row.startsAtMs).toBe(instantMs(day91.iso, '10:00'));
    expect((await us12.auditOf(row.id)).map((entry) => entry.action)).toEqual([AUDIT_ACTION.created]);

    // Act: step 3 (day + 90)
    const near = newWritten(us12);
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: day90.iso, time: '10:00', ...near });
    const savedAtOnce = await form.submit();
    await form.waitForSavedBooking();

    // Assert: saved at once from 10:00, without a warning
    expect(shapeOf(savedAtOnce)).toEqual(MOVED_TO_DETAIL);
    const rowAtOnce = await us12.onlyBookingNamed(near.name);
    expect(rowAtOnce).toMatchObject({ status: 'confirmed', source: 'owner' });
    expect(rowAtOnce.startsAtMs).toBe(instantMs(day90.iso, '10:00'));
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore + 2);
  },
);

// TC-12-45
// US-12/AK11: Když majitelka zapíše rezervaci na zavřený den (např. sobotu při výchozím rozvrhu), pak aplikace upozorní na porušené pravidlo (zavřený den) a uloží rezervaci až po potvrzení. (zdroj: R-07/AK1)
test(
  'a closed day is warned about and saved only after "Přesto uložit"',
  { tag: ['@US-12', '@US-12/AK11', '@R-07/AK1', '@TC-12-45'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 }) => {
    // Arrange: day S is the first Saturday from the day after tomorrow and the test closes it explicitly
    const env = { page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 };
    const { service } = await startOwnerDay(env);
    const saturday = firstWeekdayFromDayAfterTomorrow(6);
    await rules.writeWeekday(6, { closed: true, opensAt: '09:00', closesAt: '17:00' });
    await requireEmptyDays(db, [saturday.iso]);
    const form = new WarnManualForm(page);
    const createdBefore = await us12.auditCount(AUDIT_ACTION.created);
    const written = newWritten(us12);

    // Act: steps 1 and 2
    await form.open();
    await form.fill({ serviceName: service.name, place: PLACE_LABEL.studio, isoDay: saturday.iso, time: '10:00', ...written });
    const warned = await form.submit();

    // Assert: the warning is about the closed day and about nothing else, nothing is saved
    expect(shapeOf(warned)).toEqual(asksFor(VIOLATION.dayClosed));
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.DAY_CLOSED]);
    expect(await savedOf(us12, written)).toEqual(NOTHING);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore);

    // Act: step 3
    const saved = await form.submitAnyway();
    const bookingId = await form.waitForSavedBooking();

    // Assert: confirmed on S from 10:00 to 11:00 with one record of creation
    expect(saved.redirect).toBe(detailPath(bookingId));
    const row = await us12.onlyBookingNamed(written.name);
    expect(row).toMatchObject({ id: bookingId, status: 'confirmed', source: 'owner' });
    expect(row.startsAtMs).toBe(instantMs(saturday.iso, '10:00'));
    expect(row.endsAtMs).toBe(plusMinutes(instantMs(saturday.iso, '10:00'), HOUR));
    expect((await us12.auditOf(row.id)).map((entry) => entry.action)).toEqual([AUDIT_ACTION.created]);
    expect(await us12.auditCount(AUDIT_ACTION.created)).toBe(createdBefore + 1);
  },
);
