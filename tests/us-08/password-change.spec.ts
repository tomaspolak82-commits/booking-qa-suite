// US-08 AK6: when the administrator changes the owner's password, every login made before stops to be valid.
// The password is changed by the same function as the command on the server (support/owner.ts); the teardown of the fixture
// testOwner puts the original hash and updated_at back, also when the test fails.
// Test cases: docs/test-cases/US-08-prihlaseni-majitelky.md (TC-08-10, TC-08-11 and TC-08-12).
import { SESSION_COOKIE_NAME } from '../../pages/action-answer';
import { OwnerAdminPage } from '../../pages/owner-admin-page';
import { OwnerLoginPage } from '../../pages/owner-login-page';
import { expect, test } from '../../support/fixtures';
import { newOwnerContext } from '../../support/owner-browsers';
import { randomPassword } from '../../support/owner';

// TC-08-10
// US-08/AK6: Když správce změní majitelce heslo, pak přestanou platit všechna její dosavadní přihlášení (např. i ve druhém prohlížeči) a musí se přihlásit novým heslem. (zdroj: Z-1/AK6)
test(
  'changing the password ends all logins; the old password is refused and the new one signs in',
  { tag: ['@US-08', '@US-08/AK6', '@Z-1/AK6', '@TC-08-10', '@core'] },
  async ({ page, browser, baseURL, ownerPassword, testOwner }) => {
    // Arrange: the owner is signed in in two browsers (A is the page of the test, B a second context with the same address)
    const contextB = await newOwnerContext(browser, baseURL, testOwner.address);
    try {
      const pageB = await contextB.newPage();
      const loginA = new OwnerLoginPage(page);
      const adminA = new OwnerAdminPage(page);
      const loginB = new OwnerLoginPage(pageB);
      const adminB = new OwnerAdminPage(pageB);
      await loginA.open();
      const signedInA = await loginA.signIn(ownerPassword, testOwner);
      await loginB.open();
      const signedInB = await loginB.signIn(ownerPassword, testOwner);
      expect(signedInB.tokenHash).not.toBe(signedInA.tokenHash);
      expect(await testOwner.session(signedInA.tokenHash)).toBeDefined();
      expect(await testOwner.session(signedInB.tokenHash)).toBeDefined();

      // Arrange: the change of the password deletes every session, also a foreign one; with a foreign valid login there is nothing to prove
      const original = await testOwner.rememberOwner();
      if ((await testOwner.foreignValidSessions()) > 0) {
        throw new Error('BLOKOVÁNO: v databázi jsou cizí přihlášení, která změna hesla smaže');
      }
      const newPassword = randomPassword(20);
      expect(newPassword).not.toBe(ownerPassword);

      // Act: the administrator changes the password
      await testOwner.setPassword(newPassword);

      // Assert: both browsers show the form after a reload
      await adminA.open('/sprava');
      await loginA.expectFormShown();
      await adminA.expectAbsentInDocument();
      await adminB.open('/sprava');
      await loginB.expectFormShown();
      await adminB.expectAbsentInDocument();

      // Act and assert: the old password is refused by its own answer
      const refused = await loginA.submitPassword(ownerPassword);
      expect(refused.status).toBe(200);
      expect(refused.sessionCookie()).toBeUndefined();
      expect(await refused.state()).toEqual({ status: 'error', code: 'LOGIN_FAILED' });
      await expect(loginA.wrongPasswordAlert).toHaveText('Nesprávné heslo.');

      // Act and assert: the new password signs in (signIn checks the answer of the action and the page)
      const signedInNew = await loginA.signIn(newPassword, testOwner);

      // Assert: the new login in A does not renew the one in B
      await adminB.open('/sprava');
      await loginB.expectFormShown();
      await adminB.expectAbsentInDocument();

      // Assert: the database
      expect(await testOwner.session(signedInA.tokenHash)).toBeUndefined();
      expect(await testOwner.session(signedInB.tokenHash)).toBeUndefined();
      expect((await testOwner.owner()).passwordHash).not.toBe(original.passwordHash);
      expect(await testOwner.ownerUpdatedAfter(original.updatedAt)).toBe(true);
      expect((await testOwner.requireSession(signedInNew.tokenHash)).expiresInFuture).toBe(true);
    } finally {
      await contextB.close();
    }
  },
);

// TC-08-11
// US-08/AK6: Když správce změní majitelce heslo, pak přestanou platit všechna její dosavadní přihlášení (např. i ve druhém prohlížeči) a musí se přihlásit novým heslem. (zdroj: Z-1/AK6)
// Hraniční případ: přihlášení, jehož řádek zůstal, ale vzniklo s dřívějším heslem, neplatí.
test(
  'a login made with an earlier password does not count even though its row is still there',
  { tag: ['@US-08', '@US-08/AK6', '@Z-1/AK6', '@TC-08-11'] },
  async ({ page, ownerPassword, testOwner }) => {
    // Arrange: sign in; remember the version of the password the session belongs to
    const login = new OwnerLoginPage(page);
    const admin = new OwnerAdminPage(page);
    await login.open();
    const { tokenHash } = await login.signIn(ownerPassword, testOwner);
    const original = await testOwner.rememberOwner();
    const atLogin = await testOwner.requireSession(tokenHash);
    expect(atLogin.passwordSetAt).toBe(original.updatedAt);

    // Act: only the version of the password moves forward by one second, the row of the session stays
    await testOwner.moveOwnerUpdatedAtForward('1 second');
    await admin.open('/sprava');

    // Assert: the form instead of the administration, although the row exists and has not ended
    await login.expectFormShown();
    await admin.expectAbsentInDocument();
    const whileMoved = await testOwner.requireSession(tokenHash);
    expect(whileMoved.expiresInFuture).toBe(true);
    expect((await testOwner.owner()).updatedAt).not.toBe(whileMoved.passwordSetAt);

    // Act: the version goes back (the same restore the teardown does)
    await testOwner.restoreOwner();
    await admin.open('/sprava');

    // Assert: the administration is back, so the version of the password was the reason
    await admin.expectOverviewShown();
    await login.expectFormAbsentInDocument();
    expect((await testOwner.owner()).updatedAt).toBe(original.updatedAt);
  },
);

// TC-08-12
// US-08/AK6: Když správce změní majitelce heslo, pak přestanou platit všechna její dosavadní přihlášení (např. i ve druhém prohlížeči) a musí se přihlásit novým heslem. (zdroj: Z-1/AK6)
// Hraniční případ: přihlášení rozpracované v okamžiku změny hesla se nezaloží.
test(
  'a login that is being made while the password changes is not created',
  { tag: ['@US-08', '@US-08/AK6', '@Z-1/AK6', '@TC-08-12'] },
  async ({ page, context, ownerPassword, testOwner }) => {
    // Arrange: the form is open; remember the sessions and the owner row; hold the table of sessions locked
    const login = new OwnerLoginPage(page);
    const admin = new OwnerAdminPage(page);
    await login.open();
    await login.expectFormShown();
    const hashesBefore = await testOwner.sessionHashes();
    const original = await testOwner.rememberOwner();
    await testOwner.lockSessions();

    // Act: the right password is sent; the login checks it and then waits for the lock (its first statement on sessions)
    const submitted = await login.beginSubmit(ownerPassword);
    // If the test stops now, the teardown still takes the cookie of this login (if it succeeds) and cleans its session
    testOwner.watchPendingLogin(async () => (await submitted.answer()).sessionCookie()?.value);
    await expect.poll(() => testOwner.someoneWaitsForSessions()).toBe(true);

    // Act: meanwhile the password changes in another connection; the change is saved before the lock is let go
    await testOwner.changePasswordHashDirectly();
    expect((await testOwner.owner()).passwordHash).not.toBe(original.passwordHash);
    await testOwner.releaseSessionsLock();

    // Assert: the answer of the waiting login is a refusal without a cookie
    const answer = await submitted.answer();
    expect(answer.status).toBe(200);
    expect(answer.sessionCookie()).toBeUndefined();
    expect(await answer.state()).toEqual({ status: 'error', code: 'LOGIN_FAILED' });
    await expect(login.wrongPasswordAlert).toHaveText('Nesprávné heslo.');
    expect((await context.cookies()).filter((cookie) => cookie.name === SESSION_COOKIE_NAME)).toEqual([]);

    // Assert: after a reload the form, no administration, and no new row in sessions
    await admin.open('/sprava');
    await login.expectFormShown();
    await admin.expectAbsentInDocument();
    expect(await testOwner.sessionHashes()).toEqual(hashesBefore);
  },
);
