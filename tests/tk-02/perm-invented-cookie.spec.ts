// TK-02 AK3: a cookie that was never stored (it looks like the real one) works like no login: every operation of the administration is refused and
// changes nothing, every page shows the login form without data.
// Test cases: docs/test-cases/TK-02-opravneni-spravy.md (TC-02-65). The 22 actions in all their phases are split into seven groups that each fit into one
// test (30 seconds); together the tests of TC-02-65 cover the whole matrix, then the ten pages, then the three forms of a broken cookie.
import { controlProblems, pageControlProblems, pageRefusalProblems, refusalProblems } from '../../support/tk02-perm-checks';
import { PermEnv } from '../../support/tk02-perm-env';
import { confirmFromDetail } from '../../support/tk02-perm-ops-bookings';
import { preparePageFacts } from '../../support/tk02-perm-pages';
import { brokenCookies, inventedCookie, runGroup } from '../../support/tk02-perm-suites';
import { expect, test } from '../../support/tk02-perm-fixtures';

// TC-02-65
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o potvrzení z přehledu a z detailu, zrušení a úpravě rezervace.
test(
  'with an invented cookie confirming from the overview and the detail, cancelling and editing a booking is refused and changes nothing',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-65'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const run = await runGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'bookings', async () => [inventedCookie()]);
    expect(run.refused).toEqual([]);
    expect(run.sessionsAfter, 'a refusal makes and changes no session').toEqual(run.sessionsBefore);
    expect(run.control).toEqual([]);
  },
);

// TC-02-65
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o smazání rezervace v obou krocích a o přiřazení klienta.
test(
  'with an invented cookie deleting a booking in both steps and assigning a client is refused and changes nothing',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-65'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const run = await runGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'removals', async () => [inventedCookie()]);
    expect(run.refused).toEqual([]);
    expect(run.sessionsAfter, 'a refusal makes and changes no session').toEqual(run.sessionsBefore);
    expect(run.control).toEqual([]);
  },
);

// TC-02-65
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o hromadném zrušení a smazání rezervací dnů v obou krocích.
test(
  'with an invented cookie cancelling and deleting the bookings of days in both steps is refused and changes nothing',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-65'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const run = await runGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'days', async () => [inventedCookie()]);
    expect(run.refused).toEqual([]);
    expect(run.sessionsAfter, 'a refusal makes and changes no session').toEqual(run.sessionsBefore);
    expect(run.control).toEqual([]);
  },
);

// TC-02-65
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o blokacích hodin a celých dnů.
test(
  'with an invented cookie adding and removing blocks of hours and of whole days is refused and changes nothing',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-65'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const run = await runGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'blocks', async () => [inventedCookie()]);
    expect(run.refused).toEqual([]);
    expect(run.sessionsAfter, 'a refusal makes and changes no session').toEqual(run.sessionsBefore);
    expect(run.control).toEqual([]);
  },
);

// TC-02-65
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o službách.
test(
  'with an invented cookie adding, editing, switching off and on and deleting a service is refused and changes nothing',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-65'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const run = await runGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'services', async () => [inventedCookie()]);
    expect(run.refused).toEqual([]);
    expect(run.sessionsAfter, 'a refusal makes and changes no session').toEqual(run.sessionsBefore);
    expect(run.control).toEqual([]);
  },
);

// TC-02-65
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o rozvrhu, pravidlech, kontaktu a ručním zápisu rezervace v obou krocích.
test(
  'with an invented cookie saving the schedule, the rules and the contact and writing a booking by hand is refused and changes nothing',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-65'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const run = await runGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'settings', async () => [inventedCookie()]);
    expect(run.refused).toEqual([]);
    expect(run.sessionsAfter, 'a refusal makes and changes no session').toEqual(run.sessionsBefore);
    expect(run.control).toEqual([]);
  },
);

// TC-02-65
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o kartotéce klientů.
test(
  'with an invented cookie changing a card, notes and deleting a client is refused and changes nothing',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-65'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const run = await runGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'clients', async () => [inventedCookie()]);
    expect(run.refused).toEqual([]);
    expect(run.sessionsAfter, 'a refusal makes and changes no session').toEqual(run.sessionsBefore);
    expect(run.control).toEqual([]);
  },
);

// TC-02-65
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o stránkách: všech deset, každá ve třech tvarech.
test(
  'with an invented cookie every page of the administration shows the login form and no data',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-65'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const env = await PermEnv.start({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 1);
    const facts = await preparePageFacts(env);
    expect(await pageRefusalProblems(env, facts.pages, facts.needles, inventedCookie())).toEqual([]);

    // Control: with a valid session every page shows its value
    await env.signIn();
    expect(await pageControlProblems(env, facts.pages)).toEqual([]);
  },
);

// TC-02-65
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o třech podobách cookie: platná hodnota s jedním změněným znakem, pod jiným názvem a prázdná; na výpis rezervací a potvrzení z detailu.
test(
  'a valid cookie with a changed character, under another name or empty works like no login for the overview and the confirmation',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-65', '@core'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const env = await PermEnv.start({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 2);
    await env.signIn();
    const confirmation = await confirmFromDetail(env);
    const facts = await preparePageFacts(env);
    const overview = facts.pages.filter((entry) => entry.name === 'overview');
    expect(overview).toHaveLength(1);

    for (const variant of brokenCookies(env.valid)) {
      expect(await refusalProblems(env, [confirmation], variant.header), variant.title).toEqual([]);
      expect(await pageRefusalProblems(env, overview, facts.needles, variant.header), variant.title).toEqual([]);
    }

    // Control: the valid cookie confirms the control booking
    expect(await controlProblems(env, [confirmation])).toEqual([]);
  },
);
