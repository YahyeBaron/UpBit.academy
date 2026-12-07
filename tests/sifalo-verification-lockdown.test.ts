/**
 * Plan 4.1 regression tests: Sifalo verification lockdown (C-2, N-13, M-4, M-7).
 * Runs against the test database with a throwaway course and users and a fake gateway.
 */
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { prisma } from '../lib/prisma.ts';
import { PAYMENT_STATUS } from '../lib/payments/domain.ts';
import { createCheckoutQuoteAndOrder, finalizeSuccessfulPayment, handlePaymentFailure, PaymentError } from '../lib/payments/service.ts';
import { verifySifaloOrderForUser } from '../lib/payments/sifalo-verify.ts';
import {
  ORDER_ID_PATTERN,
  checkGatewayAmount,
  generateOrderId,
  isGatewayExplicitFailure,
  isGatewayPending,
  validateSifaloAccount,
} from '../lib/payments/sifalo.ts';
import { testUserPool } from './helpers/fixtures.ts';

const users = testUserPool('sifalo41');
const COURSE = `test-sifalo41-${randomUUID().slice(0, 8)}`;
const PRICE = '29.00';
const refs = new Set<string>(); // PaymentEvent transactionRefs to clean up

async function pendingOrder(userId: string, createdAt?: Date) {
  const id = generateOrderId();
  refs.add(id);
  await prisma.checkoutOrder.create({
    data: {
      id,
      userId,
      courseId: COURSE,
      provider: 'SIFALO_PAY',
      providerRef: id,
      originalAmount: PRICE,
      finalAmount: PRICE,
      currency: 'USD',
      status: PAYMENT_STATUS.PENDING,
      ...(createdAt ? { createdAt } : {}),
    },
  });
  return id;
}

/** A fake Sifalo verify endpoint that records what it was asked. */
function gateway(response: (body: Record<string, string>) => any) {
  const calls: Record<string, string>[] = [];
  const verify = async (body: Record<string, string>) => {
    calls.push(body);
    const r = response(body);
    if (r && typeof r.sid === 'string') refs.add(r.sid);
    return r;
  };
  return { calls, verify };
}
const paid = (over: Record<string, unknown> = {}) => (body: Record<string, string>) => ({
  status: 'success',
  code: 601,
  sid: `SID_${randomUUID().slice(0, 10)}`,
  amount: '29',
  currency: 'USD',
  order_id: body.order_id,
  payment_type: 'waafi',
  ...over,
});
const statusOf = async (id: string) => (await prisma.checkoutOrder.findUnique({ where: { id } }))?.status;

before(async () => {
  await prisma.course.create({
    data: {
      slug: COURSE,
      title: 'Sifalo 4.1 test course',
      tagline: 'test',
      category: 'frontend',
      image: '/assets/w-rc.jpg',
      description: 'test',
      longDescription: 'test',
      instructorId: 'yahye',
      duration: '1h',
      level: 'Beginner',
      price: PRICE,
      originalPrice: PRICE,
      lastUpdated: '2026',
    },
  });
});

after(async () => {
  await users.cleanup(); // cascades orders, enrollments, promo usages
  await prisma.paymentEvent.deleteMany({ where: { transactionRef: { in: [...refs] } } });
  await prisma.course.deleteMany({ where: { slug: COURSE } });
});

describe('C-2: verification is scoped to the signed-in user', () => {
  test("C-2: another user's order returns 404, the gateway is not called and the order is unchanged", async () => {
    const owner = await users.next();
    const attacker = await users.next();
    const orderId = await pendingOrder(owner);
    const gw = gateway(paid());

    const res = await verifySifaloOrderForUser({ userId: attacker, orderId, verify: gw.verify });

    assert.strictEqual(res.httpStatus, 404);
    assert.strictEqual(res.body.success, false);
    assert.strictEqual(gw.calls.length, 0);
    assert.strictEqual(await statusOf(orderId), PAYMENT_STATUS.PENDING);
  });

  test('C-2: a user with a completed order gets 404, not success, for an unknown order ID (no OR [{}] match)', async () => {
    const user = await users.next();
    const done = await pendingOrder(user);
    await prisma.checkoutOrder.update({ where: { id: done }, data: { status: PAYMENT_STATUS.COMPLETED } });
    const gw = gateway(paid());

    const res = await verifySifaloOrderForUser({ userId: user, orderId: 'ORDER-DOES-NOT-EXIST', sid: 'SID_random', verify: gw.verify });

    assert.strictEqual(res.httpStatus, 404);
    assert.strictEqual(res.body.success, false);
    assert.strictEqual(gw.calls.length, 0);
  });

  test('C-2: a sid without an order ID is rejected', async () => {
    const user = await users.next();
    const gw = gateway(paid());
    const res = await verifySifaloOrderForUser({ userId: user, orderId: undefined, sid: 'SID_only', verify: gw.verify });
    assert.strictEqual(res.httpStatus, 400);
    assert.strictEqual(res.body.code, 'ORDER_ID_REQUIRED');
    assert.strictEqual(gw.calls.length, 0);
  });

  test("C-2: a gateway failure cannot mark another user's order FAILED", async () => {
    const owner = await users.next();
    const attacker = await users.next();
    const orderId = await pendingOrder(owner);

    const viaVerify = await verifySifaloOrderForUser({
      userId: attacker,
      orderId,
      verify: gateway(() => ({ status: 'failed', code: 604 })).verify,
    });
    const direct = await handlePaymentFailure({ orderId, userId: attacker, reason: 'attack' });

    assert.strictEqual(viaVerify.httpStatus, 404);
    assert.strictEqual(direct.success, false);
    assert.strictEqual(await statusOf(orderId), PAYMENT_STATUS.PENDING);
  });

  test('C-2: the owner’s explicit gateway failure still marks their own order FAILED', async () => {
    const user = await users.next();
    const orderId = await pendingOrder(user);
    const res = await verifySifaloOrderForUser({ userId: user, orderId, verify: gateway(() => ({ status: 'failed', code: 604 })).verify });
    assert.strictEqual(res.httpStatus, 400);
    assert.strictEqual(await statusOf(orderId), PAYMENT_STATUS.FAILED);
  });
});

describe('N-13: VERIFY confirms exactly the requested order, with matching amount and currency', () => {
  test("N-13: verifies the order in the request, not the user's newest order for the same course", async () => {
    const user = await users.next();
    const older = await pendingOrder(user, new Date(Date.now() - 60_000));
    const newer = await pendingOrder(user);
    const gw = gateway(paid());

    const res = await verifySifaloOrderForUser({ userId: user, orderId: older, verify: gw.verify });

    assert.strictEqual(res.httpStatus, 200);
    assert.strictEqual(gw.calls[0].order_id, older);
    assert.strictEqual(await statusOf(older), PAYMENT_STATUS.COMPLETED);
    assert.strictEqual(await statusOf(newer), PAYMENT_STATUS.PENDING);
  });

  test('N-13: finalizeSuccessfulPayment filters by order and user', async () => {
    const owner = await users.next();
    const other = await users.next();
    const orderId = await pendingOrder(owner);

    await assert.rejects(
      finalizeSuccessfulPayment({ orderId, userId: other, provider: 'SIFALO', payment: { kind: 'gateway', amount: '29', currency: 'USD' } }),
      (e: unknown) => e instanceof PaymentError && e.statusCode === 404
    );
    // A providerRef is not an order ID: no fallback lookup.
    await assert.rejects(
      finalizeSuccessfulPayment({ orderId: 'SID_whatever', userId: owner, providerRef: orderId, provider: 'SIFALO', payment: { kind: 'gateway', amount: '29', currency: 'USD' } }),
      (e: unknown) => e instanceof PaymentError && e.statusCode === 404
    );
    assert.strictEqual(await statusOf(orderId), PAYMENT_STATUS.PENDING);
  });

  for (const [label, over] of [
    ['missing amount', { amount: undefined }],
    ['wrong amount', { amount: '1' }],
    ['amount with extra precision', { amount: '29.001' }],
    ['missing currency', { currency: undefined }],
    ['wrong currency', { currency: 'SOS' }],
    ['gateway names another order', { order_id: 'ORDER-SOMEONE-ELSE' }],
  ] as const) {
    test(`N-13: gateway success with ${label} is rejected and the order stays PENDING`, async () => {
      const user = await users.next();
      const orderId = await pendingOrder(user);
      const res = await verifySifaloOrderForUser({ userId: user, orderId, verify: gateway(paid(over)).verify });
      assert.strictEqual(res.httpStatus, 400);
      assert.strictEqual(res.body.code, 'GATEWAY_MISMATCH');
      assert.strictEqual(await statusOf(orderId), PAYMENT_STATUS.PENDING);
      assert.strictEqual(await prisma.enrollment.count({ where: { userId: user, courseId: COURSE } }), 0);
    });
  }

  test('N-13: the same gateway sid cannot complete a second order (409)', async () => {
    const user = await users.next();
    const first = await pendingOrder(user);
    const second = await pendingOrder(user);
    const sid = `SID_${randomUUID().slice(0, 10)}`;
    refs.add(sid);

    const ok = await verifySifaloOrderForUser({ userId: user, orderId: first, sid, verify: gateway(paid({ sid })).verify });
    const reuse = await verifySifaloOrderForUser({ userId: user, orderId: second, sid, verify: gateway(paid({ sid })).verify });

    assert.strictEqual(ok.httpStatus, 200);
    assert.strictEqual(reuse.httpStatus, 409);
    assert.strictEqual(await statusOf(second), PAYMENT_STATUS.PENDING);
  });

  test('N-13: a matching gateway response completes the order and enrollment; a repeat is idempotent', async () => {
    const user = await users.next();
    const orderId = await pendingOrder(user);

    const first = await verifySifaloOrderForUser({ userId: user, orderId, verify: gateway(paid({ amount: 29 })).verify });
    const again = await verifySifaloOrderForUser({ userId: user, orderId, verify: gateway(paid()).verify });

    assert.strictEqual(first.httpStatus, 200);
    assert.strictEqual(first.newlyCompleted, true);
    assert.strictEqual(again.httpStatus, 200);
    assert.strictEqual(again.newlyCompleted, false);
    assert.strictEqual(await statusOf(orderId), PAYMENT_STATUS.COMPLETED);
    const enrollment = await prisma.enrollment.findUnique({ where: { userId_courseId: { userId: user, courseId: COURSE } } });
    assert.strictEqual(enrollment?.paymentStatus, PAYMENT_STATUS.COMPLETED);
    assert.strictEqual(enrollment?.orderId, orderId);
  });

  test('N-13: checkGatewayAmount compares exact decimals and requires both fields', () => {
    const order = { finalAmount: '29.00', currency: 'USD' };
    assert.deepStrictEqual(checkGatewayAmount(order, '29', 'usd'), { ok: true });
    assert.deepStrictEqual(checkGatewayAmount(order, 29, 'USD'), { ok: true });
    assert.deepStrictEqual(checkGatewayAmount(order, '29.000', 'USD'), { ok: true });
    for (const amount of [undefined, null, '', 'abc', -29, Number.NaN, '29.01', 28.999]) {
      assert.strictEqual(checkGatewayAmount(order, amount, 'USD').ok, false, String(amount));
    }
    for (const currency of [undefined, null, '', 'SOS', 1]) {
      assert.strictEqual(checkGatewayAmount(order, '29', currency).ok, false, String(currency));
    }
  });
});

describe('M-4: order IDs are random', () => {
  test('M-4: generateOrderId is ORDER- + 12 base32 characters (18 total, like the old IDs) and does not repeat', () => {
    const ids = Array.from({ length: 20000 }, () => generateOrderId());
    assert.strictEqual(new Set(ids).size, ids.length);
    for (const id of ids) {
      assert.match(id, ORDER_ID_PATTERN);
      assert.strictEqual(id.length, 'ORDER-MXCXSUB3-131'.length);
    }
    // Every base32 character appears at roughly the expected rate (no bias towards a subset).
    const counts = new Map<string, number>();
    for (const id of ids) for (const c of id.slice(6)) counts.set(c, (counts.get(c) ?? 0) + 1);
    assert.strictEqual(counts.size, 32);
    const expected = (ids.length * 12) / 32;
    for (const [c, n] of counts) assert.ok(Math.abs(n - expected) < expected * 0.1, `${c}: ${n} vs ~${expected}`);
  });

  test('M-4: order IDs come from crypto randomness, not Math.random or the clock', () => {
    const src = readFileSync('lib/payments/sifalo.ts', 'utf8');
    assert.ok(src.includes("import { randomBytes } from 'node:crypto'"));
    assert.ok(!src.includes('Math.random'));
    assert.ok(!src.includes('Date.now'));
  });

  test('M-4: createCheckoutQuoteAndOrder stores a random order ID', async () => {
    const user = await users.next();
    const quote = await createCheckoutQuoteAndOrder({ userId: user, courseSlug: COURSE });
    refs.add(quote.orderId);
    assert.match(quote.orderId, ORDER_ID_PATTERN);
    assert.strictEqual(await statusOf(quote.orderId), PAYMENT_STATUS.PENDING);
  });

  test('M-4: no time-based Math.random order IDs remain in the payment service', () => {
    const src = readFileSync('lib/payments/service.ts', 'utf8');
    assert.ok(!/ORDER-\$\{Date\.now/.test(src));
    assert.ok(!src.includes('Math.random'));
  });
});

describe('M-7: the payer wallet number is required', () => {
  test('M-7: validateSifaloAccount rejects missing or malformed numbers', () => {
    for (const bad of [undefined, null, '', '   ', 'abc', '63-12x', '12345', '1234567890123']) {
      assert.strictEqual(validateSifaloAccount(bad).ok, false, String(bad));
    }
  });

  test('M-7: validateSifaloAccount normalizes the country code and leading zero', () => {
    assert.deepStrictEqual(validateSifaloAccount('+252 63 123 4567'), { ok: true, account: '631234567' });
    assert.deepStrictEqual(validateSifaloAccount('0631234567'), { ok: true, account: '631234567' });
  });

  test('M-7: the checkout route has no placeholder account', () => {
    const src = readFileSync('app/api/checkout/sifalo/route.ts', 'utf8');
    assert.ok(!src.includes('630000000'));
    assert.ok(src.includes('account: accountCheck.account'));
  });
});

describe('Pending is not a failure (Sifalo 603, found in live testing 2026-12-07)', () => {
  // Real response shapes seen on live: 603 while the wallet prompt is open, 600 after a cancel, 604 no balance.
  const pending = (body: Record<string, string>) => ({ status: 'pending', code: 603, response: 'Transaction is pending', order_id: body.order_id, amount: '29', currency: 'USD' });
  const cancelled = (body: Record<string, string>) => ({ status: 'failed', code: 600, response: 'payment authorization failed', order_id: body.order_id });
  const noBalance = (body: Record<string, string>) => ({ status: 'failed', code: 604, response: 'Insufficient Balance', order_id: body.order_id });

  test('603 / status pending is classified as pending, never as an explicit failure', () => {
    for (const r of [{ code: 603 }, { code: '603' }, { status: 'pending' }, { status: 'Pending', code: 603, response: 'Transaction is pending' }]) {
      assert.strictEqual(isGatewayPending(r), true, JSON.stringify(r));
      assert.strictEqual(isGatewayExplicitFailure(r), false, JSON.stringify(r));
    }
    for (const r of [{ status: 'failed', code: 600 }, { code: 604 }, { status: 'cancelled' }]) {
      assert.strictEqual(isGatewayPending(r), false, JSON.stringify(r));
      assert.strictEqual(isGatewayExplicitFailure(r), true, JSON.stringify(r));
    }
    assert.strictEqual(isGatewayPending({ status: 'success', code: 601 }), false);
  });

  test('a 603 verify leaves the order PENDING and returns pending; it can complete on a later check', async () => {
    const user = await users.next();
    const orderId = await pendingOrder(user);

    const first = await verifySifaloOrderForUser({ userId: user, orderId, verify: gateway(pending).verify });
    assert.strictEqual(first.httpStatus, 200);
    assert.strictEqual(first.body.status, 'pending');
    assert.strictEqual(await statusOf(orderId), PAYMENT_STATUS.PENDING);
    assert.strictEqual(await prisma.paymentEvent.count({ where: { transactionRef: orderId } }), 0, 'no failure event recorded');

    const later = await verifySifaloOrderForUser({ userId: user, orderId, verify: gateway(paid()).verify });
    assert.strictEqual(later.httpStatus, 200);
    assert.strictEqual(later.body.status, PAYMENT_STATUS.COMPLETED);
    assert.strictEqual(await statusOf(orderId), PAYMENT_STATUS.COMPLETED);
  });

  for (const [label, response] of [['600 cancelled', cancelled], ['604 insufficient balance', noBalance]] as const) {
    test(`a ${label} after 603 marks the order FAILED`, async () => {
      const user = await users.next();
      const orderId = await pendingOrder(user);
      await verifySifaloOrderForUser({ userId: user, orderId, verify: gateway(pending).verify });
      const res = await verifySifaloOrderForUser({ userId: user, orderId, verify: gateway(response).verify });
      assert.strictEqual(res.httpStatus, 400);
      assert.strictEqual(res.body.status, PAYMENT_STATUS.FAILED);
      assert.strictEqual(await statusOf(orderId), PAYMENT_STATUS.FAILED);
    });
  }

  test('after a cancelled attempt the customer can retry with a new order and pay', async () => {
    const user = await users.next();
    const cancelledOrder = await pendingOrder(user);
    await verifySifaloOrderForUser({ userId: user, orderId: cancelledOrder, verify: gateway(cancelled).verify });
    assert.strictEqual(await statusOf(cancelledOrder), PAYMENT_STATUS.FAILED);

    const retry = await pendingOrder(user);
    const stillPending = await verifySifaloOrderForUser({ userId: user, orderId: retry, verify: gateway(pending).verify });
    assert.strictEqual(stillPending.body.status, 'pending');
    const ok = await verifySifaloOrderForUser({ userId: user, orderId: retry, verify: gateway(paid()).verify });
    assert.strictEqual(ok.httpStatus, 200);
    assert.strictEqual(await statusOf(retry), PAYMENT_STATUS.COMPLETED);
    assert.strictEqual(await statusOf(cancelledOrder), PAYMENT_STATUS.FAILED);
    assert.strictEqual(await prisma.enrollment.count({ where: { userId: user, courseId: COURSE, paymentStatus: PAYMENT_STATUS.COMPLETED } }), 1);
  });

  test('DIRECT_PAY keeps a 603 order PENDING instead of failing it', () => {
    const src = readFileSync('app/api/checkout/sifalo/route.ts', 'utf8');
    const pendingAt = src.indexOf('isGatewayPending(sifaloResponseData)');
    assert.ok(pendingAt > 0 && pendingAt < src.indexOf('if (!isDirectSuccess) {'));
  });
});
