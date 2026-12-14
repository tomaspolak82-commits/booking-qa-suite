// US-13 AK1, AK4: the owner's block decides about a client's send: a send for a time inside a block is refused (also with an offer opened before
// the block, with a time that was never offered, and with a massage that only runs partly into the block), the time right before and right
// after the block is saved (also at the client's home with a pause for the way), and after the block is removed the time is booked again.
// Test cases: docs/test-cases/US-13-zapis-a-ucinek-blokace.md (TC-13-02, TC-13-09, TC-13-32).
// The client's send is judged by the answer of the server to that very click (status 200, state error with the code SLOT_TAKEN or saved), the
// alert with the whole text on the page and the database (no row of the refused client, one pending row of the accepted one).
import { SAVED_TEXT, TIMES_BLOCK_13_15, TIMES_NO_BLOCK } from '../../data/us13';
import { BlockForm } from '../../pages/us13-block-form';
import { CLIENT_HOME, Us13Client } from '../../pages/us13-client';
import { newClient } from '../../support/clients';
import { expect, test } from '../../support/us13-fixtures';
import { startDay } from '../../support/us13-start';

// TC-13-02
// US-13/AK1: Když majitelka zablokuje úsek dne 13:00–15:00 (od–do po 5 minutách), pak se klientům čas v tomto úseku nenabídne a odeslání rezervace na něj neprojde. (zdroj: M-5, M-5/AK1)
// Tady část o odeslání: s nabídkou otevřenou před blokací, s podvrženým časem a s masáží, která do blokace zasahuje jen částí.
test(
  'a send for a time inside the block is refused, the times right before and after the block are saved',
  { tag: ['@US-13', '@US-13/AK1', '@M-5/AK1', '@TC-13-02', '@core'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testBookings, testContact, us13 }) => {
    // Arrange: day D, the owner, one client of its own for every send
    const { day, service, ownerPhone } = await startDay({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact });
    const client = new Us13Client(clientPage, testBookings, ownerPhone);
    const form = new BlockForm(page);
    const staleClient = newClient(testBookings);
    const forgedClients = [
      { time: '14:00', who: newClient(testBookings) },
      { time: '12:30', who: newClient(testBookings) },
      { time: '14:30', who: newClient(testBookings) },
    ];
    const beforeClient = newClient(testBookings);
    const afterClient = newClient(testBookings);

    // Step 1: the client has the offer open and 13:30 chosen (it is free)
    const offerBefore = await client.showOffer(service.name, day.iso);
    await client.fill('13:30', staleClient, day.iso);
    // Step 2: the owner blocks 13:00-15:00
    await form.open();
    await us13.mark();
    const written = await form.submitBlock(day.iso, '13:00', '15:00');
    // Step 3: the stale send is refused
    const staleReply = await client.send();

    expect(offerBefore).toContain('13:30');
    expect(written.verdict).toBe('HTTP 200 saved');
    await expect(form.status).toHaveText(SAVED_TEXT);
    expect(staleReply.status).toBe(200);
    expect(staleReply.sentTime).toBe('13:30');
    await client.expectRefused(staleReply);
    expect(await testBookings.findByCustomerName(staleClient.name)).toEqual([]);

    // Steps 4 to 6: a time that is not on offer any more, a massage that runs into the start of the block, a massage that starts inside it;
    // every send from a new offer, the time added to the form by hand
    for (const { time, who } of forgedClients) {
      const offered = await client.showOffer(service.name, day.iso);
      expect(offered).not.toContain(time);
      await client.fill(time, who, day.iso, { forged: true });
      const reply = await client.send();
      expect(reply.status).toBe(200);
      // The request really carried the forged time
      expect(reply.sentTime).toBe(time);
      await client.expectRefused(reply);
      expect(await testBookings.findByCustomerName(who.name)).toEqual([]);
    }

    // Step 7: 12:00 ends exactly when the block starts, so it is offered and saved
    const offerForBefore = await client.showOffer(service.name, day.iso);
    expect(offerForBefore).toContain('12:00');
    await client.fill('12:00', beforeClient, day.iso);
    const beforeReply = await client.send();
    expect(beforeReply.status).toBe(200);
    expect(beforeReply.sentTime).toBe('12:00');
    const beforeRow = await client.expectSaved(beforeReply, beforeClient, { isoDay: day.iso, from: '12:00', to: '13:00' });
    expect(beforeRow.status).toBe('pending');

    // Step 8: 15:00 starts exactly when the block ends, so it is offered and saved
    const offerForAfter = await client.showOffer(service.name, day.iso);
    expect(offerForAfter).toContain('15:00');
    await client.fill('15:00', afterClient, day.iso);
    const afterReply = await client.send();
    expect(afterReply.status).toBe(200);
    expect(afterReply.sentTime).toBe('15:00');
    const afterRow = await client.expectSaved(afterReply, afterClient, { isoDay: day.iso, from: '15:00', to: '16:00' });
    expect(afterRow.status).toBe('pending');

    // The only block is still the one the owner wrote
    const blocks = await us13.added();
    expect(blocks.map((block) => [block.startsAt, block.endsAt])).toEqual([[`${day.iso} 13:00`, `${day.iso} 15:00`]]);
  },
);

// TC-13-09
// US-13/AK4: Když majitelka blokaci odstraní, pak se čas znovu nabízí klientům. (zdroj: M-5/AK1)
// Po odstranění blokace 13:00-15:00 se všech 15 časů nabízí a odeslání na 13:00 projde.
test(
  'after the block is removed its times are offered again and a send for 13:00 is saved',
  { tag: ['@US-13', '@US-13/AK4', '@M-5/AK1', '@TC-13-09', '@core'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testBookings, testContact, us13 }) => {
    const { day, service, ownerPhone } = await startDay({ page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact });
    const client = new Us13Client(clientPage, testBookings, ownerPhone);
    const form = new BlockForm(page);
    const booked = newClient(testBookings);

    // Step 1: the owner blocks 13:00-15:00
    await form.open();
    await us13.mark();
    const written = await form.submitBlock(day.iso, '13:00', '15:00');
    const [block] = await us13.added();
    // Step 2: the client sees the offer without 12:30 to 14:30
    const offerWithBlock = await client.showOffer(service.name, day.iso);
    // Step 3: the owner removes the block
    const removed = await form.remove(form.rowOfBlock(day.iso, '13:00', '15:00'));
    // Step 4: the client sees all 15 times and sends 13:00
    const offerAfter = await client.showOffer(service.name, day.iso);
    await client.fill('13:00', booked, day.iso);
    const reply = await client.send();

    expect(written.verdict).toBe('HTTP 200 saved');
    expect(block).toBeDefined();
    expect(offerWithBlock).toEqual([...TIMES_BLOCK_13_15]);
    expect(removed.verdict).toBe('HTTP 200 saved');
    await expect(form.rowOfBlock(day.iso, '13:00', '15:00')).toHaveCount(0);
    expect(await us13.exists(block.id)).toBe(false);
    expect(await us13.added()).toEqual([]);
    expect(offerAfter).toEqual([...TIMES_NO_BLOCK]);
    expect(reply.status).toBe(200);
    const row = await client.expectSaved(reply, booked, { isoDay: day.iso, from: '13:00', to: '14:00' });
    expect(row.status).toBe('pending');
  },
);

// TC-13-32
// US-13/AK1: Když majitelka zablokuje úsek dne 13:00–15:00 (od–do po 5 minutách), pak se klientům čas v tomto úseku nenabídne a odeslání rezervace na něj neprojde. (zdroj: M-5, M-5/AK1)
// Hraniční případ: u masáže u klienta doma s pauzou na přesun 30 minut se kolem blokace pauza nevyžaduje (zdroj: R-02/AK7).
test(
  'at the client home the times right before and after the block are offered and saved, no pause for the way is added around the block',
  { tag: ['@US-13', '@US-13/AK1', '@M-5/AK1', '@R-02/AK7', '@TC-13-32'] },
  async ({ page, clientPage, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testBookings, testContact, us13 }) => {
    // The pause for the way is 30 minutes (the default of the rules, written out so the test case's premise is visible)
    const { day, service, ownerPhone } = await startDay(
      { page, db, ownerPassword, testOwner, serverClock, testSettings, testServices, testContact },
      { travelPauseMinutes: 30 },
    );
    const client = new Us13Client(clientPage, testBookings, ownerPhone);
    const form = new BlockForm(page);
    const beforeClient = newClient(testBookings);
    const afterClient = newClient(testBookings);

    // Step 1: the owner blocks 13:00-15:00
    await form.open();
    await us13.mark();
    const written = await form.submitBlock(day.iso, '13:00', '15:00');
    // Step 2: the offer at the client's home
    const offer = await client.showOfferAt(CLIENT_HOME, service.name, day.iso);
    // Step 3: 12:00 (ends exactly at 13:00) is sent with name, phone and address
    await client.fill('12:00', beforeClient, day.iso);
    const beforeReply = await client.send();
    const beforeRow = await client.expectSaved(beforeReply, beforeClient, { isoDay: day.iso, from: '12:00', to: '13:00' });
    // Step 4: a new offer, 15:00 (starts exactly at 15:00)
    const offerAgain = await client.showOfferAt(CLIENT_HOME, service.name, day.iso);
    await client.fill('15:00', afterClient, day.iso);
    const afterReply = await client.send();
    const afterRow = await client.expectSaved(afterReply, afterClient, { isoDay: day.iso, from: '15:00', to: '16:00' });

    expect(written.verdict).toBe('HTTP 200 saved');
    expect(offer).toEqual([...TIMES_BLOCK_13_15]);
    expect(offerAgain).toContain('15:00');
    expect(beforeReply.status).toBe(200);
    expect(beforeRow).toMatchObject({ status: 'pending', location: 'client_home' });
    expect(afterReply.status).toBe(200);
    expect(afterRow).toMatchObject({ status: 'pending', location: 'client_home' });
  },
);
