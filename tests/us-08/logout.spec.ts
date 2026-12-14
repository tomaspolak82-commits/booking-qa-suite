// US-08 AK5: after the owner signs out, the login stops to be valid at once, and only that one login.
// Test cases: docs/test-cases/US-08-prihlaseni-majitelky.md (TC-08-08 and TC-08-09).
import { OwnerAdminPage } from '../../pages/owner-admin-page';
import { OwnerLoginPage } from '../../pages/owner-login-page';
import { expect, test } from '../../support/fixtures';
import { getAdministrationPage, newOwnerContext } from '../../support/owner-browsers';

// TC-08-08
// US-08/AK5: Když se majitelka odhlásí, pak přihlášení přestane platit okamžitě. (zdroj: Z-1/AK5)
test('after signing out the old cookie no longer signs in', { tag: ['@US-08', '@US-08/AK5', '@Z-1/AK5', '@TC-08-08', '@core'] }, async ({ page, request, ownerPassword, testOwner }) => {
  // Arrange: sign in; the login has not ended by time
  const login = new OwnerLoginPage(page);
  const admin = new OwnerAdminPage(page);
  await login.open();
  const { tokenHash, cookie } = await login.signIn(ownerPassword, testOwner);
  expect((await testOwner.requireSession(tokenHash)).expiresInFuture).toBe(true);

  // Control branch: the same cookie, sent without the browser, is accepted by two pages (so the test knows this form of the cookie works)
  const controlOverview = await getAdministrationPage(request, '/sprava', testOwner.address, cookie.value);
  expect(controlOverview).toEqual({ status: 200, showsNavigation: true, showsLogoutButton: true, showsLoginForm: false });
  const controlClients = await getAdministrationPage(request, '/sprava/klienti', testOwner.address, cookie.value);
  expect(controlClients).toMatchObject({ status: 200, showsNavigation: true, showsLoginForm: false });

  // Act: sign out
  const answer = await admin.signOut();

  // Assert: the answer of the action; then, before the page is even waited for, the old cookie is sent again
  expect(answer.status).toBe(200);
  expect(answer.redirectTarget()).toBe('/sprava');
  const afterOverview = await getAdministrationPage(request, '/sprava', testOwner.address, cookie.value);
  expect(afterOverview).toEqual({ status: 200, showsNavigation: false, showsLogoutButton: false, showsLoginForm: true });
  const afterClients = await getAdministrationPage(request, '/sprava/klienti', testOwner.address, cookie.value);
  expect(afterClients).toEqual({ status: 200, showsNavigation: false, showsLogoutButton: false, showsLoginForm: true });

  // Assert: the page after the redirect shows the form on /sprava and nothing of the administration
  await login.expectFormShown();
  await admin.expectAbsent();
  expect(new URL(page.url()).pathname).toBe('/sprava');

  // Assert: the row of the session is gone, although the login had not ended by time
  expect(await testOwner.session(tokenHash)).toBeUndefined();
});

// TC-08-09
// US-08/AK5: Když se majitelka odhlásí, pak přihlášení přestane platit okamžitě. (zdroj: Z-1/AK5)
// Hraniční případ: odhlášení v jednom prohlížeči neukončí přihlášení v druhém.
test(
  'signing out in one browser does not end the login in another one',
  { tag: ['@US-08', '@US-08/AK5', '@Z-1/AK5', '@TC-08-09'] },
  async ({ page, browser, baseURL, ownerPassword, testOwner }) => {
    // Arrange: browser A is the page of the test, browser B is a second context with the same client address
    const contextB = await newOwnerContext(browser, baseURL, testOwner.address);
    try {
      const pageB = await contextB.newPage();
      const loginA = new OwnerLoginPage(page);
      const adminA = new OwnerAdminPage(page);
      const loginB = new OwnerLoginPage(pageB);
      const adminB = new OwnerAdminPage(pageB);

      // Act: the owner signs in in both browsers
      await loginA.open();
      const signedInA = await loginA.signIn(ownerPassword, testOwner);
      await loginB.open();
      const signedInB = await loginB.signIn(ownerPassword, testOwner);

      // Assert: two different sessions
      expect(signedInB.tokenHash).not.toBe(signedInA.tokenHash);
      expect((await testOwner.requireSession(signedInA.tokenHash)).expiresInFuture).toBe(true);
      expect((await testOwner.requireSession(signedInB.tokenHash)).expiresInFuture).toBe(true);

      // Act: the owner signs out in A
      const answer = await adminA.signOut();

      // Assert: A is signed out
      expect(answer.status).toBe(200);
      expect(answer.redirectTarget()).toBe('/sprava');
      await loginA.expectFormShown();
      await adminA.expectAbsent();

      // Act and assert: B still shows the administration after a reload
      await adminB.open('/sprava');
      await adminB.expectOverviewShown();
      await loginB.expectFormAbsentInDocument();

      // Assert: the database has only the session of B
      expect(await testOwner.session(signedInA.tokenHash)).toBeUndefined();
      expect(await testOwner.session(signedInB.tokenHash)).toBeDefined();
    } finally {
      await contextB.close();
    }
  },
);
