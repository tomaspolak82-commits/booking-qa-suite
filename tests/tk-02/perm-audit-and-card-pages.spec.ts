// TK-02 AK9 and AK11: the audit log, the list of clients and the card of a client without a login give no data and do not tell what exists.
// Test cases: docs/test-cases/TK-02-opravneni-spravy.md (TC-02-76, TC-02-77). The pages are read by requests outside the browser, without a cookie, in three
// shapes (the HTML, the data for React inside it, the data of components with the header RSC: 1); the control branch reads them with a valid session.
import { randomUUID } from 'node:crypto';
import { pageControlProblems, pageRefusalProblems } from '../../support/tk02-perm-checks';
import { PermEnv } from '../../support/tk02-perm-env';
import { phoneNeedles } from '../../support/tk02-perm-pages';
import { requireSearchableTexts, textNeedle } from '../../support/exposure';
import { fetchPage } from '../../support/tk02-http';
import { uniqueName } from '../../support/services';
import { newEntityId } from '../../support/tk02-audit';
import { expect, test } from '../../support/tk02-perm-fixtures';

// The text of the error of a filter (texts.audit.invalidFilter): the page tells it only to the owner.
const INVALID_FILTER = 'Filtr obsahuje chybný údaj';

// TC-02-76
// TK-02/AK9: Když se bez přihlášení zavolá výpis auditního logu, pak server vrátí chybu nebo přihlašovací formulář a žádné auditní záznamy nevydá. (zdroj: Z-2)
test(
  'the audit log without a login, also with a filter, shows the login form and no entry, no table and no message about the filter',
  { tag: ['@TK-02', '@TK-02/AK9', '@Z-2', '@TC-02-76', '@core'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact, auditRows }) => {
    // Arrange: a row "service.created" with an invented name of a service, a card K1 and a row "client.updated" of it
    const env = await PermEnv.start({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 0);
    const entity = newEntityId();
    const serviceName = uniqueName('QA Audit nazev');
    const created = { name: serviceName, durationMinutes: '60', priceCzk: '700', active: 'true', description: '' };
    await auditRows.write({ action: 'service.created', actor: 'owner', entityId: entity, after: created, at: new Date() });
    const card = await records.card();
    await auditRows.write({ action: 'client.updated', actor: 'owner', entityId: card.id, after: { changed: 'name' } });
    requireSearchableTexts([serviceName, card.name]);
    const pages = [
      { name: 'audit filtered by the entry', path: `/sprava/audit?typ=service.created&rezervace=${entity}`, markers: [textNeedle('the name of the service', serviceName)] },
      { name: 'audit filtered by the client', path: `/sprava/audit?klient=${card.id}`, markers: [textNeedle('the name of the client', card.name)] },
      { name: 'audit with an invalid page', path: '/sprava/audit?strana=abc', markers: [textNeedle('the message about the filter', INVALID_FILTER)] },
      { name: 'audit of all dates', path: '/sprava/audit?od=2000-01-01&do=2100-01-01', markers: [textNeedle('the name of the service', serviceName)] },
    ];

    // Act and assert: nothing sent by the page without a login holds the name, the name of the client, a row of the table or the message about the filter
    const needles = [
      textNeedle('the name of the service', serviceName),
      textNeedle('the name of the client', card.name),
      textNeedle('a row of the audit', 'audit-row'),
      textNeedle('the message about the filter', INVALID_FILTER),
    ];
    expect(await pageRefusalProblems(env, pages, needles, null)).toEqual([]);

    // Control: with a valid session the filters show the entry, the entry of the client with the name and the message about the invalid filter
    await env.signIn();
    expect(await pageControlProblems(env, pages)).toEqual([]);
  },
);

// TC-02-77
// TK-02/AK11: Když se bez přihlášení zavolá výpis klientů, karta klienta, úprava karty, přidání, úprava nebo smazání poznámky nebo smazání klienta, pak server nevrátí žádná data a nic nezmění. (zdroj: M-6/AK7)
test(
  'the list of clients and the card of a client without a login show the login form and no data, also for a card that does not exist',
  { tag: ['@TK-02', '@TK-02/AK11', '@M-6/AK7', '@TC-02-77'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    // Arrange: a card with a name, a phone, an address and two notes, and a confirmed booking of it whose name and phone differ from the card
    const env = await PermEnv.start({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 1);
    const day = env.takeDay();
    const card = await records.card();
    const notes = [await records.note(card.id), await records.note(card.id)];
    const booking = await records.booking({ service: env.service, isoDay: day, from: '09:00', to: '10:00', status: 'confirmed', clientId: card.id });
    const texts = [card.name, card.address, booking.name, ...notes.map((note) => note.text)];
    requireSearchableTexts(texts);
    const needles = [
      ...texts.map((value) => textNeedle(`the text "${value}"`, value)),
      ...phoneNeedles('phone of the card', card.phone),
      ...phoneNeedles('phone of the booking', booking.phone),
    ];
    const unknown = randomUUID();
    const pages = [
      { name: 'list of clients', path: '/sprava/klienti' },
      { name: 'card of the client', path: `/sprava/klienti/${card.id}` },
      { name: 'card with an unknown ID', path: `/sprava/klienti/${unknown}` },
      { name: 'card with the ID abc', path: '/sprava/klienti/abc' },
    ];

    // Act and assert: the four pages in three shapes each hold none of the values and are answered like the card that exists
    expect(await pageRefusalProblems(env, pages, needles, null)).toEqual([]);

    // Control: with a valid session the list shows the card, the card shows its values, the notes and the history, an unknown ID is a 404
    await env.signIn();
    const cardMarkers = [
      textNeedle('the name of the card', card.name),
      textNeedle('the address of the card', card.address),
      ...notes.map((note) => textNeedle('a note', note.text)),
      textNeedle('the service of the booking in the history', env.service.name),
    ];
    const control = [
      { ...pages[0], markers: [textNeedle('the name of the card', card.name)] },
      { ...pages[1], markers: cardMarkers },
    ];
    expect(await pageControlProblems(env, control)).toEqual([]);
    for (const path of [pages[2].path, pages[3].path]) {
      const reply = await fetchPage(playwright, new URL(path, env.appUrl).toString(), { address: env.address, cookie: env.valid });
      expect(reply.status, `${path} with a login`).toBe(404);
    }
  },
);
