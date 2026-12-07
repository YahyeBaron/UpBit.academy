import bcrypt from 'bcrypt';
import crypto from 'crypto';

/** One bcrypt cost for every admin hash, so login timing does not reveal which usernames exist (audit N-6). */
export const ADMIN_BCRYPT_COST = 12;
export const ADMIN_PASSWORD_MIN_LENGTH = 16;

export function hashAdminPassword(password: string): Promise<string> {
  return bcrypt.hash(password, ADMIN_BCRYPT_COST);
}

/**
 * Reads ADMIN_PASSWORD for the admin bootstrap scripts (audit N-5).
 * There is deliberately no default: a missing or short password is an error.
 */
export function requireAdminPasswordFromEnv(env: NodeJS.ProcessEnv = process.env): string {
  const password = env.ADMIN_PASSWORD;
  if (!password) {
    throw new Error('ADMIN_PASSWORD is not set. Refusing to create an admin with a default password.');
  }
  if (password.length < ADMIN_PASSWORD_MIN_LENGTH) {
    throw new Error(`ADMIN_PASSWORD must be at least ${ADMIN_PASSWORD_MIN_LENGTH} characters.`);
  }
  return password;
}

/** True when a stored hash was made with a different cost and should be replaced after a successful login. */
export function adminHashNeedsRehash(hash: string): boolean {
  try {
    return bcrypt.getRounds(hash) !== ADMIN_BCRYPT_COST;
  } catch {
    return false;
  }
}

let dummyHash: Promise<string> | null = null;

/**
 * A real bcrypt hash of a random secret, at the same cost as real admin hashes.
 * Compared against when the username does not exist, so both paths take the same time.
 */
export function getDummyAdminHash(): Promise<string> {
  dummyHash ??= hashAdminPassword(crypto.randomBytes(32).toString('hex'));
  return dummyHash;
}
