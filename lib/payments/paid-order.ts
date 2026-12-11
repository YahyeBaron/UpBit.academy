/**
 * Plan 4.2 (audit H-4): a customer the gateway has charged must end up enrolled.
 *
 * `finalizeGatewayPayment` wraps `finalizeSuccessfulPayment` for every path where the gateway has
 * confirmed a payment (checkout, verify, webhook). If enrolling fails for any reason other than
 * "this is not a valid payment for this order", the order is marked PAID_NOT_ENROLLED, the
 * gateway's proof (amount, currency, reference) is kept in a PaymentEvent, staff are alerted and
 * a retry is queued. `retryPaidOrder` completes it from that proof; the nightly reconciliation
 * retries any that are left.
 */
import { prisma } from '../prisma.ts';
import { captureAlert } from '../telemetry.ts';
import { logger } from '../logger.ts';
import { CHECKOUT_ORDER_STATUS, PAYMENT_STATUS, isValidPaymentStateTransition, roundMoney } from './domain.ts';
import { checkGatewayAmount } from './sifalo.ts';
import { finalizeSuccessfulPayment, PaymentError, type FinalizePaymentInput, type FinalizePaymentResult } from './service.ts';

export type GatewayFinalizeInput = Omit<FinalizePaymentInput, 'payment'> & {
  payment: { kind: 'gateway'; amount: unknown; currency: unknown };
};

export type GatewayFinalizeResult = FinalizePaymentResult & {
  /** True when the payment is confirmed but the enrollment is still being completed. */
  paidNotEnrolled: boolean;
};

/** Queues a retry for a PAID_NOT_ENROLLED order. Injected in tests. */
export type RetryNotifier = (orderId: string) => Promise<void>;

async function defaultNotify(orderId: string) {
  const { inngest } = await import('../inngest/client.ts');
  await inngest.send({ name: 'payments/paid-order.retry', data: { orderId } });
}

/** Errors that mean "not a valid payment for this order": never turned into PAID_NOT_ENROLLED. */
function isRejection(err: unknown): boolean {
  if (err instanceof PaymentError && (err.code === 'GATEWAY_MISMATCH' || err.code === 'ORDER_NOT_FOUND')) return true;
  return (err as { code?: string } | null)?.code === 'P2002'; // payment reference already used by another order
}

export async function finalizeGatewayPayment(
  input: GatewayFinalizeInput,
  deps: { notify?: RetryNotifier } = {}
): Promise<GatewayFinalizeResult> {
  try {
    const result = await finalizeSuccessfulPayment(input);
    if (result.promoLimitExceeded) {
      captureAlert('Paid order used an exhausted promo code', 'Enrollment completed at the quoted price; review the promo code limits.', {
        orderId: input.orderId,
      });
    }
    return { ...result, paidNotEnrolled: false };
  } catch (err) {
    if (isRejection(err)) throw err;

    const order = await prisma.checkoutOrder.findFirst({
      where: { id: input.orderId, userId: input.userId },
      select: { id: true, userId: true, courseId: true, status: true, finalAmount: true, currency: true, providerRef: true },
    });
    if (!order) throw err;
    if (order.status === PAYMENT_STATUS.COMPLETED) {
      return { success: true, idempotent: true, orderId: order.id, status: order.status, amountPaid: roundMoney(order.finalAmount), paidNotEnrolled: false };
    }

    // Only money the gateway really confirmed for this order counts.
    const check = checkGatewayAmount(order, input.payment.amount, input.payment.currency);
    if (!check.ok) throw new PaymentError(check.reason, 400, 'GATEWAY_MISMATCH');

    if (!isValidPaymentStateTransition(order.status, CHECKOUT_ORDER_STATUS.PAID_NOT_ENROLLED)) {
      captureAlert('Payment confirmed for a closed order', `Order ${order.id} is ${order.status}; enroll or refund by hand.`, {
        orderId: order.id,
        error: String((err as Error)?.message || err).slice(0, 300),
      });
      throw err;
    }

    const providerRef = input.providerRef || order.providerRef || order.id;
    await prisma.checkoutOrder.updateMany({
      where: { id: order.id, status: order.status },
      data: { status: CHECKOUT_ORDER_STATUS.PAID_NOT_ENROLLED },
    });
    await prisma.paymentEvent.upsert({
      where: { provider_transactionRef: { provider: input.provider || 'SIFALO', transactionRef: providerRef } },
      create: {
        provider: input.provider || 'SIFALO',
        transactionRef: providerRef,
        amount: order.finalAmount,
        currency: order.currency,
        status: CHECKOUT_ORDER_STATUS.PAID_NOT_ENROLLED,
        metadata: proofMetadata(input, order.userId, providerRef, err),
      },
      update: {
        status: CHECKOUT_ORDER_STATUS.PAID_NOT_ENROLLED,
        metadata: proofMetadata(input, order.userId, providerRef, err),
      },
    });

    captureAlert('Customer charged but not yet enrolled', `Order ${order.id} is PAID_NOT_ENROLLED; a retry is queued.`, {
      orderId: order.id,
      courseId: order.courseId,
      error: String((err as Error)?.message || err).slice(0, 300),
    });
    await (deps.notify ?? defaultNotify)(order.id).catch((notifyErr) =>
      logger.warn('Could not queue paid-order retry; nightly reconciliation will retry', { orderId: order.id, error: String(notifyErr) })
    );

    return {
      success: false,
      idempotent: false,
      orderId: order.id,
      status: CHECKOUT_ORDER_STATUS.PAID_NOT_ENROLLED,
      amountPaid: roundMoney(order.finalAmount),
      paidNotEnrolled: true,
    };
  }
}

function proofMetadata(input: GatewayFinalizeInput, userId: string, providerRef: string, err: unknown) {
  return JSON.parse(
    JSON.stringify({
      orderId: input.orderId,
      userId,
      provider: input.provider,
      providerRef,
      gatewayAmount: input.payment.amount,
      gatewayCurrency: input.payment.currency,
      payload: input.providerPayload ?? null,
      error: String((err as Error)?.message || err).slice(0, 500),
    })
  );
}

export type RetryResult =
  | { status: 'completed'; newlyCompleted: boolean }
  | { status: 'not_found' | 'not_paid_not_enrolled' | 'no_proof' };

/** Completes a PAID_NOT_ENROLLED order from the stored gateway proof. Safe to call repeatedly. */
export async function retryPaidOrder(orderId: string): Promise<RetryResult> {
  const order = await prisma.checkoutOrder.findUnique({ where: { id: orderId }, select: { id: true, userId: true, status: true } });
  if (!order) return { status: 'not_found' };
  if (order.status === PAYMENT_STATUS.COMPLETED) return { status: 'completed', newlyCompleted: false };
  if (order.status !== CHECKOUT_ORDER_STATUS.PAID_NOT_ENROLLED) return { status: 'not_paid_not_enrolled' };

  const proof = await prisma.paymentEvent.findFirst({
    where: { status: CHECKOUT_ORDER_STATUS.PAID_NOT_ENROLLED, metadata: { path: ['orderId'], equals: orderId } },
    orderBy: { createdAt: 'desc' },
  });
  const m = (proof?.metadata ?? null) as Record<string, unknown> | null;
  if (!m) {
    captureAlert('Paid order has no stored payment proof', `Order ${orderId} needs a manual check.`, { orderId });
    return { status: 'no_proof' };
  }

  const result = await finalizeSuccessfulPayment({
    orderId,
    userId: order.userId,
    provider: typeof m.provider === 'string' ? m.provider : 'SIFALO',
    providerRef: typeof m.providerRef === 'string' ? m.providerRef : undefined,
    providerPayload: m.payload ?? undefined,
    payment: { kind: 'gateway', amount: m.gatewayAmount, currency: m.gatewayCurrency },
  });
  logger.info('Paid order enrolled on retry', { orderId });
  return { status: 'completed', newlyCompleted: !result.idempotent };
}
