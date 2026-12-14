// TK-01 AK1 and AK2: the password is stored only as a salted scrypt hash with parameters of the OWASP minimum, and the same password
// set twice gives two different hashes. Test cases: docs/test-cases/TK-01-ochrana-prihlaseni.md (TC-01-61 to TC-01-63).
// The password is set through the core of the command on the server (support/tk01-owner-password.ts); the test works out the scrypt
// itself (support/tk01-scrypt.ts) and the owner's row is put back afterwards, also when the test fails.
import { MIXED_PASSWORD_START, OWASP_MINIMUM } from '../../data/tk01';
import { randomPassword } from '../../support/owner';
import { expect, test } from '../../support/tk01-fixtures';
import { checkStored, formsOf, simpleDigestsOf } from '../../support/tk01-scrypt';

// TC-01-61
// TK-01/AK1: Když je nastaveno heslo majitelky, pak sloupec s heslem v tabulce majitelky obsahuje jen otisk scrypt se solí a parametry odpovídajícími minimu OWASP, ne heslo ani jeho jednoduchý otisk. (zdroj: Z-1/AK1)
test('the stored password is a salted scrypt hash with OWASP parameters', { tag: ['@TK-01', '@TK-01/AK1', '@Z-1/AK1', '@TC-01-61', '@core'] }, async ({ ownerRows }) => {
  // Arrange: the owner's row is remembered, a new password of 20 random characters
  await ownerRows.begin();
  const password = randomPassword(20);
  expect([...password]).toHaveLength(20);

  // Act: the password is set the way the command on the server sets it, the stored value is read
  await ownerRows.set(password);
  const stored = await ownerRows.stored();
  const check = await checkStored(password, stored);

  // Assert: scrypt$N$r$p$salt$hash, a salt, parameters not weaker than the minimum, and the hash the test worked out is the stored one
  expect(check.parts, 'six parts scrypt$N$r$p$salt$hash').toHaveLength(6);
  expect(check.algorithm).toBe('scrypt');
  expect(check.saltBytes, 'the salt is not empty').toBeGreaterThan(0);
  expect(check.hashBytes, 'the hash is not empty').toBeGreaterThan(0);
  expect(check.N).toBeGreaterThanOrEqual(OWASP_MINIMUM.N);
  expect(check.r).toBeGreaterThanOrEqual(OWASP_MINIMUM.r);
  expect(check.p).toBeGreaterThanOrEqual(OWASP_MINIMUM.p);
  expect(check.matches, 'the scrypt worked out by the test equals the stored hash').toBe(true);

  // Assert: neither the password nor a simple digest of it is the stored value or its hash
  for (const simple of [password, ...simpleDigestsOf(password)]) {
    expect(stored).not.toBe(simple);
    expect(check.hash).not.toBe(simple);
  }
  // The lengths of the salt and the hash and the parameters are recorded in the result, the test case does not demand them
  await test.info().attach('stored password parameters', { body: `N=${check.N} r=${check.r} p=${check.p} salt=${check.saltBytes} bytes hash=${check.hashBytes} bytes`, contentType: 'text/plain' });
});

// TC-01-62
// TK-01/AK1: Když je nastaveno heslo majitelky, pak sloupec s heslem v tabulce majitelky obsahuje jen otisk scrypt se solí a parametry odpovídajícími minimu OWASP, ne heslo ani jeho jednoduchý otisk. (zdroj: Z-1/AK1)
// Hraniční případ: heslo s diakritikou, emoji a znakem $ se uloží ve stejném tvaru.
test('a password with a diacritic, an emoji and a dollar sign is stored alike', { tag: ['@TK-01', '@TK-01/AK1', '@Z-1/AK1', '@TC-01-62'] }, async ({ ownerRows }) => {
  // Arrange: 17 characters of the text and 3 random ones, 20 characters in all (counted in characters, not in UTF-16 units)
  await ownerRows.begin();
  const password = `${MIXED_PASSWORD_START}${randomPassword(3)}`;
  expect([...MIXED_PASSWORD_START]).toHaveLength(17);
  expect([...password]).toHaveLength(20);

  // Act
  await ownerRows.set(password);
  const stored = await ownerRows.stored();
  const check = await checkStored(password, stored);

  // Assert: exactly six parts (the "$" of the password did not become a separator), parameters as in TC-01-61, the hash is the stored one
  expect(check.parts, 'six parts scrypt$N$r$p$salt$hash').toHaveLength(6);
  expect(check.algorithm).toBe('scrypt');
  expect(check.saltBytes, 'the salt is not empty').toBeGreaterThan(0);
  expect(check.hashBytes, 'the hash is not empty').toBeGreaterThan(0);
  expect(check.N).toBeGreaterThanOrEqual(OWASP_MINIMUM.N);
  expect(check.r).toBeGreaterThanOrEqual(OWASP_MINIMUM.r);
  expect(check.p).toBeGreaterThanOrEqual(OWASP_MINIMUM.p);
  expect(check.matches, 'the scrypt worked out by the test equals the stored hash').toBe(true);

  // Assert: the whole password is in the stored value neither as text nor as hex nor as base64
  for (const form of formsOf(password)) expect(stored, `the password as ${form.label}`).not.toContain(form.value);
});

// TC-01-63
// TK-01/AK2: Když se stejné heslo nastaví dvakrát po sobě, pak jsou oba uložené otisky různé (různá sůl). (zdroj: Z-1/AK1)
test('the same password set twice gives two different salted hashes', { tag: ['@TK-01', '@TK-01/AK2', '@Z-1/AK1', '@TC-01-63'] }, async ({ ownerRows }) => {
  // Arrange
  await ownerRows.begin();
  const password = randomPassword(20);

  // Act: the same password twice, the stored value read after each
  await ownerRows.set(password);
  const first = await ownerRows.stored();
  await ownerRows.set(password);
  const second = await ownerRows.stored();
  const firstCheck = await checkStored(password, first);
  const secondCheck = await checkStored(password, second);

  // Assert: the values differ, the salt and the hash differ, the parameters are the same
  expect(firstCheck.parts).toHaveLength(6);
  expect(secondCheck.parts).toHaveLength(6);
  expect(second).not.toBe(first);
  expect(secondCheck.salt).not.toBe(firstCheck.salt);
  expect(secondCheck.hash).not.toBe(firstCheck.hash);
  expect([secondCheck.N, secondCheck.r, secondCheck.p]).toEqual([firstCheck.N, firstCheck.r, firstCheck.p]);

  // Assert: the test worked out each hash with its own salt, so both belong to this password (a damaged second write would not pass)
  expect(firstCheck.matches, 'the first stored hash belongs to the password').toBe(true);
  expect(secondCheck.matches, 'the second stored hash belongs to the password').toBe(true);
});
