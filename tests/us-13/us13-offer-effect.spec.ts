// US-13 AK1, AK3, AK5: a block the owner writes through the form is saved exactly as entered, and the client is not offered any time that
// would run into it; a whole-day block covers the whole Prague day (also on the days of the clock change) and does not run into the next
// day; with two overlapping blocks the time of the remaining one stays taken.
// Test cases: docs/test-cases/US-13-zapis-a-ucinek-blokace.md (TC-13-01, TC-13-03, TC-13-06, TC-13-07, TC-13-08, TC-13-11, TC-13-12).
// The expected lists of times are written from the rules (data/us13.ts), the blocks are written by the owner's form and read from the database.
import {
  ALL_STARTS_60_ROUND_THE_CLOCK,
  SAVED_TEXT,
  STARTS_60_ROUND_THE_CLOCK_ON_CLOCK_CHANGE_DAY,
  TIMES_BLOCK_12_55_13_05,
  TIMES_BLOCK_13_15,
  TIMES_BLOCK_14_16,
  TIMES_BLOCKS_13_15_AND_14_16,
  TIMES_NO_BLOCK,
} from '../../data/us13';
import { BlockForm } from '../../pages/us13-block-form';
import { Us13Client } from '../../pages/us13-client';
import { expect, test } from '../../support/us13-fixtures';
import { startClockChange, startDay } from '../../support/us13-start';

// TC-13-01
// US-13/AK1: Když majitelka zablokuje úsek dne 13:00–15:00 (od–do po 5 minutách), pak se klientům čas v tomto úseku nenabídne a odeslání rezervace na něj neprojde. (zdroj: M-5, M-5/AK1)
// Tady část o nabídce: blokace 13:00-15:00 vyřadí časy, které by do ní zasáhly; čas těsně před a těsně za zůstane.
test(
  'a block 13:00-15:00 is saved and the client is not offered any time that would run into it',
  { tag: ['@US-13', '@US-13/AK1', '@M-5/AK1', '@TC-13-01', '@core'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testBookings, testContact, us13 }) => {
    // Arrange: day D, service A (60 minutes), the owner logged in, the clock of the server on today 12:00
    const { day, service, ownerPhone } = await startDay({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact });
    const client = new Us13Client(clientPage, testBookings, ownerPhone);
    const form = new BlockForm(page);

    // Act, step 1: the client sees all 15 times
    const before = await client.showOffer(service.name, day.iso);
    // Act, step 2: the owner writes the block
    await form.open();
    await us13.mark();
    const reply = await form.submitBlock(day.iso, '13:00', '15:00');
    // Act, step 3: the client loads the offer again
    const after = await client.showOffer(service.name, day.iso);

    // Assert
    expect(before).toEqual([...TIMES_NO_BLOCK]);
    expect(reply.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    await expect(form.rowOfBlock(day.iso, '13:00', '15:00')).toHaveCount(1);
    const added = await us13.added();
    expect(added.map((block) => [block.startsAt, block.endsAt])).toEqual([[`${day.iso} 13:00`, `${day.iso} 15:00`]]);
    expect(after).toEqual([...TIMES_BLOCK_13_15]);
    expect(after).toContain('12:00');
    expect(after).toContain('15:00');
    expect(after).not.toContain('12:30');
    expect(after).not.toContain('14:30');
  },
);

// TC-13-03
// US-13/AK1: Když majitelka zablokuje úsek dne 13:00–15:00 (od–do po 5 minutách), pak se klientům čas v tomto úseku nenabídne a odeslání rezervace na něj neprojde. (zdroj: M-5, M-5/AK1)
// Hraniční případ: blokace 12:55-13:05 s minutami mimo celé a půl hodiny se uloží přesně a vyřadí jen časy, do kterých zasahuje.
test(
  'a block 12:55-13:05 is saved to the minute and removes only the times it runs into',
  { tag: ['@US-13', '@US-13/AK1', '@M-5/AK1', '@TC-13-03'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testBookings, testContact, us13 }) => {
    const { day, service, ownerPhone } = await startDay({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact });
    const client = new Us13Client(clientPage, testBookings, ownerPhone);
    const form = new BlockForm(page);

    const before = await client.showOffer(service.name, day.iso);
    await form.open();
    await us13.mark();
    const reply = await form.submitBlock(day.iso, '12:55', '13:05');
    const after = await client.showOffer(service.name, day.iso);

    expect(before).toEqual([...TIMES_NO_BLOCK]);
    expect(reply.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    // The block is stored as entered, not rounded to the half hour
    const added = await us13.added();
    expect(added.map((block) => [block.startsAt, block.endsAt])).toEqual([[`${day.iso} 12:55`, `${day.iso} 13:05`]]);
    expect(after).toEqual([...TIMES_BLOCK_12_55_13_05]);
    for (const taken of ['12:00', '12:30', '13:00']) expect(after).not.toContain(taken);
    for (const free of ['11:30', '13:30']) expect(after).toContain(free);
  },
);

// TC-13-06
// US-13/AK3: Když majitelka zablokuje celý den, pak se klientům v tomto dni nenabídne žádný čas; i v den přechodu času (23 nebo 25 hodin) pokryje blokace celý pražský den. (zdroj: M-5/AK1)
// Tady běžný den: blokace D zruší nabídku celého dne a nepřeteče do dne D2.
test(
  'a whole-day block removes every time of the day and does not run into the next open day',
  { tag: ['@US-13', '@US-13/AK3', '@M-5/AK1', '@TC-13-06', '@core'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testBookings, testContact, us13 }) => {
    const { day, day2, service, ownerPhone } = await startDay({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact });
    const client = new Us13Client(clientPage, testBookings, ownerPhone);
    const form = new BlockForm(page);

    const before = await client.showOffer(service.name, day.iso);
    await form.open();
    await us13.mark();
    const reply = await form.submitWholeDay(day.iso);
    const afterOnD = await client.showOffer(service.name, day.iso);
    // The sentence is on the page of D, so it is read before the page of D2 replaces it
    await expect(client.noFreeTime).toBeVisible();
    const onD2 = await client.showOffer(service.name, day2.iso);

    expect(before).toEqual([...TIMES_NO_BLOCK]);
    expect(reply.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    // The list shows "celý den", not 00:00-00:00
    await expect(form.rowOfWholeDay(day.iso)).toHaveCount(1);
    await expect(form.rowOfWholeDay(day.iso)).not.toContainText('00:00');
    // The database: from the midnight of D to the midnight of the next day, 24 hours
    const added = await us13.added();
    expect(added).toHaveLength(1);
    expect(await us13.wholeDay(added[0].id, day.iso)).toEqual({ startsAtMidnight: true, endsAtNextMidnight: true, hours: 24 });
    // The client: no time on D (and the sentence above); all 15 times on D2
    expect(afterOnD).toEqual([]);
    expect(onD2).toEqual([...TIMES_NO_BLOCK]);
  },
);

// TC-13-07
// US-13/AK3: Když majitelka zablokuje celý den, pak se klientům v tomto dni nenabídne žádný čas; i v den přechodu času (23 nebo 25 hodin) pokryje blokace celý pražský den. (zdroj: M-5/AK1)
// Hraniční případ: den jarní změny času (23 hodin) se pokryje celý a blokace nepřeteče do pondělí.
test(
  'a whole-day block on the day of the change to summer time covers the 23 hour day and does not run into Monday',
  { tag: ['@US-13', '@US-13/AK3', '@M-5/AK1', '@TC-13-07'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testBookings, testContact, us13 }) => {
    const { week, next, service, ownerPhone } = await startClockChange({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact }, 'spring');
    const client = new Us13Client(clientPage, testBookings, ownerPhone);
    const form = new BlockForm(page);

    const before = await client.showOffer(service.name, week.change.iso);
    await form.open();
    await us13.mark();
    const reply = await form.submitWholeDay(week.change.iso);
    const afterOnY = await client.showOffer(service.name, week.change.iso);
    await expect(client.noFreeTime).toBeVisible();
    const onMonday = await client.showOffer(service.name, next.iso);

    expect(before).toEqual([...STARTS_60_ROUND_THE_CLOCK_ON_CLOCK_CHANGE_DAY]);
    expect(before).toHaveLength(45);
    expect(reply.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    await expect(form.rowOfWholeDay(week.change.iso)).toHaveCount(1);
    const added = await us13.added();
    expect(added).toHaveLength(1);
    expect(await us13.wholeDay(added[0].id, week.change.iso)).toEqual({ startsAtMidnight: true, endsAtNextMidnight: true, hours: 23 });
    expect(afterOnY).toEqual([]);
    expect(onMonday).toEqual([...ALL_STARTS_60_ROUND_THE_CLOCK]);
    expect(onMonday).toHaveLength(47);
  },
);

// TC-13-08
// US-13/AK3: Když majitelka zablokuje celý den, pak se klientům v tomto dni nenabídne žádný čas; i v den přechodu času (23 nebo 25 hodin) pokryje blokace celý pražský den. (zdroj: M-5/AK1)
// Hraniční případ: den podzimní změny času (25 hodin) se pokryje celý, i poslední hodina dne.
test(
  'a whole-day block on the day of the change to winter time covers the 25 hour day, also its last hour',
  { tag: ['@US-13', '@US-13/AK3', '@M-5/AK1', '@TC-13-08'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testBookings, testContact, us13 }) => {
    const { week, service, ownerPhone } = await startClockChange({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact }, 'autumn');
    const client = new Us13Client(clientPage, testBookings, ownerPhone);
    const form = new BlockForm(page);

    const before = await client.showOffer(service.name, week.change.iso);
    await form.open();
    await us13.mark();
    const reply = await form.submitWholeDay(week.change.iso);
    const afterOnY = await client.showOffer(service.name, week.change.iso);
    await expect(client.noFreeTime).toBeVisible();

    expect(before).toEqual([...STARTS_60_ROUND_THE_CLOCK_ON_CLOCK_CHANGE_DAY]);
    expect(before).toHaveLength(45);
    expect(reply.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    await expect(form.rowOfWholeDay(week.change.iso)).toHaveCount(1);
    const added = await us13.added();
    expect(added).toHaveLength(1);
    expect(await us13.wholeDay(added[0].id, week.change.iso)).toEqual({ startsAtMidnight: true, endsAtNextMidnight: true, hours: 25 });
    // Not even 23:00, the time that a block of 24 hours instead of 25 would leave free
    expect(afterOnY).toEqual([]);
    expect(afterOnY).not.toContain('23:00');
  },
);

// TC-13-11
// US-13/AK5: Když se blokace překrývají (např. 13:00–15:00 a 14:00–16:00) a majitelka odstraní jen jednu, pak zůstane čas, který kryje druhá blokace, klientům nenabízený; po odstranění obou se čas znovu nabízí. (zdroj: M-5/AK1, M-5/AK2)
// Tady se odstraní nejdřív první blokace B1 (13:00-15:00), pak druhá B2 (14:00-16:00).
test(
  'two overlapping blocks: after the first is removed the time of the second stays taken, after both it is offered again',
  { tag: ['@US-13', '@US-13/AK5', '@M-5/AK1', '@M-5/AK2', '@TC-13-11'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testBookings, testContact, us13 }) => {
    const { day, service, ownerPhone } = await startDay({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact });
    const client = new Us13Client(clientPage, testBookings, ownerPhone);
    const form = new BlockForm(page);

    // Step 1: both blocks written by the owner's form
    await form.open();
    const savedB1 = await form.submitBlock(day.iso, '13:00', '15:00');
    const savedB2 = await form.submitBlock(day.iso, '14:00', '16:00');
    // Step 2
    const withBoth = await client.showOffer(service.name, day.iso);
    // Step 3 and 4: B1 removed
    const removedB1 = await form.remove(form.rowOfBlock(day.iso, '13:00', '15:00'));
    const withB2 = await client.showOffer(service.name, day.iso);
    const blocksAfterB1 = await us13.added();
    // Step 5 and 6: B2 removed
    const removedB2 = await form.remove(form.rowOfBlock(day.iso, '14:00', '16:00'));
    const withNone = await client.showOffer(service.name, day.iso);
    const blocksAfterB2 = await us13.added();

    expect(savedB1.verdict).toBe('HTTP 200 saved');
    expect(savedB2.verdict).toBe('HTTP 200 saved');
    expect(withBoth).toEqual([...TIMES_BLOCKS_13_15_AND_14_16]);
    expect(removedB1.verdict).toBe('HTTP 200 saved');
    await expect(form.rowOfBlock(day.iso, '13:00', '15:00')).toHaveCount(0);
    expect(blocksAfterB1.map((block) => [block.startsAt, block.endsAt])).toEqual([[`${day.iso} 14:00`, `${day.iso} 16:00`]]);
    // The time of B2 stays taken (13:30 to 15:30), the time that only B1 covered is free again (13:00)
    expect(withB2).toEqual([...TIMES_BLOCK_14_16]);
    expect(removedB2.verdict).toBe('HTTP 200 saved');
    await expect(form.rowOfBlock(day.iso, '14:00', '16:00')).toHaveCount(0);
    expect(blocksAfterB2).toEqual([]);
    expect(withNone).toEqual([...TIMES_NO_BLOCK]);
  },
);

// TC-13-12
// US-13/AK5: Když se blokace překrývají (např. 13:00–15:00 a 14:00–16:00) a majitelka odstraní jen jednu, pak zůstane čas, který kryje druhá blokace, klientům nenabízený; po odstranění obou se čas znovu nabízí. (zdroj: M-5/AK1, M-5/AK2)
// Hraniční případ: opačné pořadí, nejdřív se odstraní druhá blokace B2, pak první B1.
test(
  'two overlapping blocks: after the second is removed the time of the first stays taken',
  { tag: ['@US-13', '@US-13/AK5', '@M-5/AK1', '@M-5/AK2', '@TC-13-12'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testBookings, testContact, us13 }) => {
    const { day, service, ownerPhone } = await startDay({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact });
    const client = new Us13Client(clientPage, testBookings, ownerPhone);
    const form = new BlockForm(page);

    await form.open();
    const savedB1 = await form.submitBlock(day.iso, '13:00', '15:00');
    const savedB2 = await form.submitBlock(day.iso, '14:00', '16:00');
    const removedB2 = await form.remove(form.rowOfBlock(day.iso, '14:00', '16:00'));
    const blocksAfterB2 = await us13.added();
    const withB1 = await client.showOffer(service.name, day.iso);
    const removedB1 = await form.remove(form.rowOfBlock(day.iso, '13:00', '15:00'));
    const blocksAfterB1 = await us13.added();
    const withNone = await client.showOffer(service.name, day.iso);

    expect(savedB1.verdict).toBe('HTTP 200 saved');
    expect(savedB2.verdict).toBe('HTTP 200 saved');
    expect(removedB2.verdict).toBe('HTTP 200 saved');
    expect(blocksAfterB2.map((block) => [block.startsAt, block.endsAt])).toEqual([[`${day.iso} 13:00`, `${day.iso} 15:00`]]);
    // 15:00 and 15:30, which B2 covered before, are offered; 12:30 to 14:30 stay taken by B1
    expect(withB1).toEqual([...TIMES_BLOCK_13_15]);
    expect(withB1).toContain('15:00');
    expect(withB1).toContain('15:30');
    expect(removedB1.verdict).toBe('HTTP 200 saved');
    expect(blocksAfterB1).toEqual([]);
    expect(withNone).toEqual([...TIMES_NO_BLOCK]);
  },
);
