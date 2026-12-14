// TK-02 AK3: an expired session does not work although its cookie is in the request: the operations of the administration are refused and change nothing,
// the pages show the login form. Test cases: docs/test-cases/TK-02-opravneni-spravy.md (TC-02-66).
// The sessions are written straight into the table: P ran out just now (made 12 hours ago), H ran out an hour ago. That a session really lasts 12 hours is
// measured by US-08/AK4; here only that an expired session opens nothing. The groups of operations are those of TC-02-65 (support/tk02-perm-groups.ts).
import { cookieHeaderOf } from '../../support/tk02-http';
import { pageControlProblems, pageRefusalProblems } from '../../support/tk02-perm-checks';
import { PermEnv } from '../../support/tk02-perm-env';
import { preparePageFacts } from '../../support/tk02-perm-pages';
import { runGroup } from '../../support/tk02-perm-suites';
import { expect, test } from '../../support/tk02-perm-fixtures';

// TC-02-66
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o potvrzení z přehledu a z detailu, zrušení a úpravě rezervace.
test(
  'with an expired session confirming from the overview and the detail, cancelling and editing a booking is refused and changes nothing',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-66'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const expired: string[] = [];
    const run = await runGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'bookings', async (env) => {
      const ran = [await env.records.expiredSession('P'), await env.records.expiredSession('H')];
      expired.push(...ran.map((session) => session.hash));
      return ran.map((session) => cookieHeaderOf(session.cookie));
    });
    expect(run.refused).toEqual([]);
    for (const hash of expired) {
      expect(await records.sessionExists(hash), 'the row of the expired session stays').toBe(true);
      expect(await records.sessionIsExpired(hash), 'and it is expired').toBe(true);
    }
    expect(run.control).toEqual([]);
  },
);

// TC-02-66
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o smazání rezervace v obou krocích a o přiřazení klienta.
test(
  'with an expired session deleting a booking in both steps and assigning a client is refused and changes nothing',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-66'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const expired: string[] = [];
    const run = await runGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'removals', async (env) => {
      const ran = [await env.records.expiredSession('P'), await env.records.expiredSession('H')];
      expired.push(...ran.map((session) => session.hash));
      return ran.map((session) => cookieHeaderOf(session.cookie));
    });
    expect(run.refused).toEqual([]);
    for (const hash of expired) expect(await records.sessionIsExpired(hash), 'the expired session stays expired').toBe(true);
    expect(run.control).toEqual([]);
  },
);

// TC-02-66
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o hromadném zrušení a smazání rezervací dnů v obou krocích.
test(
  'with an expired session cancelling and deleting the bookings of days in both steps is refused and changes nothing',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-66'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const expired: string[] = [];
    const run = await runGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'days', async (env) => {
      const ran = [await env.records.expiredSession('P'), await env.records.expiredSession('H')];
      expired.push(...ran.map((session) => session.hash));
      return ran.map((session) => cookieHeaderOf(session.cookie));
    });
    expect(run.refused).toEqual([]);
    for (const hash of expired) expect(await records.sessionIsExpired(hash), 'the expired session stays expired').toBe(true);
    expect(run.control).toEqual([]);
  },
);

// TC-02-66
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o blokacích hodin a celých dnů.
test(
  'with an expired session adding and removing blocks of hours and of whole days is refused and changes nothing',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-66'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const expired: string[] = [];
    const run = await runGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'blocks', async (env) => {
      const ran = [await env.records.expiredSession('P'), await env.records.expiredSession('H')];
      expired.push(...ran.map((session) => session.hash));
      return ran.map((session) => cookieHeaderOf(session.cookie));
    });
    expect(run.refused).toEqual([]);
    for (const hash of expired) expect(await records.sessionIsExpired(hash), 'the expired session stays expired').toBe(true);
    expect(run.control).toEqual([]);
  },
);

// TC-02-66
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o službách.
test(
  'with an expired session adding, editing, switching off and on and deleting a service is refused and changes nothing',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-66'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const expired: string[] = [];
    const run = await runGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'services', async (env) => {
      const ran = [await env.records.expiredSession('P'), await env.records.expiredSession('H')];
      expired.push(...ran.map((session) => session.hash));
      return ran.map((session) => cookieHeaderOf(session.cookie));
    });
    expect(run.refused).toEqual([]);
    for (const hash of expired) expect(await records.sessionIsExpired(hash), 'the expired session stays expired').toBe(true);
    expect(run.control).toEqual([]);
  },
);

// TC-02-66
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o rozvrhu, pravidlech, kontaktu a ručním zápisu rezervace v obou krocích.
test(
  'with an expired session saving the schedule, the rules and the contact and writing a booking by hand is refused and changes nothing',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-66'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const expired: string[] = [];
    const run = await runGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'settings', async (env) => {
      const ran = [await env.records.expiredSession('P'), await env.records.expiredSession('H')];
      expired.push(...ran.map((session) => session.hash));
      return ran.map((session) => cookieHeaderOf(session.cookie));
    });
    expect(run.refused).toEqual([]);
    for (const hash of expired) expect(await records.sessionIsExpired(hash), 'the expired session stays expired').toBe(true);
    expect(run.control).toEqual([]);
  },
);

// TC-02-66
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o kartotéce klientů.
test(
  'with an expired session changing a card, notes and deleting a client is refused and changes nothing',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-66'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const expired: string[] = [];
    const run = await runGroup({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 'clients', async (env) => {
      const ran = [await env.records.expiredSession('P'), await env.records.expiredSession('H')];
      expired.push(...ran.map((session) => session.hash));
      return ran.map((session) => cookieHeaderOf(session.cookie));
    });
    expect(run.refused).toEqual([]);
    for (const hash of expired) expect(await records.sessionIsExpired(hash), 'the expired session stays expired').toBe(true);
    expect(run.control).toEqual([]);
  },
);

// TC-02-66
// TK-02/AK3: Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. (zdroj: Z-2)
// Tady část o stránkách: všech deset, každá ve třech tvarech, s relací P i H.
test(
  'with an expired session every page of the administration shows the login form and no data',
  { tag: ['@TK-02', '@TK-02/AK3', '@Z-2', '@TC-02-66', '@core'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    const env = await PermEnv.start({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 1);
    const facts = await preparePageFacts(env);
    const sessionP = await records.expiredSession('P');
    const sessionH = await records.expiredSession('H');
    for (const session of [sessionP, sessionH]) {
      expect(await records.sessionIsExpired(session.hash), 'BLOKOVÁNO: the session of the test is not expired').toBe(true);
      expect(await pageRefusalProblems(env, facts.pages, facts.needles, cookieHeaderOf(session.cookie))).toEqual([]);
    }

    // Control: a valid session for an hour shows every page
    await env.signIn();
    expect(await pageControlProblems(env, facts.pages)).toEqual([]);
  },
);
