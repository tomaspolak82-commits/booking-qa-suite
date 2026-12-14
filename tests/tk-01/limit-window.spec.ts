// TK-01 AK7 and AK8: refused attempts count as failed ones and the address stays locked; attempts older than 15 minutes do not count,
// attempts a little younger do. Test cases: docs/test-cases/TK-01-limit-pokusu.md (TC-01-86 to TC-01-89).
// The window of 15 minutes is counted by the clock of the database (now()), so the test moves `attempted_at` in the database, not the
// clock of the server (docs/decisions.md, "Řízení času aplikace"). The samples are 14 minutes 55 seconds old ("just under") or
// 15 minutes 5 seconds old ("over"); the test checks by the database that a sample did not cross the line meanwhile.
import { AGE_ABOUT_A_MINUTE, AGE_JUST_UNDER_WINDOW, AGE_OVER_WINDOW } from '../../data/tk01';
import { captureLoginCopies } from '../../pages/tk01-login-page';
import { clientAddressOf } from '../../support/audit';
import { expect, test } from '../../support/tk01-fixtures';
import { AttemptSender, kindsOf, wrongPasswords } from '../../support/tk01-sender';

// TC-01-86
// TK-01/AK7: Když z jedné IP adresy proběhne 5 neúspěšných pokusů a po nich dva odmítnuté pokusy, pak se oba odmítnuté pokusy započítají jako neúspěšné (v záznamu pokusů je 7 neúspěšných) a adresa zůstává zablokovaná. (zdroj: Z-1/AK3)
test('refused attempts count as failed ones and the address stays locked', { tag: ['@TK-01', '@TK-01/AK7', '@Z-1/AK3', '@TC-01-86'] }, async ({ page, request, attempts, extraHTTPHeaders, ownerPassword }) => {
  // Arrange
  const copies = await captureLoginCopies({ page, request, attempts }, clientAddressOf(extraHTTPHeaders));
  const sender = new AttemptSender(copies, attempts);
  const address = await attempts.freshAddress();

  // Act: five wrong passwords, a sixth wrong one (refused), a seventh with the right password (refused)
  const failed = await sender.sendMany(address, wrongPasswords(5));
  const sixth = await sender.send(address, wrongPasswords(1)[0]);
  const seventh = await sender.send(address, ownerPassword);

  // Assert: the first five are "wrong password", attempts 6 and 7 are "locked" without a cookie
  expect(kindsOf(failed)).toEqual(['failed', 'failed', 'failed', 'failed', 'failed']);
  expect([sixth.kind, seventh.kind]).toEqual(['locked', 'locked']);
  expect([...sixth.sessionCookieLines, ...seventh.sessionCookieLines]).toEqual([]);

  // Assert: the record has seven failed attempts and no successful one (nothing was deleted yet, all rows are young)
  expect(await attempts.counts([address])).toEqual({ [address]: { failed: 7, succeeded: 0 } });

  // Act: two of the first five failed attempts get older than 15 minutes (in the database), then the eighth attempt with the right password
  const oldIds = (await attempts.idsOf(address)).slice(0, 2);
  await attempts.age(oldIds, AGE_OVER_WINDOW);
  expect(await attempts.outsideWindow(oldIds), 'vzorek: obě řádky jsou už mimo okno').toBe(2);
  const eighth = await sender.send(address, ownerPassword);

  // Assert: still locked (3 original attempts, 2 refused ones and the eighth are 6 failed ones, more than 5), no cookie, no session
  expect(eighth.kind).toBe('locked');
  expect(eighth.sessionCookieLines).toEqual([]);
  expect(await attempts.counts([address])).toEqual({ [address]: { failed: 6, succeeded: 0 } });
  expect(await attempts.newSessionHashes()).toEqual([]);
});

// TC-01-87
// TK-01/AK8: Když od neúspěšných pokusů z jedné IP adresy uplynulo víc než 15 minut, pak se tyto pokusy do limitu nepočítají a přihlášení se správným heslem projde. (zdroj: Z-1/AK3)
test('failed attempts older than 15 minutes do not count', { tag: ['@TK-01', '@TK-01/AK8', '@Z-1/AK3', '@TC-01-87', '@core'] }, async ({ page, request, attempts, extraHTTPHeaders, ownerPassword }) => {
  // Arrange
  const copies = await captureLoginCopies({ page, request, attempts }, clientAddressOf(extraHTTPHeaders));
  const sender = new AttemptSender(copies, attempts);
  const address = await attempts.freshAddress();

  // Act: five wrong passwords, then all five get older than 15 minutes (in the database), then the right password
  const failed = await sender.sendMany(address, wrongPasswords(5));
  expect(kindsOf(failed)).toEqual(['failed', 'failed', 'failed', 'failed', 'failed']);
  const ids = await attempts.idsOf(address);
  expect(ids).toHaveLength(5);
  await attempts.age(ids, AGE_OVER_WINDOW);
  expect(await attempts.outsideWindow(ids), 'vzorek: všech pět řádků je už mimo okno').toBe(5);
  const sixth = await sender.send(address, ownerPassword);

  // Assert: the login succeeds (the cookie and the redirect to the administration)
  expect(sixth.kind).toBe('signedIn');

  // Assert: the session of the cookie is in the database and the address has a successful attempt (the old rows are deleted by the application, the test does not rely on it)
  expect(await attempts.session(attempts.track(sixth.cookieValue ?? '')), 'the session row of the cookie').toBeDefined();
  expect((await attempts.counts([address]))[address]).toEqual({ failed: 0, succeeded: 1 });
});

// TC-01-88
// TK-01/AK8: Když od neúspěšných pokusů z jedné IP adresy uplynulo víc než 15 minut, pak se tyto pokusy do limitu nepočítají a přihlášení se správným heslem projde. (zdroj: Z-1/AK3)
// Hraniční případ: z pěti neúspěchů se nepočítá jen ten starý, v okně jsou čtyři.
test('of five failed attempts only the old one does not count', { tag: ['@TK-01', '@TK-01/AK8', '@Z-1/AK3', '@TC-01-88'] }, async ({ page, request, attempts, extraHTTPHeaders, ownerPassword }) => {
  // Arrange: one failed attempt older than 15 minutes and four about a minute old, written into the table; the numbers are checked
  const copies = await captureLoginCopies({ page, request, attempts }, clientAddressOf(extraHTTPHeaders));
  const sender = new AttemptSender(copies, attempts);
  const address = await attempts.freshAddress();
  const oldIds = await attempts.seed(address, { failed: 1, age: AGE_OVER_WINDOW });
  await attempts.seed(address, { failed: 4, age: AGE_ABOUT_A_MINUTE });
  expect(await attempts.idsOf(address), 'the preparation of the attempts: five rows').toHaveLength(5);
  expect(await attempts.outsideWindow(oldIds), 'the preparation of the attempts: the old row is outside the window').toBe(1);
  expect((await attempts.counts([address]))[address], 'the preparation of the attempts: four in the window').toEqual({ failed: 4, succeeded: 0 });

  // Act: the right password
  const reply = await sender.send(address, ownerPassword);

  // Assert: the login succeeds (four failed attempts in the window, the fifth is too old to count)
  expect(reply.kind).toBe('signedIn');

  // Assert: the session of the cookie is in the database; in the window the address has four failed attempts and one successful
  expect(await attempts.session(attempts.track(reply.cookieValue ?? '')), 'the session row of the cookie').toBeDefined();
  expect((await attempts.counts([address]))[address]).toEqual({ failed: 4, succeeded: 1 });
});

// TC-01-89
// TK-01/AK8: Když od neúspěšných pokusů z jedné IP adresy uplynulo víc než 15 minut, pak se tyto pokusy do limitu nepočítají a přihlášení se správným heslem projde. (zdroj: Z-1/AK3)
// Hraniční případ: pokusy těsně pod 15 minut se do limitu počítají.
test('failed attempts just under 15 minutes old still count', { tag: ['@TK-01', '@TK-01/AK8', '@Z-1/AK3', '@TC-01-89'] }, async ({ page, request, attempts, extraHTTPHeaders, ownerPassword }) => {
  // Arrange: five failed attempts 14 minutes 55 seconds old; the numbers and the age are checked
  const copies = await captureLoginCopies({ page, request, attempts }, clientAddressOf(extraHTTPHeaders));
  const sender = new AttemptSender(copies, attempts);
  const address = await attempts.freshAddress();
  const ids = await attempts.seed(address, { failed: 5, age: AGE_JUST_UNDER_WINDOW });
  expect(ids).toHaveLength(5);
  expect(await attempts.insideWindow(ids), 'the preparation of the attempts: all five are inside the window').toBe(5);

  // Act: the right password
  const reply = await sender.send(address, ownerPassword);

  // Assert: the sample did not cross the line of 15 minutes meanwhile (otherwise the measurement is wrong, not the application)
  expect(await attempts.insideWindow(ids), 'chyba měření: vzorek přešel hranici okna').toBe(5);

  // Assert: the attempt is refused (locked, no cookie)
  expect(reply.kind).toBe('locked');
  expect(reply.sessionCookieLines).toEqual([]);

  // Assert: the address has the five older and one new failed attempt, no successful one, and no new session exists
  expect(await attempts.counts([address])).toEqual({ [address]: { failed: 6, succeeded: 0 } });
  expect(await attempts.newSessionHashes()).toEqual([]);
});
