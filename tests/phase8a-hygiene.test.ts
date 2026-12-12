/**
 * Plan 8 part A regression tests: N-27 (readiness probe is internal), N-29 (constant-time metrics
 * token, no email in alerts), L-1 (email preview has no personal data, admin-only in production),
 * L-2 (dead Stripe routes removed), N-30 (scratch/ untracked).
 */
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { existsSync, readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { emailFingerprint, hasValidMetricsToken, safeEqual } from '../lib/security/internal-auth.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const headers = (auth?: string) => ({ get: (n: string) => (n.toLowerCase() === 'authorization' ? auth ?? null : null) });
const TOKEN = 'x'.repeat(40);

describe('N-27 / N-29: internal diagnostics', () => {
  test('metrics token: exact match only, 32+ characters, Bearer scheme', () => {
    assert.strictEqual(hasValidMetricsToken(headers(`Bearer ${TOKEN}`), TOKEN), true);
    assert.strictEqual(hasValidMetricsToken(headers(`Bearer ${TOKEN}y`), TOKEN), false);
    assert.strictEqual(hasValidMetricsToken(headers(TOKEN), TOKEN), false, 'needs Bearer');
    assert.strictEqual(hasValidMetricsToken(headers(), TOKEN), false);
    assert.strictEqual(hasValidMetricsToken(headers('Bearer short'), 'short'), false, 'short tokens never valid');
    assert.strictEqual(hasValidMetricsToken(headers('Bearer '), undefined), false);
  });

  test('comparison is constant-time (hash + timingSafeEqual), never ===', () => {
    assert.strictEqual(safeEqual('abc', 'abc'), true);
    assert.strictEqual(safeEqual('abc', 'abd'), false);
    assert.strictEqual(safeEqual('abc', 'abcd'), false);
    const metrics = read('app/api/db-metrics/route.ts');
    assert.ok(metrics.includes('hasValidMetricsToken(request.headers)'));
    assert.ok(!metrics.includes('bearerToken === metricsToken'));
  });

  test('readiness needs the token or an admin session; liveness stays public', () => {
    const src = read('app/api/health/route.ts');
    const readiness = src.slice(src.indexOf("if (probe === 'readiness')"));
    assert.ok(readiness.includes('if (!hasValidMetricsToken(request.headers) && !(await getAdminSession()))'));
    assert.ok(src.indexOf("probe === 'liveness'") < src.indexOf('if (!hasValidMetricsToken(request.headers)'), 'liveness answered before any token check');
  });

  test('unsubscribe alerts carry a fingerprint, not the address', () => {
    assert.strictEqual(emailFingerprint(' A@Example.com '), emailFingerprint('a@example.com'));
    assert.match(emailFingerprint('a@example.com'), /^[0-9a-f]{12}$/);
    const src = read('app/api/unsubscribe/route.ts');
    assert.ok(!src.includes('Invalid token received for ${email}'));
    assert.ok(src.includes('emailFingerprint(email)'));
  });
});

describe('L-1: email preview', () => {
  test('sample data only, and admin-only in production', () => {
    const src = read('app/api/email-preview/route.ts');
    assert.ok(!/@gmail\.com/.test(src), 'no personal address');
    assert.ok(!src.includes('Yahye'), 'no personal name');
    assert.ok(src.includes("process.env.NODE_ENV === 'production' && !(await getAdminSession())"));
  });
});

describe('L-2 / N-30: dead code and leftovers', () => {
  test('the old Stripe checkout and webhook routes and helper are gone', () => {
    for (const f of ['app/api/checkout/session/route.ts', 'app/api/webhooks/stripe/route.ts', 'lib/stripe.ts']) {
      assert.ok(!existsSync(f), f);
    }
    assert.ok(!/"stripe"\s*:/.test(read('package.json')), 'stripe dependency removed');
  });

  test('scratch/ is not tracked', () => {
    assert.strictEqual(execSync('git ls-files scratch', { encoding: 'utf8' }).trim(), '');
    assert.ok(read('.gitignore').includes('scratch/'));
  });
});
