// US-09 AK11: a pending booking whose time has passed stays pending, is not cancelled by itself and stays in the bar.
// The clock of the server moves only the "today" of the overview; what the database reads (now() in SQL) keeps real time, so a
// booking that must be over for the database is written in the real past (docs/test-cases/US-09-prehled-rezervaci.md, "Čas").
// Test cases: docs/test-cases/US-09-prehled-rezervaci.md (TC-09-24, TC-09-25).
import { overviewTexts } from '../../data/overview';
import { dayFromToday, pragueInstant } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { addBooking, barRowPattern, factsOf, requireNothingForeign, requireOverInDatabase, statusOf } from '../../support/overview-data';
import { addDays, weekOf } from '../../support/overview-days';
import { startOverview } from '../../support/overview-session';

// TC-09-24
// US-09/AK11: Když čekající rezervace nebyla potvrzena a její čas už proběhl, pak zůstane ve stavu čeká na potvrzení, nezruší se sama a je dál v liště čekajících. (zdroj: R-17/AK1)
test(
  'a pending booking whose time has passed stays pending and in the bar while the time goes on',
  { tag: ['@US-09', '@US-09/AK11', '@R-17/AK1', '@TC-09-24'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testBookings }) => {
    // Arrange: FA today 09:00-10:00 (by the clock of the server), FB thirty real days ago (over for the database too)
    const { overview, service, d0 } = await startOverview({ page, db, ownerPassword, testOwner, serverClock, testServices });
    const past = dayFromToday(-30).iso;
    await requireNothingForeign(db, past, past, 'cizí rezervace v čase testu');
    const fa = await addBooking(testBookings, service, { isoDay: d0, from: '09:00', to: '10:00', status: 'pending' });
    const fb = await addBooking(testBookings, service, { isoDay: past, from: '10:00', to: '11:00', status: 'pending' });
    await requireOverInDatabase(db, fb.id);
    const before = { fa: await factsOf(db, fa.id), fb: await factsOf(db, fb.id) };
    expect(before.fa.status).toBe('pending');
    expect(before.fb.status).toBe('pending');

    // Step 1: 09:30 on D0, FA has not ended yet
    await serverClock.set(pragueInstant(d0, '09:30'));
    expect(await overview.open('/sprava')).toBe(200);
    await overview.expectDays(weekOf(d0));
    // The first load is checked against the prepared data (term, service, name, phone), the later ones against the first
    await expect(overview.pendingRow(fa.name)).toHaveText(barRowPattern(d0, '09:00', service.name, fa));
    await expect(overview.pendingRow(fb.name)).toHaveText(barRowPattern(past, '10:00', service.name, fb));
    const faRow = await overview.pendingRowText(fa.name);
    const fbRow = await overview.pendingRowText(fb.name);
    await expect(overview.confirmInBar(fa.name)).toBeVisible();
    await expect(overview.confirmInBar(fb.name)).toBeVisible();
    await expect(overview.bookingStatus(fa.name)).toHaveText(overviewTexts.status.pending);
    expect({ fa: await factsOf(db, fa.id), fb: await factsOf(db, fb.id) }).toEqual(before);

    // Step 2: 10:30 on D0, FA has ended: the same rows, the same buttons, the same status in the day
    await serverClock.set(pragueInstant(d0, '10:30'));
    expect(await overview.open('/sprava')).toBe(200);
    await overview.expectDays(weekOf(d0));
    expect(await overview.pendingRowText(fa.name)).toBe(faRow);
    expect(await overview.pendingRowText(fb.name)).toBe(fbRow);
    await expect(overview.confirmInBar(fa.name)).toBeVisible();
    await expect(overview.confirmInBar(fb.name)).toBeVisible();
    await expect(overview.bookingStatus(fa.name)).toHaveText(overviewTexts.status.pending);
    expect({ fa: await factsOf(db, fa.id), fb: await factsOf(db, fb.id) }).toEqual(before);

    // Step 3: ten days later: still in the bar with the same rows and buttons (the day of FA is not shown any more)
    await serverClock.set(pragueInstant(addDays(d0, 10), '12:00'));
    expect(await overview.open('/sprava')).toBe(200);
    await overview.expectDays(weekOf(addDays(d0, 10)));
    expect(await overview.pendingRowText(fa.name)).toBe(faRow);
    expect(await overview.pendingRowText(fb.name)).toBe(fbRow);
    await expect(overview.confirmInBar(fa.name)).toBeVisible();
    await expect(overview.confirmInBar(fb.name)).toBeVisible();

    // Step 4: nothing changed the bookings in the database
    expect({ fa: await factsOf(db, fa.id), fb: await factsOf(db, fb.id) }).toEqual(before);
  },
);

// TC-09-25
// US-09/AK11: Když čekající rezervace nebyla potvrzena a její čas už proběhl, pak zůstane ve stavu čeká na potvrzení ... (zdroj: R-17/AK1)
// Hraniční případ: v přehledu minulého dne je neprošlá čekající rezervace dál se stavem „čeká na potvrzení“.
test(
  'in the overview of a past day the pending booking is still pending',
  { tag: ['@US-09', '@US-09/AK11', '@R-17/AK1', '@TC-09-25'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testBookings }) => {
    // Arrange: GA pending and GB confirmed thirty real days ago; GA is over for the database too
    const { overview, service } = await startOverview({ page, db, ownerPassword, testOwner, serverClock, testServices });
    const past = dayFromToday(-30).iso;
    await requireNothingForeign(db, past, past, 'cizí rezervace v čase testu');
    const ga = await addBooking(testBookings, service, { isoDay: past, from: '10:00', to: '11:00', status: 'pending' });
    const gb = await addBooking(testBookings, service, { isoDay: past, from: '11:00', to: '12:00', status: 'confirmed' });
    await requireOverInDatabase(db, ga.id);

    // Act: the day view of that day
    expect(await overview.open(`/sprava?pohled=den&den=${past}`)).toBe(200);
    await overview.expectDays([past]);

    // Assert: GA is pending in the day and in the bar, GB is confirmed in the day and not in the bar
    await expect(overview.bookingStatus(ga.name)).toHaveText(overviewTexts.status.pending);
    await expect(overview.bookingStatus(gb.name)).toHaveText(overviewTexts.status.confirmed);
    await expect(overview.pendingRow(ga.name)).toHaveCount(1);
    await expect(overview.pendingRow(gb.name)).toHaveCount(0);
    expect(await statusOf(db, ga.id)).toBe('pending');
    expect(await statusOf(db, gb.id)).toBe('confirmed');
  },
);
