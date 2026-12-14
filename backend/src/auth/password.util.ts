import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const KEY_LENGTH = 64;
const SALT_LENGTH = 16;
const HASH_SCHEME = 'scrypt';

export function hashPassword(password: string): string {
  const salt = randomBytes(SALT_LENGTH);
  const derivedKey = scryptSync(password, salt, KEY_LENGTH);
  return `${HASH_SCHEME}$${salt.toString('hex')}$${derivedKey.toString('hex')}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [scheme, saltHex, keyHex] = storedHash.split('$');
  if (scheme !== HASH_SCHEME || !saltHex || !keyHex) {
    return false;
  }

  let salt: Buffer;
  let expectedKey: Buffer;
  try {
    salt = Buffer.from(saltHex, 'hex');
    expectedKey = Buffer.from(keyHex, 'hex');
  } catch {
    return false;
  }

  if (salt.length === 0 || expectedKey.length === 0) {
    return false;
  }

  const actualKey = scryptSync(password, salt, expectedKey.length);
  return (
    actualKey.length === expectedKey.length &&
    timingSafeEqual(actualKey, expectedKey)
  );
}
