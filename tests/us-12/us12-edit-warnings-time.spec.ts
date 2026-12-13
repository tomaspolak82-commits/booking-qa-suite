// US-12 AK14 to AK17 (and the second sending of TC-12-66): the owner moves an existing booking in time and breaks a rule that she may break
// (the grid, today, tomorrow after the cutoff, the furthest day); nothing is saved at first, the form warns, and "Přesto uložit" saves.
// A move that breaks nothing (the day before the furthest day, tomorrow one minute before the cutoff) is saved at once.
// Test cases: docs/test-cases/US-12-uprava-existujici-rezervace.md (TC-12-21, TC-12-22, TC-12-23, TC-12-24, TC-12-66).
// The page is read only after the answer of the sending (the form keeps the message of the last sending until a new answer comes).
import { VIOLATION } from '../../data/us12';
import { AUDIT_UPDATED, STATE, TIME, VIOLATION_TEXT } from '../../data/us12-edit';
import { Us12EditForm } from '../../pages/us12-edit-form';
import { startMinute } from '../../support/clock-days';
import { dayFromToday, pragueInstant } from '../../support/dates';
import { addBooking, MINUTE_MS, prepareDays, timeAfter, updatesOf } from '../../support/us12-edit-start';
import { expect, test } from '../../support/us12-edit-fixtures';
import { startOwnerDay } from '../../support/us12-start';

// TC-12-21
// US-12/AK14: Když majitelka při úpravě rezervace přesune začátek mimo mřížku (9:15 při intervalu 30 minut), pak aplikace upozorní na porušené pravidlo a uloží úpravu až po potvrzení. (zdroj: R-07/AK1)
test(
  'moving an existing booking to 9:15 off the grid warns first and saves only after "Přesto uložit"',
  { tag: ['@US-12', '@US-12/AK14', '@R-07/AK1', '@TC-12-21'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: R at the studio on day D from 10:00 to 11:00, written straight into the table (version 1, no audit record)
    const { day, service } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const booking = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: TIME.ten, to: TIME.eleven });
    const before = await us12.booking(booking.id);
    const form = new Us12EditForm(page);

    // Act: step 1, the form shows day D and 10:00; step 2, 09:15 and "Uložit změny"
    await form.open(booking.id);
    await expect(form.dayField).toHaveValue(day.iso);
    await expect(form.timeField).toHaveValue(TIME.ten);
    await form.fillTime('09:15');
    const first = await form.save();

    // Assert: a warning about the grid and nothing else, nothing saved, no audit record
    expect(first.status).toBe(200);
    expect(first.state?.status).toBe(STATE.confirm);
    expect(first.state?.violations).toEqual([VIOLATION.notOnGrid]);
    expect(first.state?.fingerprint ?? '').not.toBe('');
    await expect(form.warning).toBeVisible();
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.NOT_ON_GRID]);
    await expect(form.saveAnywayButton).toBeVisible();
    expect(await us12.booking(booking.id)).toEqual(before);
    expect(await us12.auditOf(booking.id)).toEqual([]);

    // Act: step 3
    const second = await form.saveAnyway();

    // Assert: saved; R is from 9:15 to 10:15, version 2, one audit record with the old and the new start
    expect(second.status).toBe(200);
    expect(second.state?.status).toBe(STATE.saved);
    const start = pragueInstant(day.iso, '09:15');
    const row = await us12.booking(booking.id);
    expect(row.version).toBe(2);
    expect(row.startsAtMs).toBe(start.getTime());
    expect(row.endsAtMs).toBe(start.getTime() + 60 * MINUTE_MS);
    const audit = await us12.auditOf(booking.id);
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({ ...AUDIT_UPDATED, entityId: booking.id });
    expect(audit[0].before).toEqual({ startsAt: pragueInstant(day.iso, TIME.ten).toISOString() });
    expect(audit[0].after).toEqual({ startsAt: start.toISOString() });
    await expect(form.savedMessage).toBeVisible();
    await expect(form.timeField).toHaveValue('09:15');
  },
);

// TC-12-22
// US-12/AK15: Když majitelka při úpravě přesune rezervaci na dnešek, pak aplikace upozorní na porušené pravidlo (dnešek) a uloží úpravu až po potvrzení. (zdroj: R-07/AK1)
test(
  'moving an existing booking to today warns first and saves only after "Přesto uložit"',
  { tag: ['@US-12', '@US-12/AK15', '@R-07/AK1', '@TC-12-22'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: the server shows today 12:00; today is open from 9:00 to 17:00; R is on day D from 10:00 to 11:00
    const { day, service } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const today = dayFromToday(0);
    await prepareDays({ db, rules }, [today]);
    const booking = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: TIME.ten, to: TIME.eleven });
    const before = await us12.booking(booking.id);
    const form = new Us12EditForm(page);

    // Act: step 1, today and 14:00
    await form.open(booking.id);
    await form.fillDay(today.iso);
    await form.fillTime('14:00');
    const first = await form.save();

    // Assert: a warning that the day is today (and nothing else), nothing saved
    expect(first.status).toBe(200);
    expect(first.state?.status).toBe(STATE.confirm);
    expect(first.state?.violations).toEqual([VIOLATION.today]);
    await expect(form.warning).toBeVisible();
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.BOOKING_CLOSED]);
    await expect(form.warning).toContainText('dnes');
    expect(await us12.booking(booking.id)).toEqual(before);
    expect(await us12.auditOf(booking.id)).toEqual([]);

    // Act: step 2
    const second = await form.saveAnyway();

    // Assert: R is today from 14:00 to 15:00, version 2, one audit record
    expect(second.state?.status).toBe(STATE.saved);
    const start = pragueInstant(today.iso, '14:00');
    const row = await us12.booking(booking.id);
    expect(row.version).toBe(2);
    expect(row.startsAtMs).toBe(start.getTime());
    expect(row.endsAtMs).toBe(start.getTime() + 60 * MINUTE_MS);
    expect(await updatesOf(us12, booking.id)).toHaveLength(1);
    expect(await us12.auditOf(booking.id)).toHaveLength(1);
  },
);

// TC-12-23
// US-12/AK16: Když majitelka při úpravě přesune rezervaci na zítřek po uzávěrce (úprava dnes v 18:00 na zítřejší 10:00), pak aplikace upozorní na porušené pravidlo (uzávěrka) a uloží úpravu až po potvrzení. (zdroj: R-07/AK1)
test(
  'moving an existing booking to tomorrow at 18:00 warns about the cutoff, one minute earlier it is saved at once',
  { tag: ['@US-12', '@US-12/AK16', '@R-07/AK1', '@TC-12-23'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: tomorrow is open from 9:00 to 17:00; R on day D from 10:00 to 11:00 and R2 from 14:00 to 15:00
    const { day, service } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const today = dayFromToday(0);
    const tomorrow = dayFromToday(1);
    await prepareDays({ db, rules }, [tomorrow]);
    const first = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: TIME.ten, to: TIME.eleven });
    const second = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: '14:00', to: '15:00' });
    const form = new Us12EditForm(page);
    const beforeFirst = await us12.booking(first.id);

    // Act: steps 1 and 2, the clock shows today 18:00 just before the click (the server clock goes on after it is set)
    await form.open(first.id);
    await form.fillDay(tomorrow.iso);
    await form.fillTime(TIME.ten);
    const minuteA = startMinute();
    await serverClock.set(pragueInstant(today.iso, '18:00'));
    const warned = await form.save();
    minuteA.requireHeld();

    // Assert: a warning about the closing of the booking (and nothing else), nothing saved
    expect(warned.status).toBe(200);
    expect(warned.state?.status).toBe(STATE.confirm);
    expect(warned.state?.violations).toEqual([VIOLATION.today]);
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.BOOKING_CLOSED]);
    expect(await us12.booking(first.id)).toEqual(beforeFirst);
    expect(await us12.auditOf(first.id)).toEqual([]);

    // Act: step 3
    const confirmed = await form.saveAnyway();

    // Assert: R is tomorrow from 10:00 to 11:00, version 2, one audit record
    expect(confirmed.state?.status).toBe(STATE.saved);
    const rowFirst = await us12.booking(first.id);
    expect(rowFirst.version).toBe(2);
    expect(rowFirst.startsAtMs).toBe(pragueInstant(tomorrow.iso, TIME.ten).getTime());
    expect(rowFirst.endsAtMs).toBe(pragueInstant(tomorrow.iso, TIME.eleven).getTime());
    expect(await us12.auditOf(first.id)).toHaveLength(1);

    // Act: steps 4 and 5, R2 to tomorrow 14:00 with the clock at today 17:59 just before the click
    await form.open(second.id);
    await form.fillDay(tomorrow.iso);
    await form.fillTime('14:00');
    const minuteB = startMinute();
    await serverClock.set(pragueInstant(today.iso, '17:59'));
    const saved = await form.save();
    minuteB.requireHeld();

    // Assert: saved at once without a warning; R2 is tomorrow from 14:00 to 15:00, version 2, one audit record
    expect(saved.status).toBe(200);
    expect(saved.state?.status).toBe(STATE.saved);
    await expect(form.warning).toHaveCount(0);
    await expect(form.saveAnywayButton).toHaveCount(0);
    const rowSecond = await us12.booking(second.id);
    expect(rowSecond.version).toBe(2);
    expect(rowSecond.startsAtMs).toBe(pragueInstant(tomorrow.iso, '14:00').getTime());
    expect(rowSecond.endsAtMs).toBe(pragueInstant(tomorrow.iso, timeAfter('14:00', 60)).getTime());
    expect(await us12.auditOf(second.id)).toHaveLength(1);
  },
);

// TC-12-24
// US-12/AK17: Když majitelka při úpravě přesune rezervaci na den „dnes + 91 dní“, pak aplikace upozorní na porušené pravidlo (nejzazší termín) a uloží úpravu až po potvrzení. (zdroj: R-07/AK1)
test(
  'moving an existing booking to today plus 91 days warns, to today plus 90 days it is saved at once',
  { tag: ['@US-12', '@US-12/AK17', '@R-07/AK1', '@TC-12-24'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: the furthest day is the default 90 days; both far days are open from 9:00 to 17:00; R and R2 are on day D
    const { day, service } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const tooFar = dayFromToday(91);
    const lastDay = dayFromToday(90);
    await prepareDays({ db, rules }, [tooFar, lastDay]);
    const first = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: TIME.ten, to: TIME.eleven });
    const second = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: '14:00', to: '15:00' });
    const form = new Us12EditForm(page);
    const beforeFirst = await us12.booking(first.id);

    // Act: step 1, R to today plus 91 days at 10:00
    await form.open(first.id);
    await form.fillDay(tooFar.iso);
    await form.fillTime(TIME.ten);
    const warned = await form.save();

    // Assert: a warning about the furthest day (and nothing else), nothing saved
    expect(warned.status).toBe(200);
    expect(warned.state?.status).toBe(STATE.confirm);
    expect(warned.state?.violations).toEqual([VIOLATION.tooFar]);
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.TOO_FAR_AHEAD]);
    expect(await us12.booking(first.id)).toEqual(beforeFirst);
    expect(await us12.auditOf(first.id)).toEqual([]);

    // Act: step 2
    const confirmed = await form.saveAnyway();

    // Assert: R is on the day plus 91 from 10:00, version 2, one audit record
    expect(confirmed.state?.status).toBe(STATE.saved);
    const rowFirst = await us12.booking(first.id);
    expect(rowFirst.version).toBe(2);
    expect(rowFirst.startsAtMs).toBe(pragueInstant(tooFar.iso, TIME.ten).getTime());
    expect(await us12.auditOf(first.id)).toHaveLength(1);

    // Act: step 3, R2 to today plus 90 days at 10:00
    await form.open(second.id);
    await form.fillDay(lastDay.iso);
    await form.fillTime(TIME.ten);
    const saved = await form.save();

    // Assert: saved at once without a warning; R2 is on the day plus 90 from 10:00, version 2, one audit record
    expect(saved.status).toBe(200);
    expect(saved.state?.status).toBe(STATE.saved);
    await expect(form.warning).toHaveCount(0);
    const rowSecond = await us12.booking(second.id);
    expect(rowSecond.version).toBe(2);
    expect(rowSecond.startsAtMs).toBe(pragueInstant(lastDay.iso, TIME.ten).getTime());
    expect(await us12.auditOf(second.id)).toHaveLength(1);
  },
);

// TC-12-66
// US-12/AK14: Když majitelka při úpravě rezervace přesune začátek mimo mřížku (9:15 při intervalu 30 minut), pak aplikace upozorní na porušené pravidlo a uloží úpravu až po potvrzení. (zdroj: R-07/AK1)
test(
  'a second sending with "Uložit změny" after the warning is not a confirmation, only "Přesto uložit" saves',
  { tag: ['@US-12', '@US-12/AK14', '@R-07/AK1', '@TC-12-66'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, testBookings, us12 }) => {
    // Arrange: R on day D from 10:00 to 11:00, moved to 09:15 (only the grid is broken)
    const { day, service } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const booking = await addBooking({ testBookings, us12 }, { service, isoDay: day.iso, from: TIME.ten, to: TIME.eleven });
    const before = await us12.booking(booking.id);
    const form = new Us12EditForm(page);
    await form.open(booking.id);
    await form.fillTime('09:15');

    // Act: step 1, the warning
    const first = await form.save();
    expect(first.state?.status).toBe(STATE.confirm);
    await expect(form.saveAnywayButton).toBeVisible();

    // Act: step 2, "Uložit změny" again, nothing changed in the form
    const again = await form.saveWithRequest();

    // Assert: the sending carries no confirmation, so the answer is the warning again; nothing saved
    expect(again.sent.fieldValue('confirm')).toBeUndefined();
    expect(again.reply.status).toBe(200);
    expect(again.reply.state?.status).toBe(STATE.confirm);
    expect(again.reply.state?.violations).toEqual([VIOLATION.notOnGrid]);
    await expect(form.warningItems).toHaveText([VIOLATION_TEXT.NOT_ON_GRID]);
    expect(await us12.booking(booking.id)).toEqual(before);
    expect(await us12.auditOf(booking.id)).toEqual([]);

    // Act: step 3
    const saved = await form.saveAnyway();

    // Assert: saved, R is from 9:15 to 10:15, version 2, one audit record
    expect(saved.state?.status).toBe(STATE.saved);
    const start = pragueInstant(day.iso, '09:15');
    const row = await us12.booking(booking.id);
    expect(row.version).toBe(2);
    expect(row.startsAtMs).toBe(start.getTime());
    expect(row.endsAtMs).toBe(start.getTime() + 60 * MINUTE_MS);
    expect(await us12.auditOf(booking.id)).toHaveLength(1);
  },
);
