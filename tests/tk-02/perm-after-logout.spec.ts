// TK-02 AK3: the cookie the owner had before she logged out works on no operation of the administration afterwards.
// Test cases: docs/test-cases/TK-02-opravneni-spravy.md (TC-02-67). The owner has a session the test wrote; with her cookie every operation of the group first
// works on other records (the control branch), then she clicks "Odhlásit" in the browser and the same cookie is sent by hand to the original targets.
import { pageControlProblems, pageRefusalProblems, refusalProblems, controlProblems } from '../../support/tk02-perm-checks';
import { PermEnv } from '../../support/tk02-perm-env';
import { preparePageFacts } from '../../support/tk02-perm-pages';
import { startGroup } from '../../support/tk02-perm-suites';
import { expect, test } from '../../support/tk02-perm-fixtures';

// TC-02-67
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o potvrzení z přehledu a z detailu, zrušení a úpravě rezervace.
test(
  'after logging out confirming from the overview and the detail, cancelling and editing a booking with the old cookie is refused and changes nothing',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-67'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const { env, ops } = await startGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'bookings');
    expect(await controlProblems(env, ops), 'before the logout every operation works with this cookie').toEqual([]);
    await env.owner.signOut();
    expect(await records.sessionExists(env.sessionHash), 'the row of the session is gone').toBe(false);
    expect(await refusalProblems(env, ops, env.valid)).toEqual([]);
  },
);

// TC-02-67
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o smazání rezervace v obou krocích a o přiřazení klienta.
test(
  'after logging out deleting a booking in both steps and assigning a client with the old cookie is refused and changes nothing',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-67'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const { env, ops } = await startGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'removals');
    expect(await controlProblems(env, ops), 'before the logout every operation works with this cookie').toEqual([]);
    await env.owner.signOut();
    expect(await records.sessionExists(env.sessionHash), 'the row of the session is gone').toBe(false);
    expect(await refusalProblems(env, ops, env.valid)).toEqual([]);
  },
);

// TC-02-67
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o hromadném zrušení a smazání rezervací dnů v obou krocích.
test(
  'after logging out cancelling and deleting the bookings of days in both steps with the old cookie is refused and changes nothing',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-67'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const { env, ops } = await startGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'days');
    expect(await controlProblems(env, ops), 'before the logout every operation works with this cookie').toEqual([]);
    await env.owner.signOut();
    expect(await records.sessionExists(env.sessionHash), 'the row of the session is gone').toBe(false);
    expect(await refusalProblems(env, ops, env.valid)).toEqual([]);
  },
);

// TC-02-67
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o blokacích hodin a celých dnů.
test(
  'after logging out adding and removing blocks of hours and of whole days with the old cookie is refused and changes nothing',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-67'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const { env, ops } = await startGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'blocks');
    expect(await controlProblems(env, ops), 'before the logout every operation works with this cookie').toEqual([]);
    await env.owner.signOut();
    expect(await records.sessionExists(env.sessionHash), 'the row of the session is gone').toBe(false);
    expect(await refusalProblems(env, ops, env.valid)).toEqual([]);
  },
);

// TC-02-67
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o službách.
test(
  'after logging out adding, editing, switching off and on and deleting a service with the old cookie is refused and changes nothing',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-67'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const { env, ops } = await startGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'services');
    expect(await controlProblems(env, ops), 'before the logout every operation works with this cookie').toEqual([]);
    await env.owner.signOut();
    expect(await records.sessionExists(env.sessionHash), 'the row of the session is gone').toBe(false);
    expect(await refusalProblems(env, ops, env.valid)).toEqual([]);
  },
);

// TC-02-67
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o rozvrhu, pravidlech, kontaktu a ručním zápisu rezervace v obou krocích.
test(
  'after logging out saving the schedule, the rules and the contact and writing a booking by hand with the old cookie is refused and changes nothing',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-67'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const { env, ops } = await startGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'settings');
    expect(await controlProblems(env, ops), 'before the logout every operation works with this cookie').toEqual([]);
    await env.owner.signOut();
    expect(await records.sessionExists(env.sessionHash), 'the row of the session is gone').toBe(false);
    expect(await refusalProblems(env, ops, env.valid)).toEqual([]);
  },
);

// TC-02-67
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o kartotéce klientů.
test(
  'after logging out changing a card, notes and deleting a client with the old cookie is refused and changes nothing',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-67'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const { env, ops } = await startGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'clients');
    expect(await controlProblems(env, ops), 'before the logout every operation works with this cookie').toEqual([]);
    await env.owner.signOut();
    expect(await records.sessionExists(env.sessionHash), 'the row of the session is gone').toBe(false);
    expect(await refusalProblems(env, ops, env.valid)).toEqual([]);
  },
);

// TC-02-67
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o stránkách: všech deset, každá ve třech tvarech.
test(
  'after logging out every page of the administration shows the login form and no data for the old cookie',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-67'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const env = await PermEnv.start({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 1);
    const facts = await preparePageFacts(env);
    await env.signIn();
    expect(await pageControlProblems(env, facts.pages), 'before the logout every page shows its value').toEqual([]);
    await env.owner.signOut();
    expect(await records.sessionExists(env.sessionHash), 'the row of the session is gone').toBe(false);
    expect(await pageRefusalProblems(env, facts.pages, facts.needles, env.valid)).toEqual([]);
  },
);
