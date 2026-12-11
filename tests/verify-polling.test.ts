/**
 * Plan 4.4 regression tests (audit N-23): the checkout verify page treats in-between gateway
 * statuses as pending, re-checks automatically with backoff for about 3 minutes, and sends the
 * order ID under the right parameter. The server reports undecided gateway statuses as pending.
 */
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { prisma } from '../lib/prisma.ts';
import {
  classifyVerifyResponse,
  nextPollDelayMs,
  verifyRequestBody,
  POLL_BUDGET_MS,
  POLL_MAX_DELAY_MS,
} from '../lib/payments/verify-polling.ts';
import { verifySifaloOrderForUser } from '../lib/payments/sifalo-verify.ts';
import { generateOrderId } from '../lib/payments/sifalo.ts';
import { testUserPool } from './helpers/fixtures.ts';

const tag = randomUUID().slice(0, 8);
const COURSE = `test-n23-${tag}`;
const users = testUserPool('n23');

before(async () => {
  await prisma.course.create({
    data: {
      slug: COURSE, title: `N-23 ${tag}`, tagline: 't', category: 'frontend', image: '/assets/w-rc.jpg',
      description: 't', longDescription: 't', instructorId: 'yahye', duration: '1h', level: 'Beginner',
      price: '19.00', originalPrice: '19.00', lastUpdated: '2026', isPublished: true, isDeleted: false,
    },
  });
});

after(async () => {
  await users.cleanup();
  await prisma.course.deleteMany({ where: { slug: COURSE } });
});

describe('N-23: reading a VERIFY answer', () => {
  test('in-between statuses are pending, not failures', () => {
    for (const status of ['pending', 'processing', 'PROCESSING', 'initiated', 'in_progress', 'waiting', 'queued']) {
      assert.strictEqual(classifyVerifyResponse(200, { success: false, status }), 'pending', status);
    }
  });

  test('rate limits, server and network errors keep checking', () => {
    assert.strictEqual(classifyVerifyResponse(429, { success: false, error: 'Rate limit exceeded.' }), 'pending');
    assert.strictEqual(classifyVerifyResponse(500, { success: false }), 'pending');
    assert.strictEqual(classifyVerifyResponse(0, null), 'pending');
  });

  test('success, paid-not-enrolled and definite failures', () => {
    assert.strictEqual(classifyVerifyResponse(200, { success: true, status: 'COMPLETED' }), 'success');
    assert.strictEqual(classifyVerifyResponse(202, { success: true, status: 'PAID_NOT_ENROLLED' }), 'received');
    assert.strictEqual(classifyVerifyResponse(400, { success: false, status: 'FAILED' }), 'failed');
    assert.strictEqual(classifyVerifyResponse(400, { success: false, status: 'mismatch' }), 'failed');
    assert.strictEqual(classifyVerifyResponse(404, { success: false, status: 'not_found' }), 'failed');
  });
});

describe('N-23: automatic re-checks', () => {
  test('backoff 2 s → 4 s → 8 s → 15 s → 30 s, stopping after about 3 minutes', () => {
    assert.deepStrictEqual([0, 1, 2, 3, 4, 5].map((a) => nextPollDelayMs(a, 0)), [2000, 4000, 8000, 15000, 30000, 30000]);
    let elapsed = 0;
    let checks = 0;
    for (let attempt = 0; ; attempt++) {
      const d = nextPollDelayMs(attempt, elapsed);
      if (d === null) break;
      assert.ok(d <= POLL_MAX_DELAY_MS);
      elapsed += d;
      checks++;
    }
    assert.ok(elapsed <= POLL_BUDGET_MS && elapsed > POLL_BUDGET_MS - POLL_MAX_DELAY_MS, String(elapsed));
    assert.ok(checks >= 8 && checks <= 12, String(checks));
  });

  test('the order ID is sent as orderId; sid only when the return URL had a real one', () => {
    assert.deepStrictEqual(verifyRequestBody({ orderId: 'ORDER-A', sid: '', courseSlug: 'c' }), { action: 'VERIFY', orderId: 'ORDER-A', courseSlug: 'c' });
    assert.deepStrictEqual(verifyRequestBody({ orderId: 'ORDER-A', sid: 'ORDER-A', courseSlug: '' }), { action: 'VERIFY', orderId: 'ORDER-A' });
    assert.deepStrictEqual(verifyRequestBody({ orderId: 'ORDER-A', sid: 'S123', courseSlug: '' }), { action: 'VERIFY', orderId: 'ORDER-A', sid: 'S123' });
  });

  test('the verify page uses these helpers and polls', () => {
    const src = readFileSync('app/checkout/verify/page.tsx', 'utf8');
    assert.ok(src.includes('classifyVerifyResponse(httpStatus, data)'));
    assert.ok(src.includes('nextPollDelayMs(pollAttemptRef.current'));
    assert.ok(src.includes('verifyRequestBody({ orderId, sid, courseSlug })'));
    assert.ok(!src.includes('sid: sid || orderId'), 'no longer sends the order ID as sid');
  });
});

describe('N-23: server answer', () => {
  test('an undecided gateway status is reported as pending and leaves the order open', async () => {
    const userId = await users.next();
    const id = generateOrderId();
    await prisma.checkoutOrder.create({
      data: { id, userId, courseId: COURSE, provider: 'ZAAD', providerRef: id, originalAmount: '19.00', finalAmount: '19.00', currency: 'USD', status: 'PENDING' },
    });
    const r = await verifySifaloOrderForUser({
      userId,
      orderId: id,
      verify: async () => ({ status: 'processing', order_id: id }),
    });
    assert.strictEqual(r.body.status, 'pending');
    assert.strictEqual(classifyVerifyResponse(r.httpStatus, r.body), 'pending');
    assert.strictEqual((await prisma.checkoutOrder.findUniqueOrThrow({ where: { id } })).status, 'PENDING');
  });
});
