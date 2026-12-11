/**
 * Plan 4.2 (audit H-4): nightly payment reconciliation.
 *
 * Fixes automatically, using only gateway-confirmed evidence:
 *  - PAID_NOT_ENROLLED orders: completed from the stored gateway proof (retryPaidOrder).
 *  - Recent gateway orders still PENDING (15 minutes to 48 hours old): asked Sifalo again, exactly
 *    as the checkout verify page does; paid ones are enrolled, rejected ones marked failed.
 *
 * Reports only (staff decide; nothing is changed):
 *  - COMPLETED orders with no completed enrollment for that student and course.
 *  - PENDING orders older than 48 hours.
 */
import { prisma } from '../prisma.ts';
import { captureAlert } from '../telemetry.ts';
import { logger } from '../logger.ts';
import { CHECKOUT_ORDER_STATUS, PAYMENT_STATUS } from './domain.ts';
import { retryPaidOrder, type RetryNotifier } from './paid-order.ts';
import { verifySifaloOrderForUser, type SifaloVerifyFn } from './sifalo-verify.ts';

export const RECHECK_MIN_AGE_MS = 15 * 60 * 1000;
export const RECHECK_MAX_AGE_MS = 48 * 60 * 60 * 1000;
/** Orders that never went through the gateway: nothing to ask Sifalo about. */
const NON_GATEWAY_PROVIDERS = ['PROMO_FREE', 'HISTORICAL_MIGRATED'];

export type ReconcileOptions = {
  verify: SifaloVerifyFn;
  notify?: RetryNotifier;
  now?: Date;
  /** Limit to these students (tests). */
  userIds?: string[];
  maxPerStep?: number;
};

export type ReconcileSummary = {
  paidNotEnrolled: { retried: number; completed: number; stillOpen: string[] };
  recentPending: { checked: number; completed: number; failed: number; stillPending: number };
  report: {
    completedWithoutEnrollment: { orderId: string; amount: number }[];
    stalePending: number;
  };
};

export async function reconcilePayments(opts: ReconcileOptions): Promise<ReconcileSummary> {
  const now = opts.now ?? new Date();
  const max = opts.maxPerStep ?? 50;
  const scope = opts.userIds ? { userId: { in: opts.userIds } } : {};
  const summary: ReconcileSummary = {
    paidNotEnrolled: { retried: 0, completed: 0, stillOpen: [] },
    recentPending: { checked: 0, completed: 0, failed: 0, stillPending: 0 },
    report: { completedWithoutEnrollment: [], stalePending: 0 },
  };

  // 1. Paid but not enrolled: finish them.
  const paidOrders = await prisma.checkoutOrder.findMany({
    where: { ...scope, status: CHECKOUT_ORDER_STATUS.PAID_NOT_ENROLLED },
    select: { id: true },
    orderBy: { createdAt: 'asc' },
    take: max,
  });
  for (const o of paidOrders) {
    summary.paidNotEnrolled.retried++;
    const r = await retryPaidOrder(o.id).catch((err) => {
      logger.warn('Reconciliation: paid-order retry failed', { orderId: o.id, error: String(err) });
      return null;
    });
    if (r?.status === 'completed') summary.paidNotEnrolled.completed++;
    else summary.paidNotEnrolled.stillOpen.push(o.id);
  }

  // 2. Recent gateway orders still pending: ask the gateway again.
  const pending = await prisma.checkoutOrder.findMany({
    where: {
      ...scope,
      status: PAYMENT_STATUS.PENDING,
      provider: { notIn: NON_GATEWAY_PROVIDERS },
      createdAt: { gte: new Date(now.getTime() - RECHECK_MAX_AGE_MS), lte: new Date(now.getTime() - RECHECK_MIN_AGE_MS) },
    },
    select: { id: true, userId: true },
    orderBy: { createdAt: 'asc' },
    take: max,
  });
  for (const o of pending) {
    summary.recentPending.checked++;
    const r = await verifySifaloOrderForUser({ userId: o.userId, orderId: o.id, verify: opts.verify, notify: opts.notify }).catch(
      (err) => {
        logger.warn('Reconciliation: verify failed', { orderId: o.id, error: String(err) });
        return null;
      }
    );
    const status = r?.body.status;
    if (status === PAYMENT_STATUS.COMPLETED) summary.recentPending.completed++;
    else if (status === PAYMENT_STATUS.FAILED) summary.recentPending.failed++;
    else summary.recentPending.stillPending++;
  }

  // 3. Report: completed orders with no completed enrollment for that student and course.
  const completed = await prisma.checkoutOrder.findMany({
    where: { ...scope, status: PAYMENT_STATUS.COMPLETED },
    select: { id: true, userId: true, courseId: true, finalAmount: true },
    take: 5000,
  });
  if (completed.length) {
    const enrolled = await prisma.enrollment.findMany({
      where: {
        paymentStatus: PAYMENT_STATUS.COMPLETED,
        OR: completed.map((o) => ({ userId: o.userId, courseId: o.courseId })),
      },
      select: { userId: true, courseId: true },
    });
    const has = new Set(enrolled.map((e) => `${e.userId}|${e.courseId}`));
    summary.report.completedWithoutEnrollment = completed
      .filter((o) => !has.has(`${o.userId}|${o.courseId}`))
      .map((o) => ({ orderId: o.id, amount: Number(o.finalAmount) }));
  }

  summary.report.stalePending = await prisma.checkoutOrder.count({
    where: { ...scope, status: PAYMENT_STATUS.PENDING, createdAt: { lt: new Date(now.getTime() - RECHECK_MAX_AGE_MS) } },
  });

  const paidWithoutEnrollment = summary.report.completedWithoutEnrollment.filter((o) => o.amount > 0);
  if (summary.paidNotEnrolled.stillOpen.length || paidWithoutEnrollment.length) {
    captureAlert('Payment reconciliation needs attention', 'Paid orders without an enrollment remain after the nightly run.', {
      stillPaidNotEnrolled: summary.paidNotEnrolled.stillOpen,
      paidCompletedWithoutEnrollment: paidWithoutEnrollment.map((o) => o.orderId),
    });
  }
  logger.info('Payment reconciliation finished', {
    paidNotEnrolled: summary.paidNotEnrolled,
    recentPending: summary.recentPending,
    completedWithoutEnrollment: summary.report.completedWithoutEnrollment.length,
    stalePending: summary.report.stalePending,
  });
  return summary;
}
