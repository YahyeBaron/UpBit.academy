/**
 * Prevents the test suite from ever connecting to a real database (audit N-2).
 *
 * In NODE_ENV=test a Prisma client may only use TEST_DATABASE_URL, and that
 * URL may never point at a known application database host.
 */

/** Application database hosts that tests must never touch, whatever the config says. */
export const BLOCKED_TEST_DB_HOST_PREFIXES = ['ep-square-block-'];

export function isBlockedTestDbHost(host: string): boolean {
  const h = host.toLowerCase();
  return BLOCKED_TEST_DB_HOST_PREFIXES.some((prefix) => h.startsWith(prefix));
}

function hostOf(url: string): string | null {
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
}

export function assertSafeTestDatabaseUrl(url: string | undefined): void {
  if (process.env.NODE_ENV !== 'test') return;

  const testUrl = process.env.TEST_DATABASE_URL;
  if (!testUrl) {
    throw new Error(
      '[test-db-guard] NODE_ENV=test but TEST_DATABASE_URL is not set. ' +
        'Tests must run against a dedicated test database. See .env.test.example.'
    );
  }
  if (!url || url !== testUrl) {
    throw new Error(
      '[test-db-guard] DATABASE_URL does not match TEST_DATABASE_URL. ' +
        'Refusing to connect: tests must never touch a non-test database.'
    );
  }
  const host = hostOf(url);
  if (!host || isBlockedTestDbHost(host)) {
    throw new Error(`[test-db-guard] ${host ?? 'invalid URL'} is an application database host. Refusing to connect.`);
  }
}
