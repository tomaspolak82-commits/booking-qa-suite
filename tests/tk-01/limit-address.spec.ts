// TK-01 AK5 and AK6: five failed attempts in 15 minutes from one address lock that address (the sixth attempt with the right password is
// refused, no session is made); four failed attempts do not (the fifth with the right password succeeds). Test cases:
// docs/test-cases/TK-01-limit-pokusu.md (TC-01-81 to TC-01-85).
// Attempts are sent from outside the browser as copies of one login the browser made (pages/tk01-login-page.ts); TC-01-82 uses the browser
// itself. Every attempt comes from an address found free in login_attempts; its rows, and the sessions the test made, are removed
// afterwards, also when the test fails (support/tk01-attempts.ts). The application counts time by the clock of the database.
import { AGE_ABOUT_A_MINUTE } from '../../data/tk01';
import { SESSION_COOKIE_NAME } from '../../pages/action-answer';
import { captureLoginCopies, LoginLimitPage } from '../../pages/tk01-login-page';
import { clientAddressOf } from '../../support/audit';
import { randomPassword } from '../../support/owner';
import { expect, test } from '../../support/tk01-fixtures';
import { AttemptSender, kindsOf, wrongPasswords } from '../../support/tk01-sender';

// TC-01-81
// TK-01/AK5: Když z jedné IP adresy proběhne 5 neúspěšných pokusů o přihlášení během 15 minut a šestý pokus pošle správné heslo, pak se přihlášení odmítne a žádná session nevznikne. (zdroj: Z-1/AK3)
test('the sixth attempt with the right password is refused after five failed ones', { tag: ['@TK-01', '@TK-01/AK5', '@Z-1/AK3', '@TC-01-81', '@core'] }, async ({ page, request, attempts, extraHTTPHeaders, ownerPassword }) => {
  // Arrange: an address nobody used; the sessions that exist are remembered inside captureLoginCopies
  const copies = await captureLoginCopies({ page, request, attempts }, clientAddressOf(extraHTTPHeaders));
  const sender = new AttemptSender(copies, attempts);
  const address = await attempts.freshAddress();

  // Act: five wrong passwords one after another (each after the answer to the previous one), then the right one
  const failed = await sender.sendMany(address, wrongPasswords(5));
  const sixth = await sender.send(address, ownerPassword);

  // Assert: five times "wrong password", the sixth "locked" without a cookie
  expect(kindsOf(failed)).toEqual(['failed', 'failed', 'failed', 'failed', 'failed']);
  expect(sixth.kind).toBe('locked');
  expect(sixth.sessionCookieLines).toEqual([]);

  // Assert: the address has six failed attempts and no successful one, no new session exists
  expect(await attempts.counts([address])).toEqual({ [address]: { failed: 6, succeeded: 0 } });
  expect(await attempts.newSessionHashes()).toEqual([]);
});

// TC-01-82
// TK-01/AK5: Když z jedné IP adresy proběhne 5 neúspěšných pokusů o přihlášení během 15 minut a šestý pokus pošle správné heslo, pak se přihlášení odmítne a žádná session nevznikne. (zdroj: Z-1/AK3)
test('a locked address sees the message and is not let into the administration', { tag: ['@TK-01', '@TK-01/AK5', '@Z-1/AK3', '@TC-01-82'] }, async ({ page, context, attempts, extraHTTPHeaders, ownerPassword }) => {
  // Arrange: the browser of the owner sends from an address nobody used (fixture extraHTTPHeaders); the sessions that exist are remembered
  const address = clientAddressOf(extraHTTPHeaders);
  await attempts.begin();
  const limitPage = new LoginLimitPage(page);
  const login = limitPage.login;
  await login.open();
  await login.expectFormShown();

  // Act and assert: five times a wrong password; after the answer of each one the message "Nesprávné heslo." is shown
  for (const password of wrongPasswords(5)) {
    const answer = await login.submitPassword(password);
    expect(answer.status).toBe(200);
    expect(await answer.state()).toEqual({ status: 'error', code: 'LOGIN_FAILED' });
    await expect(login.wrongPasswordAlert).toBeVisible();
  }

  // Act: the right password; the answer of this submission comes first, the message is read after it
  const sixth = await login.submitPassword(ownerPassword);

  // Assert: the answer is "locked" without a cookie
  expect(sixth.status).toBe(200);
  expect(await sixth.state()).toEqual({ status: 'error', code: 'LOGIN_LOCKED' });
  expect(sixth.sessionCookie()).toBeUndefined();

  // Assert: the owner sees the message about too many attempts, the form, and nothing of the administration
  await expect(limitPage.lockedAlert).toBeVisible();
  await expect(login.wrongPasswordAlert).toHaveCount(0);
  await limitPage.expectFormWithoutAdministration();

  // Assert: the browser holds no cookie of the login
  expect((await context.cookies()).find((cookie) => cookie.name === SESSION_COOKIE_NAME)).toBeUndefined();

  // Assert: the address has six failed attempts and no successful one, no new session exists
  expect(await attempts.counts([address])).toEqual({ [address]: { failed: 6, succeeded: 0 } });
  expect(await attempts.newSessionHashes()).toEqual([]);
});

// TC-01-83
// TK-01/AK5: Když z jedné IP adresy proběhne 5 neúspěšných pokusů o přihlášení během 15 minut a šestý pokus pošle správné heslo, pak se přihlášení odmítne a žádná session nevznikne. (zdroj: Z-1/AK3)
// Hraniční případ: zámek platí jen pro adresu, která překročila limit.
test('the lock applies only to the address that went over the limit', { tag: ['@TK-01', '@TK-01/AK5', '@Z-1/AK3', '@TC-01-83'] }, async ({ page, request, attempts, extraHTTPHeaders, ownerPassword }) => {
  // Arrange: addresses A and B nobody used; five failed attempts of A written into the table, about a minute old
  const copies = await captureLoginCopies({ page, request, attempts }, clientAddressOf(extraHTTPHeaders));
  const sender = new AttemptSender(copies, attempts);
  const [addressA, addressB] = await attempts.freshAddresses(2);
  await attempts.seed(addressA, { failed: 5, age: AGE_ABOUT_A_MINUTE });
  expect(await attempts.counts([addressA, addressB]), 'the preparation of the attempts').toEqual({ [addressA]: { failed: 5, succeeded: 0 }, [addressB]: { failed: 0, succeeded: 0 } });

  // Act: the right password from A, then from B
  const fromA = await sender.send(addressA, ownerPassword);
  const fromB = await sender.send(addressB, ownerPassword);

  // Assert: A is locked without a cookie, B signs in (the limit of 5 counts for one address, the limit of the account is 20 and 6 are in the table)
  expect(fromA.kind).toBe('locked');
  expect(fromA.sessionCookieLines).toEqual([]);
  expect(fromB.kind).toBe('signedIn');
  const hashB = attempts.track(fromB.cookieValue ?? '');

  // Assert: A has six failed attempts, B one successful, and the session of B is in the database
  expect(await attempts.counts([addressA, addressB])).toEqual({ [addressA]: { failed: 6, succeeded: 0 }, [addressB]: { failed: 0, succeeded: 1 } });
  expect(await attempts.session(hashB), 'the session row of the login from B').toBeDefined();
});

// TC-01-84
// TK-01/AK6: Když z jedné IP adresy proběhnou 4 neúspěšné pokusy během 15 minut a pátý pošle správné heslo, pak se přihlášení povede. (zdroj: Z-1/AK3)
test('the fifth attempt with the right password succeeds after four failed ones', { tag: ['@TK-01', '@TK-01/AK6', '@Z-1/AK3', '@TC-01-84', '@core'] }, async ({ page, request, attempts, extraHTTPHeaders, ownerPassword }) => {
  // Arrange
  const copies = await captureLoginCopies({ page, request, attempts }, clientAddressOf(extraHTTPHeaders));
  const sender = new AttemptSender(copies, attempts);
  const address = await attempts.freshAddress();

  // Act: four wrong passwords one after another, then the right one
  const failed = await sender.sendMany(address, wrongPasswords(4));
  const fifth = await sender.send(address, ownerPassword);

  // Assert: four times "wrong password", the fifth is a login (cookie and redirect to the administration)
  expect(kindsOf(failed)).toEqual(['failed', 'failed', 'failed', 'failed']);
  expect(fifth.kind).toBe('signedIn');

  // Assert: four failed and one successful attempt, and the session of the cookie is in the database
  expect(await attempts.counts([address])).toEqual({ [address]: { failed: 4, succeeded: 1 } });
  expect(await attempts.session(attempts.track(fifth.cookieValue ?? '')), 'the session row of the cookie').toBeDefined();
});

// TC-01-85
// TK-01/AK5 a TK-01/AK6: viz test case. Z kódu (štítek kód): do limitu se počítají jen neúspěšné pokusy mladší než 15 minut, úspěšný pokus čítač nenuluje.
// Hraniční případ: úspěšné přihlášení předchozí neúspěchy nesmaže.
test('a successful login does not erase the failed attempts before it', { tag: ['@TK-01', '@TK-01/AK5', '@TK-01/AK6', '@Z-1/AK3', '@TC-01-85'] }, async ({ page, request, attempts, extraHTTPHeaders, ownerPassword }) => {
  // Arrange
  const copies = await captureLoginCopies({ page, request, attempts }, clientAddressOf(extraHTTPHeaders));
  const sender = new AttemptSender(copies, attempts);
  const address = await attempts.freshAddress();

  // Act: the eight attempts numbered 1 to 8, each after the answer to the previous one
  const replies = [];
  for (const password of [...wrongPasswords(4), ownerPassword, randomPassword(20), randomPassword(20), ownerPassword]) {
    replies.push(await sender.send(address, password));
    if (replies.length === 5) expect(replies[4].kind, 'attempt 5 signs in').toBe('signedIn');
  }

  // Assert: every answer on its own: 1 to 4 wrong password, 5 login, 6 wrong password (the fifth failure), 7 and 8 locked without a cookie
  const expected = ['failed', 'failed', 'failed', 'failed', 'signedIn', 'failed', 'locked', 'locked'];
  replies.forEach((reply, index) => expect(reply.kind, `attempt ${index + 1}`).toBe(expected[index]));
  expect(replies[6].sessionCookieLines).toEqual([]);
  expect(replies[7].sessionCookieLines).toEqual([]);

  // Assert: seven failed (4 + attempts 6, 7 and 8) and one successful attempt; the login of attempt 5 is the only new session
  expect(await attempts.counts([address])).toEqual({ [address]: { failed: 7, succeeded: 1 } });
  expect(await attempts.newSessionHashes()).toEqual([attempts.track(replies[4].cookieValue ?? '')]);
});
