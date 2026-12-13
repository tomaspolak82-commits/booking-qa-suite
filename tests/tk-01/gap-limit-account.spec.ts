// TK-01 AK9 to AK12: the limit of the whole account (more than 20 failed attempts from any addresses in 15 minutes locks everybody out,
// also a new address), the limit that is not yet over (20 including the attempt itself), the window of the account limit, and the two
// limits under simultaneous attempts. Test cases: docs/test-cases/TK-01-limit-pokusu.md (TC-01-90 to TC-01-94).
// Rows that are a precondition are written into login_attempts (support/tk01-attempts.ts, `seed`), the attempts that are measured go
// through the application as copies of one login the browser made. The window of 15 minutes is counted by the clock of the database,
// so the test moves `attempted_at` in the database. The simultaneous attempts meet on a lock the test holds on login_attempts
// (support/tk01-lock.ts); only the number of answers of each kind is judged, not their order.
import { AGE_ABOUT_A_MINUTE, AGE_JUST_UNDER_WINDOW, AGE_OVER_WINDOW } from '../../data/tk01';
import { captureLoginCopies } from '../../pages/tk01-login-page';
import { clientAddressOf } from '../../support/audit';
import { expect, test } from '../../support/tk01-fixtures';
import { AttemptSender, kindsOf, wrongPasswords } from '../../support/tk01-sender';

// TC-01-90
// TK-01/AK9: Když na účet za posledních 15 minut připadá 20 neúspěšných pokusů z různých IP adres (z každé nejvýš 5) a z nové IP adresy přijde pokus se správným heslem, pak se odmítne. (zdroj: Z-1/AK3)
test('twenty failed attempts from four addresses lock the account for a new address too', { tag: ['@TK-01', '@TK-01/AK9', '@Z-1/AK3', '@TC-01-90'] }, async ({ page, request, attempts, extraHTTPHeaders, ownerPassword }) => {
  // Arrange: four addresses with five failed attempts each (about a minute old) and a new address N; the numbers are checked
  const copies = await captureLoginCopies({ page, request, attempts }, clientAddressOf(extraHTTPHeaders));
  const sender = new AttemptSender(copies, attempts);
  const four = await attempts.freshAddresses(4);
  const addressN = await attempts.freshAddress();
  for (const address of four) await attempts.seed(address, { failed: 5, age: AGE_ABOUT_A_MINUTE });
  expect(await attempts.counts([...four, addressN]), 'the preparation of the attempts').toEqual({
    [four[0]]: { failed: 5, succeeded: 0 },
    [four[1]]: { failed: 5, succeeded: 0 },
    [four[2]]: { failed: 5, succeeded: 0 },
    [four[3]]: { failed: 5, succeeded: 0 },
    [addressN]: { failed: 0, succeeded: 0 },
  });

  // Act: the right password from the new address
  const reply = await sender.send(addressN, ownerPassword);

  // Assert: refused as locked, without a cookie (20 failed attempts and the attempt itself make 21)
  expect(reply.kind).toBe('locked');
  expect(reply.sessionCookieLines).toEqual([]);

  // Assert: every one of the four addresses has five failed attempts, N has one, 21 together, no successful one, no new session
  expect(await attempts.counts([...four, addressN])).toEqual({
    [four[0]]: { failed: 5, succeeded: 0 },
    [four[1]]: { failed: 5, succeeded: 0 },
    [four[2]]: { failed: 5, succeeded: 0 },
    [four[3]]: { failed: 5, succeeded: 0 },
    [addressN]: { failed: 1, succeeded: 0 },
  });
  expect(await attempts.total([...four, addressN])).toEqual({ failed: 21, succeeded: 0 });
  expect(await attempts.newSessionHashes()).toEqual([]);
});

// TC-01-91
// TK-01/AK10: Když na účet za posledních 15 minut připadá 19 neúspěšných pokusů z různých IP adres a z nové IP adresy přijde pokus se správným heslem, pak se přihlášení povede. (zdroj: Z-1/AK3)
// Hraniční případ: s právě zapsaným pokusem je neúspěchů 20, tedy na limitu; úspěšný pokus jiné adresy se do limitu nepočítá.
test('nineteen failed attempts from four addresses do not lock the account', { tag: ['@TK-01', '@TK-01/AK10', '@Z-1/AK3', '@TC-01-91'] }, async ({ page, request, attempts, extraHTTPHeaders, ownerPassword }) => {
  // Arrange: failed attempts 5, 5, 5 and 4 of four addresses, one successful attempt of address Z, all about a minute old; the numbers are checked
  const copies = await captureLoginCopies({ page, request, attempts }, clientAddressOf(extraHTTPHeaders));
  const sender = new AttemptSender(copies, attempts);
  const four = await attempts.freshAddresses(4);
  const addressZ = await attempts.freshAddress();
  const addressN = await attempts.freshAddress();
  const failedOfEach = [5, 5, 5, 4];
  for (const [index, address] of four.entries()) await attempts.seed(address, { failed: failedOfEach[index], age: AGE_ABOUT_A_MINUTE });
  await attempts.seed(addressZ, { succeeded: 1, age: AGE_ABOUT_A_MINUTE });
  expect(await attempts.counts([...four, addressZ, addressN]), 'the preparation of the attempts').toEqual({
    [four[0]]: { failed: 5, succeeded: 0 },
    [four[1]]: { failed: 5, succeeded: 0 },
    [four[2]]: { failed: 5, succeeded: 0 },
    [four[3]]: { failed: 4, succeeded: 0 },
    [addressZ]: { failed: 0, succeeded: 1 },
    [addressN]: { failed: 0, succeeded: 0 },
  });

  // Act: the right password from the new address
  const reply = await sender.send(addressN, ownerPassword);

  // Assert: the login succeeds (19 failed attempts and the attempt itself make 20, which is on the limit, not over it)
  expect(reply.kind).toBe('signedIn');

  // Assert: the session of the cookie is in the database and the address N has a successful attempt
  expect(await attempts.session(attempts.track(reply.cookieValue ?? '')), 'the session row of the cookie').toBeDefined();
  expect((await attempts.counts([addressN]))[addressN]).toEqual({ failed: 0, succeeded: 1 });
});

// TC-01-92
// TK-01/AK9 a TK-01/AK8: viz test case.
// Hraniční případ: pokusy z různých adres těsně pod 15 minut se do limitu účtu počítají, starší než 15 minut ne.
test('attempts of several addresses count for the account limit under 15 minutes and stop counting over 15 minutes', { tag: ['@TK-01', '@TK-01/AK9', '@TK-01/AK8', '@Z-1/AK3', '@TC-01-92'] }, async ({ page, request, attempts, extraHTTPHeaders, ownerPassword }) => {
  // Arrange: four addresses with five failed attempts each, 14 minutes 55 seconds old; two new addresses N1 and N2; the numbers and the age are checked
  const copies = await captureLoginCopies({ page, request, attempts }, clientAddressOf(extraHTTPHeaders));
  const sender = new AttemptSender(copies, attempts);
  const four = await attempts.freshAddresses(4);
  const [addressN1, addressN2] = await attempts.freshAddresses(2);
  const ids: number[] = [];
  for (const address of four) ids.push(...(await attempts.seed(address, { failed: 5, age: AGE_JUST_UNDER_WINDOW })));
  expect(ids, 'the preparation of the attempts: twenty rows').toHaveLength(20);
  expect(await attempts.insideWindow(ids), 'the preparation of the attempts: all twenty are inside the window').toBe(20);
  expect(await attempts.total(four), 'the preparation of the attempts: twenty failed attempts').toEqual({ failed: 20, succeeded: 0 });

  // Act: the right password from N1
  const first = await sender.send(addressN1, ownerPassword);

  // Assert: the sample did not cross the line of 15 minutes meanwhile (otherwise the measurement is wrong, not the application)
  expect(await attempts.insideWindow(ids), 'chyba měření: vzorek přešel hranici okna').toBe(20);

  // Assert: refused as locked (20 failed attempts and the attempt itself), no cookie, no new session
  expect(first.kind).toBe('locked');
  expect(first.sessionCookieLines).toEqual([]);
  expect(await attempts.newSessionHashes()).toEqual([]);

  // Act: all twenty written attempts get older than 15 minutes (in the database), then the right password from N2
  await attempts.age(ids, AGE_OVER_WINDOW);
  expect(await attempts.outsideWindow(ids), 'vzorek: všech dvacet řádků je už mimo okno').toBe(20);
  const second = await sender.send(addressN2, ownerPassword);

  // Assert: the login succeeds (in the window are only the failed attempt of N1 and the attempt of N2)
  expect(second.kind).toBe('signedIn');

  // Assert: the session of the cookie is in the database and N2 has a successful attempt
  expect(await attempts.session(attempts.track(second.cookieValue ?? '')), 'the session row of the cookie').toBeDefined();
  expect((await attempts.counts([addressN2]))[addressN2]).toEqual({ failed: 0, succeeded: 1 });
});

// TC-01-93
// TK-01/AK11: Když z jedné IP adresy proběhly 4 neúspěšné pokusy během 15 minut a pak přijde současně 10 pokusů se špatným heslem, pak se heslo zkontroluje nejvýš u jednoho z nich (ostatní se odmítnou bez kontroly), v záznamu pokusů je z této adresy celkem 14 neúspěšných a následný pokus se správným heslem se odmítne. (zdroj: Z-1/AK3)
// Hraniční případ: souběh. Že se překryly aspoň dva požadavky, dokládá zámek tabulky (dvě žádosti čekají v pg_locks).
test('ten simultaneous wrong attempts from one address pass the check of the password at most once', { tag: ['@TK-01', '@TK-01/AK11', '@Z-1/AK3', '@TC-01-93'] }, async ({ page, request, attempts, attemptsLock, extraHTTPHeaders, ownerPassword }) => {
  // Arrange: four failed attempts of address A about a minute old; the numbers are checked; the ids of its rows are remembered
  const copies = await captureLoginCopies({ page, request, attempts }, clientAddressOf(extraHTTPHeaders));
  const sender = new AttemptSender(copies, attempts);
  const address = await attempts.freshAddress();
  await attempts.seed(address, { failed: 4, age: AGE_ABOUT_A_MINUTE });
  expect(await attempts.counts([address]), 'the preparation of the attempts').toEqual({ [address]: { failed: 4, succeeded: 0 } });
  const known = await attempts.knownIds([address]);

  // Act: ten wrong passwords, each different, sent at once while the test holds the lock of the table; the lock is let go when two requests wait for it
  const passwords = wrongPasswords(10);
  const replies = await attemptsLock.sendTogether(passwords.map((password) => () => copies.send({ address, password })));

  // Assert: at most one answer is "wrong password" (the only check of the password), the others are "locked", none is a login
  const kinds = kindsOf(replies);
  expect(replies).toHaveLength(10);
  expect(kinds.filter((kind) => kind === 'failed').length, `the answers: ${kinds.join(', ')}`).toBeLessThanOrEqual(1);
  expect(kinds.filter((kind) => kind === 'locked').length, `the answers: ${kinds.join(', ')}`).toBeGreaterThanOrEqual(9);
  expect(kinds.filter((kind) => kind === 'signedIn')).toEqual([]);

  // Assert: the address has 14 failed attempts, ten of them with a new id, no successful one
  expect(await attempts.counts([address])).toEqual({ [address]: { failed: 14, succeeded: 0 } });
  expect(await attempts.newIds([address], known)).toHaveLength(10);

  // Act: the right password from the same address
  const after = await sender.send(address, ownerPassword);

  // Assert: refused as locked without a cookie; 15 failed attempts, no successful one, no new session
  expect(after.kind).toBe('locked');
  expect(after.sessionCookieLines).toEqual([]);
  expect(await attempts.counts([address])).toEqual({ [address]: { failed: 15, succeeded: 0 } });
  expect(await attempts.newSessionHashes()).toEqual([]);
});

// TC-01-94
// TK-01/AK12: Když na účet připadá za posledních 15 minut 18 neúspěšných pokusů z různých IP adres (z každé nejvýš 5) a z několika dalších, dosud čistých adres přijde současně 10 pokusů, pak se heslo zkontroluje nejvýš u dvou z nich (limit účtu 20 se nepřekročí) a každý další pokus s tímto účtem se odmítne i se správným heslem. (zdroj: Z-1/AK3)
// Hraniční případ: souběh z deseti čistých adres. Série má špatná hesla (výklad AK12 v test casu).
test('ten simultaneous wrong attempts from clean addresses do not go over the limit of the account', { tag: ['@TK-01', '@TK-01/AK12', '@Z-1/AK3', '@TC-01-94'] }, async ({ page, request, attempts, attemptsLock, extraHTTPHeaders, ownerPassword }) => {
  // Arrange: six addresses with three failed attempts each (about a minute old), ten clean addresses C1 to C10 and an address N11; the numbers are checked
  const copies = await captureLoginCopies({ page, request, attempts }, clientAddressOf(extraHTTPHeaders));
  const sender = new AttemptSender(copies, attempts);
  const six = await attempts.freshAddresses(6);
  const clean = await attempts.freshAddresses(10);
  const addressN11 = await attempts.freshAddress();
  for (const address of six) await attempts.seed(address, { failed: 3, age: AGE_ABOUT_A_MINUTE });
  expect(await attempts.total(six), 'the preparation of the attempts: 18 failed attempts').toEqual({ failed: 18, succeeded: 0 });
  expect(Object.values(await attempts.counts(six)), 'the preparation of the attempts: three of each address').toEqual(six.map(() => ({ failed: 3, succeeded: 0 })));
  expect(await attempts.total([...clean, addressN11]), 'the preparation of the attempts: the other addresses are clean').toEqual({ failed: 0, succeeded: 0 });
  const known = await attempts.knownIds([...six, ...clean, addressN11]);

  // Act: ten wrong passwords, each from another clean address, sent at once while the test holds the lock of the table
  const passwords = wrongPasswords(10);
  const replies = await attemptsLock.sendTogether(clean.map((address, index) => () => copies.send({ address, password: passwords[index] })));

  // Assert: at most two answers are "wrong password" (the limit of the account is 20, 18 are written), the others are "locked", none is a login
  const kinds = kindsOf(replies);
  expect(replies).toHaveLength(10);
  expect(kinds.filter((kind) => kind === 'failed').length, `the answers: ${kinds.join(', ')}`).toBeLessThanOrEqual(2);
  expect(kinds.filter((kind) => kind === 'locked').length, `the answers: ${kinds.join(', ')}`).toBeGreaterThanOrEqual(8);
  expect(kinds.filter((kind) => kind === 'signedIn')).toEqual([]);

  // Assert: 28 failed attempts of the addresses of the test, each clean address has exactly one, ten new ids
  expect(await attempts.total([...six, ...clean])).toEqual({ failed: 28, succeeded: 0 });
  expect(Object.values(await attempts.counts(clean))).toEqual(clean.map(() => ({ failed: 1, succeeded: 0 })));
  expect(await attempts.newIds(clean, known)).toHaveLength(10);

  // Act: the right password from the address N11, then from the clean address C1
  const fromN11 = await sender.send(addressN11, ownerPassword);
  const fromC1 = await sender.send(clean[0], ownerPassword);

  // Assert: both are refused as locked without a cookie; 30 failed attempts together, no successful one, no new session
  expect([fromN11.kind, fromC1.kind]).toEqual(['locked', 'locked']);
  expect([...fromN11.sessionCookieLines, ...fromC1.sessionCookieLines]).toEqual([]);
  expect(await attempts.total([...six, ...clean, addressN11])).toEqual({ failed: 30, succeeded: 0 });
  expect(await attempts.newSessionHashes()).toEqual([]);
});
