// US-10 AK3: a booking the owner cancels from its detail frees its time for the clients, and only its own time.
// Test cases: docs/test-cases/US-10-potvrzeni-a-zruseni.md (TC-10-05, TC-10-06). The client is in a second browser context with an address
// of its own; the offered times are read as lists and compared as sets of whole lists.
import { HOME_ADDRESS, OFFER_HOME, OFFER_STUDIO, us10Texts } from '../../data/us10-confirm';
import { Us10ConfirmClientOffer } from '../../pages/us10-confirm-client-offer';
import { Us10ConfirmDetail } from '../../pages/us10-confirm-detail';
import { newClientContext, secondClientAddress } from '../../support/second-client';
import { expect, test } from '../../support/us10-confirm-fixtures';
import { startUs10 } from '../../support/us10-confirm-start';

// TC-10-05
// US-10/AK3: Když majitelka zruší rezervaci z detailu, pak se její čas znovu nabízí klientům. (zdroj: M-3/AK2)
test(
  'cancelling a booking at the studio offers its time again and does not free the time of the booking next to it',
  { tag: ['@US-10', '@US-10/AK3', '@M-3/AK2', '@TC-10-05', '@core'] },
  async ({ page, browser, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData }) => {
    // Arrange: B (13:00 to 14:00, stays) and R (10:00 to 11:00, will be cancelled), both pending at the studio; default rules
    const { service, day } = await startUs10({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const clientContext = await newClientContext(browser, secondClientAddress());
    try {
      const client = new Us10ConfirmClientOffer(await clientContext.newPage());

      // Steps 1 and 2: with B only, the offer is "základ"; B takes 12:30, 13:00 and 13:30
      const stayed = await confirmData.addBooking({ service, isoDay: day, from: '13:00', to: '14:00', status: 'pending' });
      const base = await client.timesFor(OFFER_STUDIO, service.name, day);
      // Steps 3 and 4: with R as well, the offer is "před"
      const cancelled = await confirmData.addBooking({ service, isoDay: day, from: '10:00', to: '11:00', status: 'pending' });
      const before = await client.timesFor(OFFER_STUDIO, service.name, day);

      // Step 5: the owner cancels R with "Ruším já"
      const detail = new Us10ConfirmDetail(page);
      await detail.open(cancelled.id);
      const answer = await detail.cancel('owner');
      expect(answer.status).toBe(200);
      expect(await answer.state()).toEqual({ status: 'saved' });
      await expect(detail.status).toHaveText(us10Texts.status.cancelled);

      // Step 6: the offer after the cancellation
      const after = await client.timesFor(OFFER_STUDIO, service.name, day);

      // Assert: R took 9:30, 10:00 and 10:30 and the cancellation gives exactly them back
      const taken = ['09:30', '10:00', '10:30'];
      expect(base).toEqual(expect.arrayContaining(taken));
      expect(before).toEqual(base.filter((time) => !taken.includes(time)));
      expect(after).toEqual(base);
      // Assert: B still takes 12:30, 13:00 and 13:30, before and after the cancellation
      for (const stillTaken of ['12:30', '13:00', '13:30']) {
        expect(base).not.toContain(stillTaken);
        expect(after).not.toContain(stillTaken);
      }
      expect((await confirmData.row(cancelled.id)).status).toBe('cancelled');
      expect((await confirmData.row(stayed.id)).status).toBe('pending');
    } finally {
      await clientContext.close();
    }
  },
);

// TC-10-06
// US-10/AK3: Když majitelka zruší rezervaci z detailu, pak se její čas znovu nabízí klientům. (zdroj: M-3/AK2)
// Rezervace u klienta doma zabírá i pauzu na přesun kolem sebe; zrušení vrátí celý blok.
test(
  'cancelling a confirmed booking at the client home frees its time and the travel pause around it, for both places',
  { tag: ['@US-10', '@US-10/AK3', '@M-3/AK2', '@TC-10-06', '@core'] },
  async ({ page, browser, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData }) => {
    // Arrange: default rules (pause 30 minutes after a visit); a confirmed booking R at the client home, 10:00 to 11:00, is written below
    const { service, day } = await startUs10({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const clientContext = await newClientContext(browser, secondClientAddress());
    try {
      const client = new Us10ConfirmClientOffer(await clientContext.newPage());

      // Step 1: the offers for both places before R is written ("základ")
      const baseStudio = await client.timesFor(OFFER_STUDIO, service.name, day);
      const baseHome = await client.timesFor(OFFER_HOME, service.name, day);
      // Steps 2 and 3: R is written, the offers "před"
      const booking = await confirmData.addBooking({ service, isoDay: day, from: '10:00', to: '11:00', status: 'confirmed', location: 'client_home', address: HOME_ADDRESS });
      const beforeStudio = await client.timesFor(OFFER_STUDIO, service.name, day);
      const beforeHome = await client.timesFor(OFFER_HOME, service.name, day);

      // Step 4: the owner cancels R with "Na přání klienta"
      const detail = new Us10ConfirmDetail(page);
      await detail.open(booking.id);
      const answer = await detail.cancel('client');
      expect(answer.status).toBe(200);
      expect(await answer.state()).toEqual({ status: 'saved' });
      await expect(detail.status).toHaveText(us10Texts.status.cancelled);

      // Step 5: the offers "po"
      const afterStudio = await client.timesFor(OFFER_STUDIO, service.name, day);
      const afterHome = await client.timesFor(OFFER_HOME, service.name, day);

      // Assert: R took five starts, 9:00 and 11:00 only because of the pause; both places lose them and both get them back
      const taken = ['09:00', '09:30', '10:00', '10:30', '11:00'];
      for (const base of [baseStudio, baseHome]) expect(base).toEqual(expect.arrayContaining(taken));
      expect(beforeStudio).toEqual(baseStudio.filter((time) => !taken.includes(time)));
      expect(beforeHome).toEqual(baseHome.filter((time) => !taken.includes(time)));
      expect(afterStudio).toEqual(baseStudio);
      expect(afterHome).toEqual(baseHome);
      expect(await confirmData.row(booking.id)).toMatchObject({ status: 'cancelled', cancelledBy: 'client' });
    } finally {
      await clientContext.close();
    }
  },
);
