import { PrismaClient } from '@prisma/client';
import { queryTimingExtension } from './db-timing.ts';
import { dbTelemetry } from './db-telemetry.ts';
import { assertSafeTestDatabaseUrl } from './test-db-guard.ts';

const globalForPrisma = globalThis as unknown as {
  prisma: ReturnType<typeof buildPrismaClient> | undefined;
};

/**
 * Builds a Prisma client tuned for Neon serverless + PgBouncer.
 *
 * Key settings for Neon pooler endpoints (ep-*-pooler.*):
 *  - connection_limit=1   → each serverless instance uses ONE connection;
 *                           PgBouncer multiplexes across many callers. Neon
 *                           docs explicitly recommend this for serverless.
 *  - pool_timeout=10      → fail fast (10 s) instead of hanging 30 s.
 *  - connect_timeout=15   → TCP handshake budget.
 *  - pgbouncer=true       → disables Prisma's own prepared statements (required
 *                           for transaction-mode pooling).
 */
function buildPrismaClient() {
  assertSafeTestDatabaseUrl(process.env.DATABASE_URL);
  let url = process.env.DATABASE_URL || '';

  if (url) {
    const sep = (u: string) => (u.includes('?') ? '&' : '?');

    // Ensure pgbouncer=true is present for pooler endpoints
    if (url.includes('-pooler') && !url.includes('pgbouncer=true')) {
      url += sep(url) + 'pgbouncer=true';
    }

    // Set a sane connection_limit: 1 per serverless instance
    if (!url.includes('connection_limit')) {
      url += sep(url) + 'connection_limit=1';
    } else {
      url = url.replace(/connection_limit=\d+/, 'connection_limit=1');
    }

    // Fail fast on pool exhaustion — 10 s instead of 30 s
    if (!url.includes('pool_timeout')) {
      url += sep(url) + 'pool_timeout=10';
    } else {
      url = url.replace(/pool_timeout=\d+/, 'pool_timeout=10');
    }

    // TCP connect budget
    if (!url.includes('connect_timeout')) {
      url += sep(url) + 'connect_timeout=15';
    } else {
      url = url.replace(/connect_timeout=\d+/, 'connect_timeout=15');
    }
  }

  const base = new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
    datasources: {
      db: { url },
    },
  });

  // Attach query timing extension for >200 ms slow query detection & p50/p95/p99 telemetry
  return base.$extends(queryTimingExtension);
}

export const prisma = globalForPrisma.prisma ?? buildPrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

/**
 * Retry wrapper for Prisma DB operations that may fail due to:
 *  - Neon serverless idle-timeout closures (P1001, P1002)
 *  - PgBouncer pool exhaustion on bursts (P2024)
 *  - Generic "Closed" connection errors
 */
export async function withDbRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  try {
    return await fn();
  } catch (err: any) {
    const isRetryable =
      err?.message?.includes('Closed') ||
      err?.message?.includes('kind: Closed') ||
      err?.message?.includes('connection pool') ||
      err?.message?.includes('Timed out fetching') ||
      err?.code === 'P1001' ||
      err?.code === 'P1002' ||
      err?.code === 'P2024';

    if (retries > 0 && isRetryable) {
      dbTelemetry.recordColdStart();
      const backoffMs = retries === 2 ? 200 : 500; // 200 ms first retry, 500 ms second
      console.warn(
        `[Prisma Retry] DB error (${err?.code || 'Closed'}). Retrying in ${backoffMs} ms (${retries} left)…`
      );
      await new Promise((r) => setTimeout(r, backoffMs));
      return withDbRetry(fn, retries - 1);
    }
    throw err;
  }
}

export default prisma;
