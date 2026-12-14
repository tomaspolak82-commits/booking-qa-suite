// US-08 AK1 and AK2: the right password signs the owner in, a wrong or an empty one does not.
// Test cases: docs/test-cases/US-08-prihlaseni-majitelky.md (TC-08-01 to TC-08-05).
import { hostPrefixProblems, SESSION_COOKIE_NAME } from '../../pages/action-answer';
import { OwnerAdminPage } from '../../pages/owner-admin-page';
import { OwnerLoginPage, storedSessionCookie } from '../../pages/owner-login-page';
import { expect, test } from '../../support/fixtures';
import { getAdministrationPage } from '../../support/owner-browsers';
import { randomPassword } from '../../support/owner';

// TC-08-01
// US-08/AK1: Když majitelka zadá na přihlašovací stránce správné heslo, pak je přihlášená a vidí správu rezervací. (zdroj: Z-1)
test('the right password signs the owner in and shows the administration', { tag: ['@US-08', '@US-08/AK1', '@Z-1', '@TC-08-01'] }, async ({ page, context, request, ownerPassword, testOwner }) => {
  // Arrange: a new browser without cookies; remember the sessions that exist (their number is not compared, a login deletes expired ones)
  const login = new OwnerLoginPage(page);
  const admin = new OwnerAdminPage(page);
  const hashesBefore = await testOwner.sessionHashes();

  // Act and assert: without a login the form is shown and nothing of the administration
  await login.open();
  await login.expectFormShown();
  await admin.expectAbsentInDocument();
  // The same from the HTML the server sends, without the browser: the form, no navigation, no button
  const withoutLogin = await getAdministrationPage(request, '/sprava', testOwner.address, undefined);
  expect(withoutLogin).toEqual({ status: 200, showsNavigation: false, showsLogoutButton: false, showsLoginForm: true });

  // Act: the right password; the answer of this submission comes first
  const answer = await login.submitPassword(ownerPassword);
  const set = answer.requireSessionCookie();
  const tokenHash = testOwner.track(set.value);

  // Assert: the answer of the action (cookie with the prefix __Host- the browser may keep, redirect to /sprava)
  expect(answer.status).toBe(200);
  expect(answer.redirectTarget()).toBe('/sprava');
  expect(hostPrefixProblems(set)).toEqual([]);

  // Assert: the browser kept the cookie and sends it back (BLOKOVÁNO when the environment does not allow it, before waiting for the page)
  const stored = await storedSessionCookie(context);
  expect(stored.value).toBe(set.value);
  const sentWithReload = await admin.reloadReadingCookieHeader();
  if (!sentWithReload.includes(`${SESSION_COOKIE_NAME}=${stored.value}`)) {
    throw new Error('BLOKOVÁNO: prohlížeč neukládá nebo neposílá Secure cookie z http://127.0.0.1');
  }

  // Assert: the owner sees the administration and neither the form nor an error
  await admin.expectOverviewShown();
  await login.expectFormAbsentInDocument();
  await expect(login.wrongPasswordAlert).toHaveCount(0);
  expect(new URL(page.url()).pathname).toBe('/sprava');

  // Assert: the database (the AK says only "logged in"; the 12 hours are the AK of the lifetime, the cookie must not end earlier)
  expect(hashesBefore).not.toContain(tokenHash);
  const row = await testOwner.requireSession(tokenHash);
  expect(row.lifetimeIsTwelveHours).toBe(true);
  expect(row.expiresInFuture).toBe(true);
  expect(Math.abs(stored.expires - row.expiresAtEpochSeconds)).toBeLessThanOrEqual(1);
  expect(await testOwner.attempts()).toEqual([true]);
});

// TC-08-02
// US-08/AK1: Když majitelka zadá na přihlašovací stránce správné heslo, pak je přihlášená a vidí správu rezervací. (zdroj: Z-1)
// Hraniční případ: přihlášení z podstránky správy skončí na přehledu na /sprava.
test('signing in on a subpage of the administration ends on the overview', { tag: ['@US-08', '@US-08/AK1', '@Z-1', '@TC-08-02'] }, async ({ page, ownerPassword, testOwner }) => {
  // Arrange
  const login = new OwnerLoginPage(page);
  const admin = new OwnerAdminPage(page);

  // Act: without a login the subpage shows the form
  await login.open('/sprava/klienti');
  await login.expectFormShown();
  await admin.expectAbsentInDocument();

  // Act: the right password (signIn checks the answer of the action and waits for the overview)
  const signedIn = await login.signIn(ownerPassword, testOwner);

  // Assert: the overview of /sprava, not the subpage
  await admin.expectOverviewShown();
  await login.expectFormAbsent();
  expect(new URL(page.url()).pathname).toBe('/sprava');
  expect((await testOwner.requireSession(signedIn.tokenHash)).expiresInFuture).toBe(true);
});

// TC-08-03
// US-08/AK2: Když majitelka zadá špatné heslo, pak se nepřihlásí. (zdroj: Z-1/AK2)
test('a wrong password does not sign the owner in', { tag: ['@US-08', '@US-08/AK2', '@Z-1/AK2', '@TC-08-03'] }, async ({ page, context, testOwner }) => {
  // Arrange: a password nobody ever set; the sessions that exist must stay the same
  const login = new OwnerLoginPage(page);
  const admin = new OwnerAdminPage(page);
  const hashesBefore = await testOwner.sessionHashes();
  await login.open();
  await login.expectFormShown();

  // Act
  const answer = await login.submitPassword(randomPassword(20));

  // Assert: the answer of the action itself (no cookie, state error with LOGIN_FAILED)
  expect(answer.status).toBe(200);
  expect(answer.sessionCookie()).toBeUndefined();
  expect(await answer.state()).toEqual({ status: 'error', code: 'LOGIN_FAILED' });

  // Assert: the page
  await expect(login.wrongPasswordAlert).toHaveText('Nesprávné heslo.');
  await login.expectFormShown();
  await admin.expectAbsentInDocument();
  expect((await context.cookies()).filter((cookie) => cookie.name === SESSION_COOKIE_NAME)).toEqual([]);

  // Assert: the database (nothing was created or removed, one failed attempt of this address)
  expect(await testOwner.sessionHashes()).toEqual(hashesBefore);
  expect(await testOwner.attempts()).toEqual([false]);
});

// TC-08-04
// US-08/AK1 a AK2: Když majitelka zadá špatné heslo, pak se nepřihlásí; když zadá správné, je přihlášená a vidí správu. (zdroj: Z-1, Z-1/AK2)
// Hraniční případ: hesla, která se správnému jen podobají, neprojdou; správné heslo po čtyřech neúspěších ano.
test(
  'passwords that only resemble the right one do not sign in, the right one does afterwards',
  { tag: ['@US-08', '@US-08/AK1', '@US-08/AK2', '@Z-1', '@Z-1/AK2', '@TC-08-04', '@core'] },
  async ({ page, ownerPassword, testOwner }) => {
  // Arrange: the failed attempts of other addresses count in the limit of 20 per account; the four of this test must fit in
  if ((await testOwner.foreignRecentFailures()) > 15) {
    throw new Error('BLOKOVÁNO: cizí neúspěšné pokusy by s pěti pokusy testu překročily limit účtu 20');
  }
  // Arrange: the variants are made from the real password of this run (letters, at most 255 characters)
  const characters = [...ownerPassword];
  const firstLetter = characters.findIndex((character) => /\p{L}/u.test(character));
  if (firstLetter < 0 || characters.length > 255) {
    throw new Error(
      'BLOKOVÁNO: heslo majitelky z fixtury nemá písmeno nebo má víc než 255 znaků, ' +
        'varianty by nedokazovaly přesné porovnání (chyba přípravy dat sady)',
    );
  }
  const letter = characters[firstLetter];
  const otherCase = letter === letter.toUpperCase() ? letter.toLowerCase() : letter.toUpperCase();
  if (otherCase === letter) {
    throw new Error('BLOKOVÁNO: první písmeno hesla majitelky nemá druhou velikost, varianta (c) by se nelišila (chyba přípravy dat sady)');
  }
  const changedCase = [...characters.slice(0, firstLetter), otherCase, ...characters.slice(firstLetter + 1)].join('');
  const variants = [
    { name: 'with a space at the end', password: `${ownerPassword} ` },
    { name: 'without the last character', password: characters.slice(0, -1).join('') },
    { name: 'with the case of the first letter changed', password: changedCase },
    { name: 'with one more character at the end', password: `${ownerPassword}x` },
  ];
  for (const variant of variants) expect(variant.password, variant.name).not.toBe(ownerPassword);

  const login = new OwnerLoginPage(page);
  const admin = new OwnerAdminPage(page);
  const hashesBefore = await testOwner.sessionHashes();
  await login.open();
  await login.expectFormShown();

  // Act and assert: each variant is refused by its own answer (an old alert stays on the page, so only the answer proves the attempt)
  for (const variant of variants) {
    const answer = await login.submitPassword(variant.password);
    expect(answer.status, variant.name).toBe(200);
    expect(answer.sessionCookie(), variant.name).toBeUndefined();
    expect(await answer.state(), variant.name).toEqual({ status: 'error', code: 'LOGIN_FAILED' });
    await expect(login.wrongPasswordAlert).toHaveText('Nesprávné heslo.');
    await login.expectFormShown();
    await admin.expectAbsentInDocument();
  }

  // Assert: after four attempts no session was created or removed and four failed attempts are recorded
  expect(await testOwner.sessionHashes()).toEqual(hashesBefore);
  expect(await testOwner.attempts()).toEqual([false, false, false, false]);

  // Act: the right password (signIn checks the answer of the action and the page)
  const signedIn = await login.signIn(ownerPassword, testOwner);

  // Assert: a new session, the fifth attempt succeeded
  expect(hashesBefore).not.toContain(signedIn.tokenHash);
  expect((await testOwner.requireSession(signedIn.tokenHash)).expiresInFuture).toBe(true);
  expect(await testOwner.attempts()).toEqual([false, false, false, false, true]);
  },
);

// TC-08-05
// US-08/AK2: Když majitelka zadá špatné heslo, pak se nepřihlásí. (zdroj: Z-1/AK2)
// Negativní případ: prázdné heslo se vůbec neodešle.
test('an empty password is not sent and does not sign in', { tag: ['@US-08', '@US-08/AK2', '@Z-1/AK2', '@TC-08-05'] }, async ({ page, testOwner }) => {
  // Arrange
  const login = new OwnerLoginPage(page);
  const admin = new OwnerAdminPage(page);
  const hashesBefore = await testOwner.sessionHashes();
  await login.open();
  await login.expectFormShown();
  const postRequests = login.watchPostRequests();

  // Act: the field stays empty
  await login.loginButton.click();

  // Assert: the browser stops the form, the field is invalid, nothing was sent
  await expect.poll(() => login.passwordIsInvalid()).toBe(true);
  expect(postRequests()).toBe(0);
  await login.expectFormShown();
  await admin.expectAbsentInDocument();

  // Assert: the database (no attempt of this address, the sessions are the same)
  expect(await testOwner.attempts()).toEqual([]);
  expect(await testOwner.sessionHashes()).toEqual(hashesBefore);
});
