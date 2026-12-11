/**
 * Plan 4.2 regression tests (audit H-4, N-11): a customer the gateway charged always ends up
 * enrolled (or flagged for staff), and nobody can buy a course they already own. Runs against
 * the test database with a throwaway course and users; the gateway is a stub.
 */
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { prisma } from '../lib/prisma.ts';
import { CHECKOUT_ORDER_STATUS, PAYMENT_STATUS, isValidPaymentStateTransition } from '../lib/payments/domain.ts';
import { createCheckoutQuoteAndOrder, finalizeSuccessfulPayment, PaymentError } from '../lib/payments/service.ts';
import { finalizeGatewayPayment, retryPaidOrder } from '../lib/payments/paid-order.ts';
import { reconcilePayments } from '../lib/payments/reconcile.ts';
import { generateOrderId } from '../lib/payments/sifalo.ts';
import { testUserPool } from './helpers/fixtures.ts';

const tag = randomUUID().slice(0, 8);
const COURSE = `test-h4-${tag}`;
const users = testUserPool('h4');
const promoIds: string[] = [];
const notified: string[] = [];
const notify = async (orderId: string) => {
  notified.push(orderId);
};

async function order(userId: string, data: { status?: string; finalAmount?: string; promoCodeId?: string; provider?: string; createdAt?: Date } = {}) {
  const id = generateOrderId();
  await prisma.checkoutOrder.create({
    data: {
      id,
      userId,
      courseId: COURSE,
      provider: data.provider ?? 'ZAAD',
      providerRef: id,
      originalAmount: '19.00',
      discountAmount: '0',
      finalAmount: data.finalAmount ?? '19.00',
      currency: 'USD',
      status: data.status ?? PAYMENT_STATUS.PENDING,
      promoCodeId: data.promoCodeId ?? null,
      ...(data.createdAt ? { createdAt: data.createdAt } : {}),
    },
  });
  return id;
}

const paid = (orderId: string, userId: string, amount: unknown = '19.00') => ({
  orderId,
  userId,
  provider: 'ZAAD',
  providerRef: `sid-${orderId}`,
  payment: { kind: 'gateway' as const, amount, currency: 'USD' },
});

const enrollmentOf = (userId: string) =>
  prisma.enrollment.findUnique({ where: { userId_courseId: { userId, courseId: COURSE } } });

before(async () => {
  await prisma.course.create({
    data: {
      slug: COURSE,
      title: `H-4 ${tag}`,
      tagline: 'test',
      category: 'frontend',
      image: '/assets/w-rc.jpg',
      description: 'test',
      longDescription: 'test',
      instructorId: 'yahye',
      duration: '1h',
      level: 'Beginner',
      price: '19.00',
      originalPrice: '19.00',
      lastUpdated: '2026',
      isPublished: true,
      isDeleted: false,
    },
  });
});

after(async () => {
  await users.cleanup(); // cascades orders and enrollments
  // Payment events this suite created (references are 'sid-' + a random order ID).
  await prisma.paymentEvent.deleteMany({ where: { transactionRef: { startsWith: 'sid-ORDER-' } } });
  await prisma.promoCode.deleteMany({ where: { id: { in: promoIds } } });
  await prisma.course.deleteMany({ where: { slug: COURSE } });
});

describe('N-11: no second purchase', () => {
  test('a student with a completed enrollment cannot start another checkout for the course', async () => {
    const userId = await users.next();
    await prisma.enrollment.create({ data: { userId, courseId: COURSE, paymentStatus: 'COMPLETED', amountPaid: '19.00' } });
    await assert.rejects(
      () => createCheckoutQuoteAndOrder({ userId, courseSlug: COURSE }),
      (err: Error) => err instanceof PaymentError && err.statusCode === 409 && err.code === 'ALREADY_ENROLLED'
    );
  });

  test('a pending (unpaid) enrollment does not block buying', async () => {
    const userId = await users.next();
    await prisma.enrollment.create({ data: { userId, courseId: COURSE, paymentStatus: 'PENDING', amountPaid: '0' } });
    const quote = await createCheckoutQuoteAndOrder({ userId, courseSlug: COURSE });
    assert.strictEqual(quote.status, PAYMENT_STATUS.PENDING);
  });
});

describe('H-4: a promo code limit never blocks a paid order', () => {
  async function exhaustedPromo() {
    const promo = await prisma.promoCode.create({
      data: { code: `H4${tag}${promoIds.length}`.toUpperCase(), discountType: 'FIXED', discountValue: '19.00', maxUses: 1, usedCount: 1 },
    });
    promoIds.push(promo.id);
    return promo.id;
  }

  test('paid at the quoted price: enrolled, with a flag for staff', async () => {
    const userId = await users.next();
    const promoCodeId = await exhaustedPromo();
    const id = await order(userId, { promoCodeId, finalAmount: '9.50' });
    const r = await finalizeGatewayPayment(paid(id, userId, '9.50'), { notify });
    assert.strictEqual(r.status, PAYMENT_STATUS.COMPLETED);
    assert.strictEqual(r.promoLimitExceeded, true);
    assert.strictEqual((await enrollmentOf(userId))?.paymentStatus, 'COMPLETED');
  });

  test('a free (zero-value) order with an exhausted code is still refused', async () => {
    const userId = await users.next();
    const promoCodeId = await exhaustedPromo();
    const id = await order(userId, { promoCodeId, finalAmount: '0.00', provider: 'PROMO_FREE' });
    await assert.rejects(() =>
      finalizeSuccessfulPayment({ orderId: id, userId, provider: 'PROMO_FREE', payment: { kind: 'zero-value' } })
    );
    assert.strictEqual(await enrollmentOf(userId), null);
  });
});

describe('H-4: paid but not enrolled is kept, retried and completed', () => {
  test('transitions allow failed/expired → paid-not-enrolled → completed, never from VOID', () => {
    assert.ok(isValidPaymentStateTransition('PENDING', 'PAID_NOT_ENROLLED'));
    assert.ok(isValidPaymentStateTransition('FAILED', 'PAID_NOT_ENROLLED'));
    assert.ok(isValidPaymentStateTransition('EXPIRED', 'PAID_NOT_ENROLLED'));
    assert.ok(isValidPaymentStateTransition('PAID_NOT_ENROLLED', 'COMPLETED'));
    assert.ok(!isValidPaymentStateTransition('VOID', 'PAID_NOT_ENROLLED'));
    assert.ok(!isValidPaymentStateTransition('PAID_NOT_ENROLLED', 'PENDING'));
  });

  test('a payment confirmed after the order failed is kept with its proof and a retry is queued', async () => {
    const userId = await users.next();
    const id = await order(userId, { status: PAYMENT_STATUS.FAILED });
    const r = await finalizeGatewayPayment(paid(id, userId), { notify });
    assert.strictEqual(r.paidNotEnrolled, true);
    assert.strictEqual(r.status, CHECKOUT_ORDER_STATUS.PAID_NOT_ENROLLED);
    assert.ok(notified.includes(id));
    assert.strictEqual((await prisma.checkoutOrder.findUniqueOrThrow({ where: { id } })).status, 'PAID_NOT_ENROLLED');
    const proof = await prisma.paymentEvent.findFirstOrThrow({ where: { metadata: { path: ['orderId'], equals: id } } });
    assert.strictEqual(proof.status, 'PAID_NOT_ENROLLED');
    assert.strictEqual(await enrollmentOf(userId), null);

    const retry = await retryPaidOrder(id);
    assert.deepStrictEqual(retry, { status: 'completed', newlyCompleted: true });
    assert.strictEqual((await prisma.checkoutOrder.findUniqueOrThrow({ where: { id } })).status, 'COMPLETED');
    assert.strictEqual((await enrollmentOf(userId))?.paymentStatus, 'COMPLETED');
    assert.deepStrictEqual(await retryPaidOrder(id), { status: 'completed', newlyCompleted: false }, 'idempotent');
  });

  test('a wrong amount is a rejection, not a payment', async () => {
    const userId = await users.next();
    const id = await order(userId, { status: PAYMENT_STATUS.FAILED });
    await assert.rejects(
      () => finalizeGatewayPayment(paid(id, userId, '1.00'), { notify }),
      (err: Error) => err instanceof PaymentError && err.code === 'GATEWAY_MISMATCH'
    );
    assert.strictEqual((await prisma.checkoutOrder.findUniqueOrThrow({ where: { id } })).status, 'FAILED');
  });

  test('a VOID order is never revived automatically', async () => {
    const userId = await users.next();
    const id = await order(userId, { status: CHECKOUT_ORDER_STATUS.VOID });
    await assert.rejects(() => finalizeGatewayPayment(paid(id, userId), { notify }));
    assert.strictEqual((await prisma.checkoutOrder.findUniqueOrThrow({ where: { id } })).status, 'VOID');
    assert.strictEqual(await enrollmentOf(userId), null);
  });
});

describe('Nightly reconciliation', () => {
  test('finishes paid orders, re-checks recent pending ones, and only reports the rest', async () => {
    const now = new Date();
    const [a, b, c, d] = [await users.next(), await users.next(), await users.next(), await users.next()];

    const paidNotEnrolled = await order(a, { status: PAYMENT_STATUS.FAILED });
    await finalizeGatewayPayment(paid(paidNotEnrolled, a), { notify });

    const recent = await order(b, { createdAt: new Date(now.getTime() - 60 * 60 * 1000) });
    const tooNew = await order(c, { createdAt: new Date(now.getTime() - 5 * 60 * 1000) });
    const stale = await order(c, { createdAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000) });
    const orphan = await order(d, { status: PAYMENT_STATUS.COMPLETED });

    const asked: string[] = [];
    const verify = async (body: Record<string, string>) => {
      asked.push(body.order_id);
      return { status: 'success', code: '601', order_id: body.order_id, amount: '19.00', currency: 'USD', sid: `sid-${body.order_id}` };
    };

    const s = await reconcilePayments({ verify, notify, now, userIds: [a, b, c, d] });
    assert.strictEqual(s.paidNotEnrolled.completed, 1);
    assert.deepStrictEqual(asked, [recent], 'only the 15 min - 48 h order is re-checked');
    assert.strictEqual(s.recentPending.completed, 1);
    assert.strictEqual(s.report.stalePending, 1);
    assert.deepStrictEqual(s.report.completedWithoutEnrollment.map((o) => o.orderId), [orphan]);

    assert.strictEqual((await enrollmentOf(a))?.paymentStatus, 'COMPLETED');
    assert.strictEqual((await enrollmentOf(b))?.paymentStatus, 'COMPLETED');
    for (const id of [tooNew, stale]) {
      assert.strictEqual((await prisma.checkoutOrder.findUniqueOrThrow({ where: { id } })).status, 'PENDING');
    }
    assert.strictEqual(await enrollmentOf(d), null, 'reported, not changed');
  });
});

describe('Wiring', () => {
  const read = (f: string) => readFileSync(f, 'utf8');

  test('every gateway-confirmed path uses the paid-order safety net', () => {
    assert.ok(read('lib/payments/sifalo-verify.ts').includes('finalizeGatewayPayment('));
    assert.ok(read('app/api/webhooks/sifalo/route.ts').includes('finalizeGatewayPayment('));
    const checkout = read('app/api/checkout/sifalo/route.ts');
    assert.ok(checkout.includes("kind: 'gateway'") && checkout.includes('finalizeGatewayPayment('));
    assert.ok(!/finalizeSuccessfulPayment\(\{[^}]*kind: 'gateway'/s.test(checkout));
  });

  test('the retry and nightly jobs are registered', () => {
    const src = read('lib/inngest/functions.ts');
    assert.ok(src.includes("event: 'payments/paid-order.retry'"));
    assert.ok(src.includes("cron: 'TZ=UTC 30 2 * * *'"));
    assert.ok(/retryPaidOrderFn,\s*\n\s*reconcilePaymentsFn,/.test(src));
  });

  test('the verify page shows a paid-not-enrolled order as received, not as enrolled', () => {
    // Plan 4.4 moved the status check into lib/payments/verify-polling.ts ('received').
    const src = read('app/checkout/verify/page.tsx');
    assert.ok(src.includes("if (outcome === 'received') setPaymentReceived(true);"));
    assert.ok(read('lib/payments/verify-polling.ts').includes("if (status === 'paid_not_enrolled') return 'received';"));
  });
});
