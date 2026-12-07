import { run } from 'node:test';
import { spec } from 'node:test/reporters';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { applyTestDatabaseEnv } from './helpers/test-env.ts';

/**
 * Test harness. Refuses to run unless a dedicated test database is configured
 * (audit N-2: the suite used to load `.env` and write to the live database).
 */
const db = applyTestDatabaseEnv();
process.env.ALLOW_STATIC_PROMO_FALLBACK = 'true';

console.log('🚀 Running E-Learning Platform Test Harness...');
console.log(`   Test database host: ${db.host}`);

const testsDir = path.join(process.cwd(), 'tests');
const testFiles = readdirSync(testsDir)
  .filter((f) => f.endsWith('.test.ts'))
  .sort()
  .map((f) => path.join(testsDir, f));

run({ files: testFiles })
  .on('test:fail', () => {
    process.exitCode = 1;
  })
  .compose(spec)
  .pipe(process.stdout);
