import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;
const DUMMY_SALT = '00000000000000000000000000000000';
const DUMMY_HASH = '00'.repeat(KEY_LENGTH);

/** Hashes a plaintext password with a random 16-byte salt using scrypt. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const derived = (await scrypt(password, salt, KEY_LENGTH)) as Buffer;
  return `${salt}:${derived.toString('hex')}`;
}

/**
 * Verifies a password against a stored `salt:hash` string in constant time.
 * Always executes scrypt even when no stored hash exists to prevent timing leaks.
 */
export async function verifyPassword(
  password: string,
  storedHash?: string | null,
): Promise<boolean> {
  const parts = storedHash?.split(':');
  const hasValidFormat = parts?.length === 2 && parts[0].length > 0 && parts[1].length > 0;
  const salt = hasValidFormat ? parts[0] : DUMMY_SALT;
  const expectedHex = hasValidFormat ? parts[1] : DUMMY_HASH;

  const derived = (await scrypt(password, salt, KEY_LENGTH)) as Buffer;
  const expected = Buffer.from(expectedHex, 'hex');

  if (!hasValidFormat || derived.length !== expected.length) {
    return false;
  }
  return timingSafeEqual(derived, expected);
}
