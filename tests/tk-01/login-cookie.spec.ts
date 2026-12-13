// TK-01 AK13 and AK14: the cookie of the login has the safe flags, and the database keeps only its hash, never its value.
// Test cases: docs/test-cases/TK-01-ochrana-prihlaseni.md (TC-01-69 to TC-01-72).
// The login is sent from outside the browser as a copy of one login the browser made with a wrong password (pages/tk01-login-page.ts,
// support/tk01-login.ts); the answer is read from its raw headers. The address of the copies is found free in login_attempts, the
// rows of the address and the sessions the test made are removed afterwards, also when the test fails (support/tk01-attempts.ts).
import { SESSION_COOKIE_LIFETIME_SECONDS, SESSION_COOKIE_TOLERANCE_SECONDS } from '../../data/tk01';
import { captureLoginCopies } from '../../pages/tk01-login-page';
import { clientAddressOf } from '../../support/audit';
import { randomPassword, tokenHashOf } from '../../support/owner';
import { expect, test } from '../../support/tk01-fixtures';
import { findInDatabase, type Needle } from '../../support/tk01-search';
import { formsOf } from '../../support/tk01-scrypt';

// The value of the cookie, as the text, the hex and the base64 of it and its decoded bytes: the shapes it could be hidden in.
function needlesOf(label: string, cookieValue: string): Needle[] {
  const decoded = { label: 'decoded', value: Buffer.from(cookieValue, 'base64url').toString('hex') };
  return [...formsOf(cookieValue), decoded].map((form) => ({ label: `${label} ${form.label}`, value: form.value }));
}

// TC-01-69
// TK-01/AK13: Když se majitelka úspěšně přihlásí, pak odpověď nastaví cookie __Host-session s příznaky HttpOnly, Secure a SameSite=Lax (a bez atributu Domain, s Path=/). (zdroj: Z-1/AK4)
test('the cookie of the login has the safe flags', { tag: ['@TK-01', '@TK-01/AK13', '@Z-1/AK4', '@TC-01-69'] }, async ({ page, request, attempts, extraHTTPHeaders, ownerPassword }) => {
  // Arrange: a copy of a login request, an address of the test that nobody used
  const copies = await captureLoginCopies({ page, request, attempts }, clientAddressOf(extraHTTPHeaders));
  const address = await attempts.freshAddress();

  // Act: the right password from the own address; the cookie is registered for the cleanup at once
  const reply = await copies.send({ address, password: ownerPassword });
  const value = reply.cookieValue ?? '';
  const hash = attempts.track(value);

  // Assert: the login succeeded (the cookie and the redirect to the administration), one cookie __Host-session with a value
  expect(reply.kind).toBe('signedIn');
  expect(reply.sessionCookieLines, 'exactly one Set-Cookie of __Host-session in the answer').toHaveLength(1);
  const cookie = reply.sessionCookies[0];
  expect(cookie.value).not.toBe('');

  // Assert: the flags in the answer itself, each as a flag of its own (not as a part of another text)
  expect(cookie.attributes.httponly, 'HttpOnly').toBe('');
  expect(cookie.attributes.secure, 'Secure').toBe('');
  expect(cookie.attributes.samesite?.toLowerCase(), 'SameSite=Lax').toBe('lax');
  expect(cookie.attributes.path, 'Path=/').toBe('/');
  expect(Object.keys(cookie.attributes), 'no Domain').not.toContain('domain');

  // Assert: the database has the new session by the hash of the cookie and one successful attempt of the address
  const row = await attempts.session(hash);
  expect(row, 'the session row of the cookie').toBeDefined();
  expect(await attempts.counts([address])).toEqual({ [address]: { failed: 0, succeeded: 1 } });

  // Assert (from the code, the criterion does not demand it): the cookie ends 12 hours after the login, plus or minus a minute
  const expires = Date.parse(cookie.attributes.expires ?? '') / 1000;
  expect(Number.isNaN(expires), 'the cookie has Expires').toBe(false);
  expect(Math.abs(expires - ((row?.createdEpoch ?? 0) + SESSION_COOKIE_LIFETIME_SECONDS))).toBeLessThanOrEqual(SESSION_COOKIE_TOLERANCE_SECONDS);
});

// TC-01-70
// TK-01/AK13: Když se majitelka úspěšně přihlásí, pak odpověď nastaví cookie __Host-session s příznaky HttpOnly, Secure a SameSite=Lax (a bez atributu Domain, s Path=/). (zdroj: Z-1/AK4)
// Negativní případ: špatné heslo cookie nenastaví a žádné přihlášení nevznikne.
test('a wrong password sets no cookie and creates no login', { tag: ['@TK-01', '@TK-01/AK13', '@Z-1/AK4', '@TC-01-70'] }, async ({ page, request, attempts, extraHTTPHeaders }) => {
  // Arrange: a copy of a login request, an address of the test; the sessions that exist are remembered inside captureLoginCopies
  const copies = await captureLoginCopies({ page, request, attempts }, clientAddressOf(extraHTTPHeaders));
  const address = await attempts.freshAddress();

  // Act: a wrong password of 20 random characters
  const reply = await copies.send({ address, password: randomPassword(20) });

  // Assert: the answer is "wrong password" and carries no cookie __Host-session
  expect(reply.kind).toBe('failed');
  expect(reply.sessionCookieLines).toEqual([]);

  // Assert: no session hash is new, and the attempt is recorded as a failed one
  expect(await attempts.newSessionHashes()).toEqual([]);
  expect(await attempts.counts([address])).toEqual({ [address]: { failed: 1, succeeded: 0 } });
});

// TC-01-71
// TK-01/AK14: Když se majitelka úspěšně přihlásí, pak tabulka session obsahuje jen otisk obsahu cookie a samotná hodnota cookie se v databázi nenajde. (zdroj: Z-1/AK4)
test('the database holds only the hash of the cookie', { tag: ['@TK-01', '@TK-01/AK14', '@Z-1/AK4', '@TC-01-71'] }, async ({ db, page, request, attempts, extraHTTPHeaders, ownerPassword }) => {
  // Arrange
  const copies = await captureLoginCopies({ page, request, attempts }, clientAddressOf(extraHTTPHeaders));
  const address = await attempts.freshAddress();

  // Act: the right password; the hash of the cookie (SHA-256, hex; a label of the code, the criterion says only "hash")
  const reply = await copies.send({ address, password: ownerPassword });
  const value = reply.cookieValue ?? '';
  const hash = attempts.track(value);
  expect(reply.kind).toBe('signedIn');
  expect(hash).not.toBe(value);

  // Assert: the value of the cookie is in no table (as text, hex and base64), also not in the column with the hash
  expect(await findInDatabase(db, needlesOf('cookie', value))).toEqual([]);

  // Assert: the session row with the hash of the cookie exists
  expect(await attempts.session(hash), 'the session row of the hash').toBeDefined();
  expect(hash).toBe(tokenHashOf(value));
});

// TC-01-72
// TK-01/AK14: Když se majitelka úspěšně přihlásí, pak tabulka session obsahuje jen otisk obsahu cookie a samotná hodnota cookie se v databázi nenajde. (zdroj: Z-1/AK4)
// Hraniční případ: dvě přihlášení dají dvě různé hodnoty cookie, dva různé otisky a žádná hodnota v databázi.
test('two logins give two hashes and no cookie value', { tag: ['@TK-01', '@TK-01/AK14', '@Z-1/AK4', '@TC-01-72'] }, async ({ db, page, request, attempts, extraHTTPHeaders, ownerPassword }) => {
  // Arrange: one copy of the request, each login is its own request
  const copies = await captureLoginCopies({ page, request, attempts }, clientAddressOf(extraHTTPHeaders));
  const address = await attempts.freshAddress();

  // Act: two logins one after another from the same address
  const first = await copies.send({ address, password: ownerPassword });
  const firstValue = first.cookieValue ?? '';
  const firstHash = attempts.track(firstValue);
  const second = await copies.send({ address, password: ownerPassword });
  const secondValue = second.cookieValue ?? '';
  const secondHash = attempts.track(secondValue);
  expect([first.kind, second.kind]).toEqual(['signedIn', 'signedIn']);

  // Assert: two different values and two different hashes, both rows in the database
  expect(firstValue).not.toBe('');
  expect(secondValue).not.toBe(firstValue);
  expect(secondHash).not.toBe(firstHash);
  expect(await attempts.session(firstHash), 'the session row of the first login').toBeDefined();
  expect(await attempts.session(secondHash), 'the session row of the second login').toBeDefined();

  // Assert: neither value is in any table
  expect(await findInDatabase(db, [...needlesOf('first cookie', firstValue), ...needlesOf('second cookie', secondValue)])).toEqual([]);
});
