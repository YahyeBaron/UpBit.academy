/**
 * Plan 4.3 regression tests (audit N-12, M-1, M-3, M-5): promo codes cannot be guessed, the
 * client IP cannot be spoofed, limits do not fail open on payment routes, enrollment amounts
 * come from the server, and gateway URLs come from the site's own address.
 * Uses the in-memory limiter (never Redis) and a throwaway course on the test database.
 */
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { prisma } from '../lib/prisma.ts';
import { isRedisConfigured } from '../lib/redis.ts';
import { getClientIp } from '../lib/client-ip.ts';
import {
  checkRateLimitAsync,
  checkPromoRateLimit,
  isPromoLockedOut,
  recordInvalidPromoAttempt,
  PROMO_USER_LIMIT,
  PROMO_IP_LIMIT,
  PROMO_INVALID_LIMIT,
} from '../lib/rate-limit.ts';
import { createCheckoutQuoteAndOrder, PaymentError } from '../lib/payments/service.ts';
import { testUserPool } from './helpers/fixtures.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const headers = (h: Record<string, string>) => ({ get: (n: string) => h[n.toLowerCase()] ?? null });
const uid = () => `u-${randomUUID()}`;
const tag = randomUUID().slice(0, 8);
const COURSE = `test-n12-${tag}`;
const users = testUserPool('n12');

before(async () => {
  assert.strictEqual(isRedisConfigured, false, 'these tests must never use the real Redis');
  await prisma.course.create({
    data: {
      slug: COURSE, title: `N-12 ${tag}`, tagline: 't', category: 'frontend', image: '/assets/w-rc.jpg',
      description: 't', longDescription: 't', instructorId: 'yahye', duration: '1h', level: 'Beginner',
      price: '19.00', originalPrice: '19.00', lastUpdated: '2026', isPublished: true, isDeleted: false,
    },
  });
});

after(async () => {
  await users.cleanup();
  await prisma.course.deleteMany({ where: { slug: COURSE } });
});

describe('M-1: client IP from platform headers only', () => {
  test('production ignores a client-sent x-forwarded-for', () => {
    assert.strictEqual(getClientIp(headers({ 'x-forwarded-for': '6.6.6.6' }), true), 'unknown');
    assert.strictEqual(getClientIp(headers({ 'x-forwarded-for': '6.6.6.6', 'x-real-ip': '1.2.3.4' }), true), '1.2.3.4');
    assert.strictEqual(getClientIp(headers({ 'x-vercel-forwarded-for': '9.9.9.9, 10.0.0.1', 'x-real-ip': '1.2.3.4' }), true), '9.9.9.9');
  });

  test('local development may use x-forwarded-for', () => {
    assert.strictEqual(getClientIp(headers({ 'x-forwarded-for': '6.6.6.6, 7.7.7.7' }), false), '6.6.6.6');
    assert.strictEqual(getClientIp(headers({}), false), 'local');
  });

  test('no route reads x-forwarded-for directly', () => {
    for (const f of [
      'app/api/checkout/sifalo/route.ts',
      'app/api/checkout/validate-promo/route.ts',
      'app/api/admin/auth/login/route.ts',
      'app/api/subscribe/route.ts',
      'app/api/webhooks/mux/route.ts',
      'app/api/webhooks/sifalo/route.ts',
    ]) {
      assert.ok(!read(f).includes("'x-forwarded-for'"), f);
      assert.ok(read(f).includes('getClientIp(req.headers)'), f);
    }
  });

  test('payment and sign-in limits fail closed in production without Redis', async () => {
    const before = process.env.NODE_ENV;
    (process.env as Record<string, string>).NODE_ENV = 'production';
    try {
      assert.strictEqual((await checkRateLimitAsync(`x:${uid()}`, { limit: 5, windowMs: 1000 })).allowed, true);
      assert.strictEqual((await checkRateLimitAsync(`x:${uid()}`, { limit: 5, windowMs: 1000, failClosed: true })).allowed, false);
      assert.strictEqual(await isPromoLockedOut(uid()), true);
      assert.strictEqual((await checkPromoRateLimit('1.1.1.1', uid())).allowed, false);
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = before;
    }
    const src = read('lib/rate-limit.ts');
    for (const fn of ['checkCheckoutRateLimit', 'checkAuthRateLimit', 'checkAdminLoginRateLimit']) {
      const body = src.slice(src.indexOf(`export async function ${fn}`)).split('export async function')[1];
      assert.ok(body.includes('failClosed: true'), fn);
    }
  });
});

describe('N-12: promo codes cannot be guessed', () => {
  test('the limit is per student, whatever code is tried', async () => {
    const userId = uid();
    for (let i = 0; i < PROMO_USER_LIMIT; i++) {
      assert.strictEqual((await checkPromoRateLimit(`10.0.0.${i}`, userId)).allowed, true, `attempt ${i + 1}`);
    }
    assert.strictEqual((await checkPromoRateLimit('10.0.1.1', userId)).allowed, false, 'new IP, same student');
  });

  test('the limit is per IP across students', async () => {
    const ip = `ip-${randomUUID()}`;
    for (let i = 0; i < PROMO_IP_LIMIT; i++) {
      assert.strictEqual((await checkPromoRateLimit(ip, uid())).allowed, true);
    }
    assert.strictEqual((await checkPromoRateLimit(ip, uid())).allowed, false, 'new student, same IP');
  });

  test(`${PROMO_INVALID_LIMIT} invalid codes lock the student out`, async () => {
    const userId = uid();
    for (let i = 1; i < PROMO_INVALID_LIMIT; i++) {
      assert.deepStrictEqual(await recordInvalidPromoAttempt(userId), { lockedOut: false }, `invalid ${i}`);
    }
    assert.deepStrictEqual(await recordInvalidPromoAttempt(userId), { lockedOut: true });
    assert.strictEqual(await isPromoLockedOut(userId), true);
    assert.strictEqual((await checkPromoRateLimit('2.2.2.2', userId)).allowed, false);
  });

  test('an invalid code at checkout is reported as INVALID_PROMO and counted', async () => {
    const userId = await users.next();
    await assert.rejects(
      () => createCheckoutQuoteAndOrder({ userId, courseSlug: COURSE, promoCode: `NOPE${tag}` }),
      (err: Error) => err instanceof PaymentError && err.code === 'INVALID_PROMO'
    );
    const route = read('app/api/checkout/sifalo/route.ts');
    assert.ok(route.includes("if (err.code === 'INVALID_PROMO') await recordInvalidPromoAttempt(dbUser.id);"));
    assert.ok(read('app/api/checkout/validate-promo/route.ts').includes('recordInvalidPromoAttempt(dbUser.id)'));
    assert.ok(!/checkPromoRateLimit\([^)]*,[^)]*,/.test(route), 'the code is not part of the key');
  });
});

describe('Tests never reach the production Redis', () => {
  test('Redis is off under tests even when Prisma loaded the real .env', () => {
    assert.ok(read('lib/redis.ts').includes("const UNDER_TEST = process.env.NODE_ENV === 'test' || Boolean(process.env.TEST_DATABASE_URL);"));
    assert.ok(read('lib/redis.ts').includes('&& !UNDER_TEST'));
    const env = read('tests/helpers/test-env.ts');
    assert.ok(env.includes("process.env.UPSTASH_REDIS_REST_URL = '';") && env.includes("process.env.UPSTASH_REDIS_REST_TOKEN = '';"));
  });
});

describe('M-3 and M-5', () => {
  test('M-3: /api/enroll never takes the amount or reference from the request', () => {
    const post = read('app/api/enroll/route.ts').split('export async function POST')[1];
    assert.ok(!/body\??\.(amountPaid|transactionRef)|\{[^}]*amountPaid[^}]*\}\s*=\s*body/.test(post));
    assert.ok(post.includes('amountPaid: order.finalAmount'));
  });

  test('M-5: gateway return, cancel and callback URLs use the site address', () => {
    const src = read('app/api/checkout/sifalo/route.ts');
    assert.ok(!src.includes("headers.get('origin')"));
    assert.ok(src.includes("callback_url: absoluteUrl('/api/webhooks/sifalo')"));
    assert.ok(src.includes('const returnUrl = absoluteUrl('));
    assert.ok(src.includes('const cancelUrl = absoluteUrl('));
  });
});
