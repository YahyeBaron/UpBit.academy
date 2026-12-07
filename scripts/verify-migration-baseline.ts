/**
 * End-to-end check of the migration history (audit L-3) on a FRESH, EMPTY database.
 *
 * Usage: set BASELINE_TEST_DATABASE_URL in .env.test (a new, empty Neon branch), then
 *   pnpm tsx scripts/verify-migration-baseline.ts
 *
 * Steps (all against BASELINE_TEST_DATABASE_URL, except the read-only diff in 7):
 *   1. refuse unless the database is empty and not an application host
 *   2. prisma migrate deploy (all migrations, from empty)
 *   3. prisma migrate status: up to date
 *   4. migrate diff database -> schema.prisma: empty
 *   5. migrate deploy again: no-op
 *   6. seed + full test suite against it
 *   7. migrate diff (baseline + 20260808 + 20260903) -> LIVE: empty, i.e. those
 *      three describe the live schema exactly, so marking them applied on live is
 *      correct. Uses the fresh database as Prisma's shadow DB (it gets reset).
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { isBlockedTestDbHost } from '../lib/test-db-guard.ts';

const root = process.cwd();
if (existsSync(path.join(root, '.env.test'))) process.loadEnvFile(path.join(root, '.env.test'));

const SYNC_MIGRATION = '20261207000000_sync_schema_with_prisma';

function fail(msg: string): never {
  console.error(`\n❌ ${msg}\n`);
  process.exit(1);
}
const hostOf = (u: string) => {
  try {
    return new URL(u).host.toLowerCase();
  } catch {
    return '';
  }
};
function envFileValue(file: string, key: string): string | undefined {
  if (!existsSync(file)) return undefined;
  const line = readFileSync(file, 'utf8').split(/\r?\n/).find((l) => l.startsWith(`${key}=`));
  return line?.slice(key.length + 1).replace(/^"|"$/g, '');
}

const freshOrUndefined = process.env.BASELINE_TEST_DATABASE_URL;
if (!freshOrUndefined) fail('Set BASELINE_TEST_DATABASE_URL (a new, empty Neon branch) in .env.test.');
const fresh: string = freshOrUndefined;
const freshHost = hostOf(fresh);
const appHosts = ['DATABASE_URL', 'DIRECT_URL'].map((k) => hostOf(envFileValue(path.join(root, '.env'), k) ?? ''));
if (!freshHost || isBlockedTestDbHost(freshHost) || appHosts.includes(freshHost)) {
  fail(`BASELINE_TEST_DATABASE_URL host ${freshHost || '(invalid)'} is an application database host.`);
}
const liveOrUndefined = envFileValue(path.join(root, '.env'), 'DIRECT_URL');
if (!liveOrUndefined || !isBlockedTestDbHost(hostOf(liveOrUndefined))) fail('Could not read the live DIRECT_URL from .env for step 7.');
const liveUrl: string = liveOrUndefined;

const prismaCli = path.join(root, 'node_modules', 'prisma', 'build', 'index.js');
// node_modules/.bin on PATH so `prisma db seed` can find ts-node when not run via pnpm.
const binPath = `${path.join(root, 'node_modules', '.bin')}${path.delimiter}${process.env.PATH ?? ''}`;
const freshEnv = { ...process.env, PATH: binPath, Path: binPath, DATABASE_URL: fresh, DIRECT_URL: fresh };

function prisma(args: string[], env: NodeJS.ProcessEnv = freshEnv, capture = false) {
  const res = spawnSync(process.execPath, [prismaCli, ...args], {
    env,
    encoding: 'utf8',
    stdio: capture ? 'pipe' : 'inherit',
  });
  return { status: res.status ?? 1, out: `${res.stdout ?? ''}${res.stderr ?? ''}` };
}
const step = (n: number, label: string) => console.log(`\n── ${n}. ${label}`);

async function main() {
  step(1, `Fresh database ${freshHost} must be empty`);
  const client = new PrismaClient({ datasources: { db: { url: fresh } } });
  const tables = await client.$queryRawUnsafe<{ n: bigint }[]>(
    `SELECT count(*) AS n FROM information_schema.tables WHERE table_schema = 'public'`
  );
  await client.$disconnect();
  if (Number(tables[0].n) !== 0) fail(`Database is not empty (${tables[0].n} tables). Use a new branch.`);
  console.log('   ✔ empty');

  step(2, 'prisma migrate deploy (from empty)');
  if (prisma(['migrate', 'deploy']).status !== 0) fail('migrate deploy failed');

  step(3, 'prisma migrate status');
  const status = prisma(['migrate', 'status'], freshEnv, true);
  if (status.status !== 0 || !/up to date/i.test(status.out)) fail(`migrate status not clean:\n${status.out}`);
  console.log('   ✔ up to date');

  step(4, 'migrate diff database -> schema.prisma must be empty');
  const d4 = prisma(['migrate', 'diff', '--from-url', fresh, '--to-schema-datamodel', 'prisma/schema.prisma', '--exit-code'], freshEnv, true);
  if (d4.status !== 0) fail(`schema drift after migrate deploy:\n${d4.out}`);
  console.log('   ✔ no difference');

  step(5, 'migrate deploy again is a no-op');
  const again = prisma(['migrate', 'deploy'], freshEnv, true);
  if (again.status !== 0 || !/No pending migrations/i.test(again.out)) fail(`second deploy not a no-op:\n${again.out}`);
  console.log('   ✔ no pending migrations');

  step(6, 'seed + full test suite');
  if (prisma(['db', 'seed'], { ...freshEnv, NODE_ENV: 'test', TEST_DATABASE_URL: fresh }).status !== 0) fail('seed failed');
  // The fresh DB may share a host with TEST_DATABASE_URL, so prove by content that the seed landed here.
  const check = new PrismaClient({ datasources: { db: { url: fresh } } });
  const seededCourses = await check.course.count();
  await check.$disconnect();
  if (seededCourses === 0) fail('seed did not write to the fresh database');
  console.log(`   ✔ seeded (${seededCourses} courses)`);
  // TEST_DATABASE_URL in the environment takes precedence over .env.test (process.loadEnvFile does not override).
  const tests = spawnSync(process.execPath, [path.join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs'), 'tests/run-tests.ts'], {
    env: { ...process.env, TEST_DATABASE_URL: fresh, TEST_DIRECT_URL: fresh },
    encoding: 'utf8',
  });
  const summary = `${tests.stdout}`.split(/\r?\n/).filter((l) => /^ℹ (tests|pass|fail)|Test database host/.test(l));
  console.log(summary.map((l) => `   ${l}`).join('\n'));
  if (tests.status !== 0 || !summary.some((l) => l.includes(freshHost))) fail('test suite failed or ran against another host');

  step(7, `(all migrations except ${SYNC_MIGRATION}) -> LIVE must be empty (read-only on live; resets the fresh DB)`);
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'migrations-'));
  try {
    const src = path.join(root, 'prisma', 'migrations');
    for (const entry of readdirSync(src)) {
      if (entry !== SYNC_MIGRATION) cpSync(path.join(src, entry), path.join(tmp, entry), { recursive: true });
    }
    const d7 = prisma(
      ['migrate', 'diff', '--from-migrations', tmp, '--to-url', liveUrl, '--shadow-database-url', fresh, '--exit-code'],
      freshEnv,
      true
    );
    if (d7.status !== 0) fail(`baseline + existing migrations do not match live:\n${d7.out.replace(/\/\/[^@\s]*@/g, '//***@')}`);
    console.log('   ✔ baseline + 20260808 + 20260903 == live schema');
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }

  console.log('\n✅ Migration history verified end to end.');
}

main().catch((e) => fail((e as Error).message.replace(/\/\/[^@\s]*@/g, '//***@')));
