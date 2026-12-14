// TK-02 AK1: the pages of the administration without a login give no data and do not tell what exists.
// Test cases: docs/test-cases/TK-02-opravneni-spravy.md (TC-02-61, TC-02-62). The pages are read by requests outside the browser, without a cookie,
// in three shapes (the HTML, the data for React inside it, the data of components with the header RSC: 1); the control branch reads them with a valid session.
import { randomUUID } from 'node:crypto';
import { fetchPage } from '../../support/tk02-http';
import { PermEnv } from '../../support/tk02-perm-env';
import { pageControlProblems, pageRefusalProblems } from '../../support/tk02-perm-checks';
import { preparePageFacts } from '../../support/tk02-perm-pages';
import { textNeedle } from '../../support/exposure';
import { expect, test } from '../../support/tk02-perm-fixtures';

// TC-02-61
// TK-02/AK1: Když se bez platného přihlášení (bez cookie) zavolá operace správy pro výpis rezervací, pak server vrátí chybu nebo přihlašovací formulář a žádná data rezervací nevydá, i když se požadavek pošle přímo bez otevření stránky se skrytým tlačítkem. (zdroj: Z-2, Z-2/AK1)
test(
  'the overview of a day without a login shows the login form and none of the bookings, as a page or as data of components',
  { tag: ['@TK-02', '@TK-02/AK1', '@Z-2', '@Z-2/AK1', '@TC-02-61', '@core'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    // Arrange: a pending, a confirmed and a cancelled booking of an own day, invented values
    const env = await PermEnv.start({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 1);
    const facts = await preparePageFacts(env);
    const overview = [{ name: 'overview of the day', path: `/sprava?pohled=den&den=${facts.day}` }];

    // Act and assert: nobody is logged in, the request is made directly
    expect(await pageRefusalProblems(env, overview, facts.needles, null)).toEqual([]);

    // Control: with a valid session the same request shows the bar with the pending booking and the day with the other two
    await env.signIn();
    const markers = [facts.pending, facts.confirmed, facts.cancelled].map((booking) => textNeedle(`name of the ${booking.name}`, booking.name));
    expect(await pageControlProblems(env, [{ ...overview[0], markers }])).toEqual([]);

    // The three bookings exist
    for (const booking of [facts.pending, facts.confirmed, facts.cancelled]) expect(await tk02.booking(booking.id)).not.toBe('none');
  },
);

// TC-02-62
// TK-02/AK1: Když se bez platného přihlášení (bez cookie) zavolá operace správy pro výpis rezervací, pak server vrátí chybu nebo přihlašovací formulář a žádná data rezervací nevydá, i když se požadavek pošle přímo bez otevření stránky se skrytým tlačítkem. (zdroj: Z-2, Z-2/AK1)
test(
  'the other pages of the administration without a login show the login form, no data and do not tell which booking exists',
  { tag: ['@TK-02', '@TK-02/AK1', '@Z-2', '@Z-2/AK1', '@TC-02-62'] },
  async ({ page, playwright, baseURL, extraHTTPHeaders, records, tk02, testSettings, testContact }) => {
    // Arrange: a booking with a note, an own service, an invented contact phone and a block of a day
    const env = await PermEnv.start({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 1);
    const facts = await preparePageFacts(env);
    const six = ['booking detail', 'services', 'settings', 'blocks', 'new booking', 'cancel days'];
    const pages = facts.pages.filter((entry) => six.includes(entry.name));
    expect(pages, 'BLOKOVÁNO: a page of the list is not in the matrix of the pages').toHaveLength(six.length);

    // Act and assert: six pages in three shapes each, none holds a value of the test
    expect(await pageRefusalProblems(env, pages, facts.needles, null)).toEqual([]);

    // A booking that does not exist looks like the one that exists (the same status, the same data of components apart from the ID)
    const existing = await fetchPage(playwright, new URL(`/sprava/rezervace/${facts.pending.id}`, env.appUrl).toString(), { address: env.address, rsc: true });
    const unknownId = randomUUID();
    const unknown = await fetchPage(playwright, new URL(`/sprava/rezervace/${unknownId}`, env.appUrl).toString(), { address: env.address, rsc: true });
    expect(unknown.status).toBe(existing.status);
    // Next.js generates a fresh random 21-char boundary key per request for Metadata/Viewport boundaries.
    const normalizeRsc = (text: string, id: string): string =>
      text.split(id).join('ID').replace(/(\["\$","\$L\d+",")[0-9A-Za-z_-]{21}[vm]"/g, '$1BOUNDARY"');
    expect(normalizeRsc(unknown.text, unknownId)).toBe(normalizeRsc(existing.text, facts.pending.id));
    expect(await pageRefusalProblems(env, [{ name: 'detail of an unknown booking', path: `/sprava/rezervace/${unknownId}` }], facts.needles, null)).toEqual([]);

    // Control: with a valid session every page shows its value, and the unknown booking is a 404
    await env.signIn();
    expect(await pageControlProblems(env, pages)).toEqual([]);
    const unknownOwned = await fetchPage(playwright, new URL(`/sprava/rezervace/${unknownId}`, env.appUrl).toString(), { address: env.address, cookie: env.valid });
    expect(unknownOwned.status).toBe(404);
  },
);
