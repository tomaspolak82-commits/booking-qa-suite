// The test's own check of a stored password (TK-01 AK1 to AK4): it splits the stored value, works the scrypt out from the password
// with the salt and the parameters found in the value, and compares the result with the stored hash. The code of the application
// is not used for this, so a wrong stored value cannot confirm itself.
import { createHash, scrypt } from 'node:crypto';

export type StoredCheck = {
  parts: string[];
  algorithm: string;
  N: number;
  r: number;
  p: number;
  salt: string;
  saltBytes: number;
  hashBytes: number;
  hash: string;
  // True when the scrypt worked out here equals the stored hash.
  matches: boolean;
};

export const splitStored = (stored: string): string[] => stored.split('$');

function scryptOf(password: string, salt: Buffer, length: number, params: { N: number; r: number; p: number }): Promise<Buffer> {
  // Node refuses a memory use above `maxmem`; 2 * 128 * N * r bytes (plus a reserve) covers every parameter set the test accepts.
  const maxmem = 2 * 128 * params.N * params.r + 1024 * 1024;
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, length, { ...params, maxmem }, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

// A stored value that is not in the shape scrypt$N$r$p$salt$hash (six parts) returns `matches: false` and no numbers, so the test
// stops on its own assertion about the six parts first.
export async function checkStored(password: string, stored: string): Promise<StoredCheck> {
  const parts = splitStored(stored);
  if (parts.length !== 6) {
    return { parts, algorithm: parts[0] ?? '', N: Number.NaN, r: Number.NaN, p: Number.NaN, salt: '', saltBytes: 0, hashBytes: 0, hash: '', matches: false };
  }
  const [algorithm, n, r, p, salt, hash] = parts;
  const params = { N: Number(n), r: Number(r), p: Number(p) };
  const saltBytes = Buffer.from(salt, 'base64');
  const hashBytes = Buffer.from(hash, 'base64');
  if (algorithm !== 'scrypt' || saltBytes.length === 0 || hashBytes.length === 0) {
    return {
      parts,
      algorithm,
      ...params,
      salt,
      saltBytes: saltBytes.length,
      hashBytes: hashBytes.length,
      hash,
      matches: false,
    };
  }
  const worked = await scryptOf(password, saltBytes, hashBytes.length, params);
  return {
    parts,
    algorithm,
    ...params,
    salt,
    saltBytes: saltBytes.length,
    hashBytes: hashBytes.length,
    hash,
    matches: worked.equals(hashBytes),
  };
}

// The simple digests of a password (SHA-256, SHA-1, MD5), as hex and as base64: none of them may be the stored value or its hash.
export function simpleDigestsOf(password: string): string[] {
  return ['sha256', 'sha1', 'md5'].flatMap((algorithm) => {
    const digest = createHash(algorithm).update(password).digest();
    return [digest.toString('hex'), digest.toString('base64')];
  });
}

// The forms in which a password could be hidden in a stored value: as text, as hex, as base64 and as base64url of its UTF-8 bytes.
export function formsOf(password: string): { label: string; value: string }[] {
  const bytes = Buffer.from(password, 'utf8');
  return [
    { label: 'text', value: password },
    { label: 'hex', value: bytes.toString('hex') },
    { label: 'base64', value: bytes.toString('base64') },
    { label: 'base64url', value: bytes.toString('base64url') },
  ];
}
