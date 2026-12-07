/**
 * `pnpm build`: prisma generate + next build.
 *
 * A local build prerenders pages, which runs database queries. So that a local build never
 * touches the live database, local builds point DATABASE_URL and DIRECT_URL at
 * TEST_DATABASE_URL from .env.test, and refuse to run against the live host.
 *
 * Deploy builds (Vercel, CI, Docker) keep their own environment unchanged. They are detected
 * by VERCEL, CI or BUILD_USE_ENV_DB=1. Set BUILD_USE_ENV_DB=1 yourself only to build locally
 * against whatever .env says, on purpose.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

const LIVE_HOST = 'ep-square-block';

const deployBuild = Boolean(process.env.VERCEL || process.env.CI || process.env.BUILD_USE_ENV_DB === '1');
const env = { ...process.env };
const host = (u) => {
  try {
    return new URL(u).hostname;
  } catch {
    return '(unparseable URL)';
  }
};

if (deployBuild) {
  console.log('[build] Deploy build: using the environment as given.');
} else {
  if (!existsSync('.env.test')) {
    console.error('[build] Local build: .env.test with TEST_DATABASE_URL is required, so the build does not query the live database.');
    console.error('[build] To build against .env on purpose, set BUILD_USE_ENV_DB=1.');
    process.exit(1);
  }
  const testUrl = parseEnv(readFileSync('.env.test', 'utf8')).TEST_DATABASE_URL;
  if (!testUrl) {
    console.error('[build] Local build: TEST_DATABASE_URL is missing from .env.test.');
    process.exit(1);
  }
  if (host(testUrl).includes(LIVE_HOST)) {
    console.error(`[build] TEST_DATABASE_URL points at the live database (${host(testUrl)}). Refusing.`);
    process.exit(1);
  }
  env.DATABASE_URL = testUrl;
  env.DIRECT_URL = testUrl;
  console.log(`[build] Local build: using the test database (${host(testUrl)}).`);
}

for (const [cmd, args] of [
  ['prisma', ['generate']],
  ['next', ['build']],
]) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', env, shell: process.platform === 'win32' });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
