import { existsSync, readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { assertSafeTestDatabaseUrl, isBlockedTestDbHost } from '../../lib/test-db-guard.ts';

/**
 * Resolves the test database URL and refuses anything that could be the
 * application database (audit N-2). Loads `.env.test` only — never `.env`.
 * Exits the process with a clear message on failure.
 */
export function resolveTestDatabase(root = process.cwd()): { url: string; directUrl: string; host: string } {
  const envTestPath = path.join(root, '.env.test');
  if (existsSync(envTestPath)) process.loadEnvFile(envTestPath);

  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    fail(
      'TEST_DATABASE_URL is not set. Tests must run against a dedicated test database.\n' +
        '   Copy .env.test.example to .env.test and point it at a throwaway Postgres\n' +
        '   (local Postgres, or a separate Neon branch — never the app database).'
    );
  }

  const host = hostOf(url);
  if (!host) fail('TEST_DATABASE_URL is not a valid URL.');

  if (isBlockedTestDbHost(host)) {
    fail(`TEST_DATABASE_URL points at a blocked application database host (${host}).`);
  }

  if (appDatabaseHosts(root).includes(host)) {
    fail(
      `TEST_DATABASE_URL points at the same host as .env (${host}).\n` +
        '   Refusing to run against the application database.'
    );
  }

  return { url, directUrl: process.env.TEST_DIRECT_URL || url, host };
}

/**
 * Resolves the test database and points this process (and any child process
 * that inherits process.env) at it, with NODE_ENV=test so the Prisma guard in
 * lib/test-db-guard.ts is active. Shared by `pnpm test` and `pnpm test:db:prepare`.
 */
export function applyTestDatabaseEnv(root = process.cwd()) {
  const db = resolveTestDatabase(root);
  (process.env as Record<string, string>).NODE_ENV = 'test';
  process.env.TEST_DATABASE_URL = db.url;
  process.env.DATABASE_URL = db.url;
  process.env.DIRECT_URL = db.directUrl;
  // Prisma loads the project's .env for any variable that is not set yet, which would hand the
  // tests the production Redis (rate limits). Empty values are never overridden by that loader.
  process.env.UPSTASH_REDIS_REST_URL = '';
  process.env.UPSTASH_REDIS_REST_TOKEN = '';
  // Plan 7 (M-6): unsubscribe links need their own secret; a random one per test run.
  process.env.UNSUBSCRIBE_SECRET ||= randomBytes(32).toString('hex');
  try {
    assertSafeTestDatabaseUrl(process.env.DATABASE_URL);
    if (isBlockedTestDbHost(hostOf(db.directUrl) ?? '')) throw new Error('TEST_DIRECT_URL points at a blocked host.');
  } catch (err) {
    fail((err as Error).message);
  }
  return db;
}

function fail(message: string): never {
  console.error(`\n❌ ${message}\n`);
  process.exit(1);
}

function hostOf(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).host.toLowerCase();
  } catch {
    return null;
  }
}

/** Hosts of DATABASE_URL/DIRECT_URL in `.env`, read without loading it into process.env. */
function appDatabaseHosts(root: string): string[] {
  const dotEnv = path.join(root, '.env');
  if (!existsSync(dotEnv)) return [];
  const hosts: string[] = [];
  for (const line of readFileSync(dotEnv, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*(DATABASE_URL|DIRECT_URL)\s*=\s*["']?([^"'\s]+)/);
    const host = m ? hostOf(m[2]) : null;
    if (host) hosts.push(host);
  }
  return hosts;
}
