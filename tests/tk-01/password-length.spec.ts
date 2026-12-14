// TK-01 AK3 and AK4: the length of the owner's password is 12 to 256 characters (characters, not UTF-16 units). Test cases:
// docs/test-cases/TK-01-ochrana-prihlaseni.md (TC-01-64 to TC-01-68 and TC-01-74; TC-01-73 is a reading of the code and is not automated).
// The password is set through the core of the command on the server (support/tk01-owner-password.ts); the wording of the refusal is
// the application's own, so the tests read from it only the number of the limit. The owner's row is put back afterwards.
import { EMOJI, OWASP_MINIMUM, PASSWORD_MAX, PASSWORD_MIN } from '../../data/tk01';
import { randomPassword } from '../../support/owner';
import { expect, test } from '../../support/tk01-fixtures';
import { checkStored } from '../../support/tk01-scrypt';

// TC-01-64
// TK-01/AK3: Když se příkazem na serveru nastavuje heslo o délce 11 znaků, pak se nepřijme; o délce 12 znaků se přijme. (zdroj: Z-1/AK1)
test('a password of 11 characters is refused and nothing is changed', { tag: ['@TK-01', '@TK-01/AK3', '@Z-1/AK1', '@TC-01-64'] }, async ({ ownerRows }) => {
  // Arrange: the stored password and an own session row, to see later that nothing was deleted
  await ownerRows.begin();
  const storedBefore = await ownerRows.stored();
  const sessionHash = await ownerRows.insertOwnSession();
  const password = randomPassword(PASSWORD_MIN - 1);
  expect([...password]).toHaveLength(11);

  // Act and assert: the setting ends with an error that names the number 12
  await expect(ownerRows.set(password)).rejects.toThrow(new RegExp(`\\b${PASSWORD_MIN}\\b`));

  // Assert: the stored password is the same and the session of the test is still there
  expect(await ownerRows.stored()).toBe(storedBefore);
  expect(await ownerRows.sessionExists(sessionHash)).toBe(true);
});

// TC-01-65
// TK-01/AK3: Když se příkazem na serveru nastavuje heslo o délce 11 znaků, pak se nepřijme; o délce 12 znaků se přijme. (zdroj: Z-1/AK1)
// Hraniční případ: přesně 12 znaků se přijme.
test('a password of exactly 12 characters is accepted', { tag: ['@TK-01', '@TK-01/AK3', '@Z-1/AK1', '@TC-01-65'] }, async ({ ownerRows }) => {
  // Arrange
  await ownerRows.begin();
  const storedBefore = await ownerRows.stored();
  const password = randomPassword(PASSWORD_MIN);
  expect([...password]).toHaveLength(12);

  // Act: no error
  await ownerRows.set(password);
  const storedAfter = await ownerRows.stored();
  const check = await checkStored(password, storedAfter);

  // Assert: a new value in the shape of TC-01-61, and the hash the test worked out is the stored one, so this very password was stored
  expect(storedAfter).not.toBe(storedBefore);
  expect(check.parts, 'six parts scrypt$N$r$p$salt$hash').toHaveLength(6);
  expect(check.algorithm).toBe('scrypt');
  expect(check.saltBytes, 'the salt is not empty').toBeGreaterThan(0);
  expect(check.hashBytes, 'the hash is not empty').toBeGreaterThan(0);
  expect(check.N).toBeGreaterThanOrEqual(OWASP_MINIMUM.N);
  expect(check.r).toBeGreaterThanOrEqual(OWASP_MINIMUM.r);
  expect(check.p).toBeGreaterThanOrEqual(OWASP_MINIMUM.p);
  expect(check.matches).toBe(true);
});

// TC-01-66
// TK-01/AK3: Když se příkazem na serveru nastavuje heslo o délce 11 znaků, pak se nepřijme; o délce 12 znaků se přijme. (zdroj: Z-1/AK1)
// Hraniční případ: délka se počítá ve znacích, ne v jednotkách UTF-16 (štítek kód).
test('the minimum length is counted in characters, not in UTF-16 units', { tag: ['@TK-01', '@TK-01/AK3', '@Z-1/AK1', '@TC-01-66'] }, async ({ ownerRows }) => {
  // Arrange: A is 11 emoji (11 characters, 22 UTF-16 units), B is 12 emoji (12 characters, 24 units)
  await ownerRows.begin();
  const passwordA = EMOJI.repeat(PASSWORD_MIN - 1);
  const passwordB = EMOJI.repeat(PASSWORD_MIN);
  expect([[...passwordA].length, passwordA.length]).toEqual([11, 22]);
  expect([[...passwordB].length, passwordB.length]).toEqual([12, 24]);
  const storedBefore = await ownerRows.stored();

  // Act and assert: A is refused and the stored value is the same
  await expect(ownerRows.set(passwordA)).rejects.toThrow(new RegExp(`\\b${PASSWORD_MIN}\\b`));
  expect(await ownerRows.stored()).toBe(storedBefore);

  // Act and assert: B is accepted, the stored value is a hash of B
  await ownerRows.set(passwordB);
  const storedAfter = await ownerRows.stored();
  expect(storedAfter).not.toBe(storedBefore);
  expect((await checkStored(passwordB, storedAfter)).matches).toBe(true);
});

// TC-01-67
// TK-01/AK4: Když se příkazem na serveru nastavuje heslo o délce 256 znaků, pak se přijme; o délce 257 znaků se nepřijme. (zdroj: Z-1/AK1)
// Hraniční případ: přesně 256 znaků se přijme a uloží se celé.
test('a password of exactly 256 characters is accepted and stored whole', { tag: ['@TK-01', '@TK-01/AK4', '@Z-1/AK1', '@TC-01-67'] }, async ({ ownerRows }) => {
  // Arrange
  await ownerRows.begin();
  const storedBefore = await ownerRows.stored();
  const password = randomPassword(PASSWORD_MAX);
  expect([...password]).toHaveLength(256);

  // Act: no error
  await ownerRows.set(password);
  const storedAfter = await ownerRows.stored();
  const check = await checkStored(password, storedAfter);

  // Assert: a new value in the shape of TC-01-61, and the hash worked out from the whole password is the stored one (not a cut one)
  expect(storedAfter).not.toBe(storedBefore);
  expect(check.parts, 'six parts scrypt$N$r$p$salt$hash').toHaveLength(6);
  expect(check.algorithm).toBe('scrypt');
  expect(check.saltBytes, 'the salt is not empty').toBeGreaterThan(0);
  expect(check.hashBytes, 'the hash is not empty').toBeGreaterThan(0);
  expect(check.N).toBeGreaterThanOrEqual(OWASP_MINIMUM.N);
  expect(check.r).toBeGreaterThanOrEqual(OWASP_MINIMUM.r);
  expect(check.p).toBeGreaterThanOrEqual(OWASP_MINIMUM.p);
  expect(check.matches).toBe(true);
});

// TC-01-68
// TK-01/AK4: Když se příkazem na serveru nastavuje heslo o délce 256 znaků, pak se přijme; o délce 257 znaků se nepřijme. (zdroj: Z-1/AK1)
test('a password of 257 characters is refused and nothing is changed', { tag: ['@TK-01', '@TK-01/AK4', '@Z-1/AK1', '@TC-01-68'] }, async ({ ownerRows }) => {
  // Arrange
  await ownerRows.begin();
  const storedBefore = await ownerRows.stored();
  const password = randomPassword(PASSWORD_MAX + 1);
  expect([...password]).toHaveLength(257);

  // Act and assert: the setting ends with an error that names the number 256
  await expect(ownerRows.set(password)).rejects.toThrow(new RegExp(`\\b${PASSWORD_MAX}\\b`));

  // Assert: the stored password is the same
  expect(await ownerRows.stored()).toBe(storedBefore);
});

// TC-01-74
// TK-01/AK4: Když se příkazem na serveru nastavuje heslo o délce 256 znaků, pak se přijme; o délce 257 znaků se nepřijme. (zdroj: Z-1/AK1)
// Hraniční případ: horní hranice se počítá ve znacích, ne v jednotkách UTF-16 (štítek kód).
test('the maximum length is counted in characters, not in UTF-16 units', { tag: ['@TK-01', '@TK-01/AK4', '@Z-1/AK1', '@TC-01-74'] }, async ({ ownerRows }) => {
  // Arrange: C is 256 emoji (256 characters, 512 UTF-16 units), D is 257 emoji (257 characters, 514 units)
  await ownerRows.begin();
  const passwordC = EMOJI.repeat(PASSWORD_MAX);
  const passwordD = EMOJI.repeat(PASSWORD_MAX + 1);
  expect([[...passwordC].length, passwordC.length]).toEqual([256, 512]);
  expect([[...passwordD].length, passwordD.length]).toEqual([257, 514]);

  // Act: C is accepted and its hash is the stored one (an implementation that counted UTF-16 units would refuse it)
  await ownerRows.set(passwordC);
  const storedAfterC = await ownerRows.stored();
  expect((await checkStored(passwordC, storedAfterC)).matches).toBe(true);

  // Act and assert: D is refused with an error that names the number 256 and the stored value stays as after C
  await expect(ownerRows.set(passwordD)).rejects.toThrow(new RegExp(`\\b${PASSWORD_MAX}\\b`));
  expect(await ownerRows.stored()).toBe(storedAfterC);
});
