/**
 * Creates the schema and seed data in the TEST database only.
 * Usage: pnpm test:db:prepare
 *
 * Applies exactly the same guard as `pnpm test` (applyTestDatabaseEnv), and the
 * child processes run with NODE_ENV=test, so prisma/seed.ts re-checks the URL
 * with lib/test-db-guard.ts before writing anything.
 *
 * Uses `prisma db push` (not `migrate deploy`) because the migration history
 * does not yet cover the full schema (audit L-3).
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { applyTestDatabaseEnv } from '../tests/helpers/test-env.ts';

const db = applyTestDatabaseEnv();
console.log(`Preparing test database on ${db.host} ...`);

const prismaCli = path.join(process.cwd(), 'node_modules', 'prisma', 'build', 'index.js');

for (const args of [
  ['db', 'push', '--skip-generate', '--accept-data-loss'],
  ['db', 'seed'],
]) {
  const res = spawnSync(process.execPath, [prismaCli, ...args], { stdio: 'inherit', env: process.env });
  if (res.status !== 0) process.exit(res.status ?? 1);
}

console.log('✅ Test database ready.');
