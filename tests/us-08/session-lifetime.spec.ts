// US-08 AK3 and AK4: the login lasts 12 hours from the moment of the login, work does not prolong it, and it ends after them.
// The time of the login is decided by the clock of the database, not by the server's clock (docs/test-cases/US-08-prihlaseni-majitelky.md,
// "Čas"), so the tests move the stored times of the session the test made itself.
// Test cases: TC-08-06, TC-08-07, TC-08-13.
import { SESSION_COOKIE_NAME } from '../../pages/action-answer';
import { OwnerAdminPage } from '../../pages/owner-admin-page';
import { OwnerBlocksPage } from '../../pages/owner-blocks-page';
import { OwnerLoginPage } from '../../pages/owner-login-page';
import { expect, test } from '../../support/fixtures';

// TC-08-06
// US-08/AK3: Když od přihlášení uplyne méně než 12 hodin (např. 11 hodin 59 minut), pak je majitelka stále přihlášená, i když celou dobu pracovala. (zdroj: Z-1/AK5)
test(
  'after 11 hours 59 minutes the owner is still signed in and browsing does not prolong the login',
  { tag: ['@US-08', '@US-08/AK3', '@Z-1/AK5', '@TC-08-06'] },
  async ({ page, ownerPassword, testOwner }) => {
    // Arrange: sign in, then move the session so that 11 h 59 min have passed and 60 seconds remain (counted by the database)
    const login = new OwnerLoginPage(page);
    const admin = new OwnerAdminPage(page);
    await login.open();
    const { tokenHash } = await login.signIn(ownerPassword, testOwner);
    const shifted = await testOwner.shift(tokenHash, { createdAgo: '11 hours 59 minutes', expiresIn: '1 minute' });

    // Act and assert: the overview. Before every check the time guard measures from the database that there is time left.
    await admin.open('/sprava');
    await testOwner.requireTimeLeft();
    await admin.expectOverviewShown();
    await login.expectFormAbsentInDocument();

    // The day view
    await admin.switchToDayView();
    await testOwner.requireTimeLeft();
    await admin.expectDayViewDrawn();
    await admin.expectOverviewShown();
    await login.expectFormAbsent();

    // The week view
    await admin.switchToWeekView();
    await testOwner.requireTimeLeft();
    await admin.expectWeekViewDrawn();
    await admin.expectOverviewShown();
    await login.expectFormAbsent();

    // Blocks and clients: the administration is there, the form is not
    await admin.open('/sprava/blokace');
    await testOwner.requireTimeLeft();
    await admin.expectNavigationShown();
    await login.expectFormAbsentInDocument();
    await admin.open('/sprava/klienti');
    await testOwner.requireTimeLeft();
    await admin.expectNavigationShown();
    await login.expectFormAbsentInDocument();

    // Assert: the session still exists and the end of it did not move (checking a login does not prolong it)
    const row = await testOwner.requireSession(tokenHash);
    expect(row.expiresAt).toBe(shifted.expiresAt);
    expect(row.expiresInFuture).toBe(true);
  },
);

// TC-08-07
// US-08/AK4: Když od přihlášení uplyne 12 hodin, pak přihlášení vyprší, i kdyby majitelka mezitím stále pracovala (doba se neprodlužuje). (zdroj: Z-1/AK5)
test(
  'after 12 hours the login has expired although the owner kept working',
  { tag: ['@US-08', '@US-08/AK4', '@Z-1/AK5', '@TC-08-07', '@core'] },
  async ({ page, ownerPassword, testOwner }) => {
    // Arrange: sign in and remember the times of the session
    const login = new OwnerLoginPage(page);
    const admin = new OwnerAdminPage(page);
    await login.open();
    const signedIn = await login.signIn(ownerPassword, testOwner);
    const { tokenHash, cookie } = signedIn;
    const atLogin = await testOwner.requireSession(tokenHash);
    expect(atLogin.lifetimeIsTwelveHours).toBe(true);

    // Act: the owner works on three pages
    await admin.open('/sprava/klienti');
    await admin.expectNavigationShown();
    await admin.open('/sprava/blokace');
    await admin.expectNavigationShown();
    await admin.open('/sprava');
    await admin.expectOverviewShown();

    // Assert: the work did not prolong the login
    const afterWork = await testOwner.requireSession(tokenHash);
    expect(afterWork.expiresAt).toBe(atLogin.expiresAt);

    // Act: exactly 12 hours have passed since the login
    await testOwner.shift(tokenHash, { createdAgo: '12 hours', expiresIn: '0 seconds' });

    // Assert: the browser still sends the same cookie, and the server refuses it (reload, then another page)
    const sentWithReload = await admin.reloadReadingCookieHeader();
    expect(sentWithReload).toContain(`${SESSION_COOKIE_NAME}=${cookie.value}`);
    await login.expectFormShown();
    await admin.expectAbsentInDocument();
    const sentWithOpen = await admin.openReadingCookieHeader('/sprava/klienti');
    expect(sentWithOpen).toContain(`${SESSION_COOKIE_NAME}=${cookie.value}`);
    await login.expectFormShown();
    await admin.expectAbsentInDocument();

    // Assert: the cookie is still in the browser (it expired on the server), the row is expired; read before the next login deletes it
    const kept = (await page.context().cookies()).filter((stored) => stored.name === SESSION_COOKIE_NAME);
    expect(kept.map((stored) => stored.value)).toEqual([cookie.value]);
    const expired = await testOwner.requireSession(tokenHash);
    expect(expired.expiresInFuture).toBe(false);

    // Act and assert: a new login works and makes a new session
    const again = await login.signIn(ownerPassword, testOwner);
    expect(again.tokenHash).not.toBe(tokenHash);
    expect((await testOwner.requireSession(again.tokenHash)).expiresInFuture).toBe(true);
  },
);

// TC-08-13
// US-08/AK3: Když od přihlášení uplyne méně než 12 hodin (např. 11 hodin 59 minut), pak je majitelka stále přihlášená, i když celou dobu pracovala. (zdroj: Z-1/AK5)
// Práce se zápisem: přidání a odebrání blokace přihlášení neprodlouží.
test(
  'writing and removing a block does not prolong the login',
  { tag: ['@US-08', '@US-08/AK3', '@Z-1/AK5', '@TC-08-13'] },
  async ({ page, ownerPassword, testOwner }) => {
    // Arrange: sign in, move the session to 11 h 30 min (30 minutes are enough for the whole work), choose an empty day
    const login = new OwnerLoginPage(page);
    const admin = new OwnerAdminPage(page);
    const blocks = new OwnerBlocksPage(page);
    await login.open();
    const { tokenHash } = await login.signIn(ownerPassword, testOwner);
    const shifted = await testOwner.shift(tokenHash, { createdAgo: '11 hours 30 minutes', expiresIn: '30 minutes' });
    const day = await testOwner.firstDayWithoutBookingsAndBlocks();
    const blocksBefore = await testOwner.blockIdsInDatabase();
    // The day was empty, so a whole-day block on it can only be this test's: the cleanup removes it by the day, even when the
    // test stops before the id of the block is known
    testOwner.trackWholeDayBlockOf(day);

    // Act: the owner blocks the whole day
    await blocks.open();
    await admin.expectNavigationShown();
    const added = await blocks.blockWholeDay(day);
    const created = (await testOwner.blockIdsInDatabase()).filter((id) => !blocksBefore.includes(id));
    for (const id of created) testOwner.trackBlock(id);

    // Assert: the answer of the action, the new block in the list and in the audit
    expect(added.status).toBe(200);
    expect(await added.state()).toEqual({ status: 'saved' });
    expect(created).toHaveLength(1);
    const blockId = created[0];
    await expect(blocks.rowOfWholeDay(day)).toBeVisible();
    await admin.expectNavigationShown();
    await login.expectFormAbsentInDocument();
    expect(await testOwner.auditRowsOf('block.created', blockId)).toBe(1);
    expect((await testOwner.requireSession(tokenHash)).expiresAt).toBe(shifted.expiresAt);

    // Act: the owner removes the block
    const removed = await blocks.removeWholeDay(day);

    // Assert: the answer, the block is gone from the list and from the database, the login is the same
    expect(removed.status).toBe(200);
    expect(await removed.state()).toEqual({ status: 'saved' });
    await expect(blocks.rowOfWholeDay(day)).toHaveCount(0);
    expect(await testOwner.blockExists(blockId)).toBe(false);
    expect((await testOwner.requireSession(tokenHash)).expiresAt).toBe(shifted.expiresAt);

    // Act and assert: another page of the administration, still signed in; the end of the login did not move
    await admin.open('/sprava/klienti');
    await admin.expectNavigationShown();
    await login.expectFormAbsentInDocument();
    const row =await testOwner.requireSession(tokenHash);
    expect(row.expiresAt).toBe(shifted.expiresAt);
    expect(row.expiresInFuture).toBe(true);
  },
);
