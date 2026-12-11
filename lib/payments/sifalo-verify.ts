/**
 * Sifalo payment verification for a signed-in user (plan 4.1: C-2, N-13).
 * One path for both `GET /api/checkout/sifalo` and `POST … action=VERIFY`.
 *
 *  - The order is looked up by its ID AND the user. No `OR`, no courseId or providerRef
 *    fallbacks, no client-supplied reference as a target. Unknown or foreign order: 404.
 *  - The gateway is asked about this order's ID. A gateway answer that names another order
 *    is rejected. The gateway amount and currency must be present and equal the order's
 *    (checked again inside finalizeSuccessfulPayment).
 *  - A gateway failure can only mark the caller's own order as failed.
 *  - A payment reference (sid) already attached to another order is refused (409):
 *    CheckoutOrder.providerRef is unique.
 */
import { prisma } from '../prisma.ts';
import { CHECKOUT_ORDER_STATUS, PAYMENT_STATUS } from './domain.ts';
import { handlePaymentFailure, PaymentError } from './service.ts';
import { finalizeGatewayPayment, retryPaidOrder, type RetryNotifier } from './paid-order.ts';
import { isGatewayExplicitFailure, isGatewayPending, isGatewaySuccess } from './sifalo.ts';

/** Calls Sifalo's verify endpoint; resolves to the parsed JSON, or null on a network/HTTP error. */
export type SifaloVerifyFn = (body: Record<string, string>) => Promise<any | null>;

export interface VerifyInput {
  userId: string;
  orderId: string | null | undefined;
  /** Optional gateway session ID from the return URL; sent to the gateway alongside the order ID. */
  sid?: string | null;
  verify: SifaloVerifyFn;
  /** Queues the paid-order retry (plan 4.2); defaults to the Inngest event. */
  notify?: RetryNotifier;
}

export interface VerifyResult {
  httpStatus: number;
  body: {
    success: boolean;
    status: string;
    error?: string;
    code?: string;
    orderId?: string;
    sid?: string;
    amount?: number;
    channel?: string;
    courseTitle?: string;
    courseSlug?: string;
    message?: string;
  };
  /** True when this call completed the order (send the receipt once). */
  newlyCompleted: boolean;
}

const fail = (httpStatus: number, status: string, error: string, code?: string): VerifyResult => ({
  httpStatus,
  body: { success: false, status, error, ...(code ? { code } : {}) },
  newlyCompleted: false,
});

/** Plan 4.2: the gateway took the money and the enrollment is being completed by a retry. */
function paidNotEnrolled(
  sid: string,
  channel: string,
  summary: { orderId: string; amount: number; courseTitle: string; courseSlug: string }
): VerifyResult {
  return {
    httpStatus: 202,
    body: {
      success: true,
      status: CHECKOUT_ORDER_STATUS.PAID_NOT_ENROLLED,
      sid,
      channel,
      message: 'Payment received. We are finishing your enrollment; it will appear in a few minutes. No need to pay again.',
      ...summary,
    },
    newlyCompleted: false,
  };
}

export async function verifySifaloOrderForUser(input: VerifyInput): Promise<VerifyResult> {
  const { userId, verify } = input;
  const orderId = typeof input.orderId === 'string' ? input.orderId.trim() : '';
  if (!orderId) return fail(400, 'invalid', 'orderId is required for verification.', 'ORDER_ID_REQUIRED');

  const order = await prisma.checkoutOrder.findFirst({
    where: { id: orderId, userId },
    include: { course: { select: { title: true } } },
  });
  if (!order) return fail(404, 'not_found', 'Order not found.', 'ORDER_NOT_FOUND');

  const summary = {
    orderId: order.id,
    amount: Number(order.finalAmount),
    courseTitle: order.course?.title || '',
    courseSlug: order.courseId,
  };

  if (order.status === PAYMENT_STATUS.COMPLETED) {
    return {
      httpStatus: 200,
      body: { success: true, status: PAYMENT_STATUS.COMPLETED, sid: order.providerRef || order.id, channel: order.provider, message: 'Payment previously verified and completed!', ...summary },
      newlyCompleted: false,
    };
  }
  if (order.status === CHECKOUT_ORDER_STATUS.PAID_NOT_ENROLLED) {
    // Plan 4.2: the payment is confirmed; try to finish the enrollment now.
    const retry = await retryPaidOrder(order.id).catch(() => null);
    if (retry?.status === 'completed') {
      return {
        httpStatus: 200,
        body: { success: true, status: PAYMENT_STATUS.COMPLETED, sid: order.providerRef || order.id, channel: order.provider, message: 'Payment verified successfully!', ...summary },
        newlyCompleted: retry.newlyCompleted,
      };
    }
    return paidNotEnrolled(order.providerRef || order.id, order.provider, summary);
  }
  if (order.status !== PAYMENT_STATUS.PENDING) {
    return fail(400, order.status, 'This payment attempt is no longer open. Please start a new checkout.', 'ORDER_CLOSED');
  }

  const sid = typeof input.sid === 'string' && input.sid.trim() && input.sid.trim() !== order.id ? input.sid.trim() : null;
  const data: any = await verify({ order_id: order.id, ...(sid ? { sid } : {}) }).catch(() => null);
  if (!data) return fail(200, 'pending', 'Payment verification pending or unconfirmed.');

  if (isGatewaySuccess(data)) {
    if (data.order_id !== undefined && data.order_id !== null && String(data.order_id) !== order.id) {
      return fail(400, 'mismatch', 'The gateway confirmed a different order.', 'GATEWAY_MISMATCH');
    }
    const providerRef = typeof data.sid === 'string' && data.sid.trim() ? data.sid.trim() : order.id;
    try {
      const result = await finalizeGatewayPayment(
        {
          orderId: order.id,
          userId,
          provider: data.payment_type || order.provider || 'SIFALO_PAY',
          providerRef,
          providerPayload: data,
          payment: { kind: 'gateway', amount: data.amount, currency: data.currency },
        },
        { notify: input.notify }
      );
      if (result.paidNotEnrolled) return paidNotEnrolled(providerRef, data.payment_type || order.provider, summary);
      return {
        httpStatus: 200,
        body: { success: true, status: PAYMENT_STATUS.COMPLETED, sid: providerRef, channel: data.payment_type || order.provider, message: 'Payment verified successfully!', ...summary },
        newlyCompleted: !result.idempotent,
      };
    } catch (err: any) {
      if (err instanceof PaymentError && err.code === 'GATEWAY_MISMATCH') {
        return fail(400, 'mismatch', 'Payment gateway amount or currency does not match this order.', 'GATEWAY_MISMATCH');
      }
      if (err?.code === 'P2002') {
        return fail(409, 'conflict', 'This payment reference is already attached to another order.', 'REFERENCE_IN_USE');
      }
      throw err;
    }
  }

  if (isGatewayPending(data)) {
    return fail(200, 'pending', 'Waiting for you to approve the payment on your phone. Check again in a moment.');
  }

  if (isGatewayExplicitFailure(data)) {
    await handlePaymentFailure({
      orderId: order.id,
      userId,
      provider: 'SIFALO',
      reason: data.response || data.status || 'Payment verification failed',
      providerPayload: data,
    });
    return fail(400, PAYMENT_STATUS.FAILED, data.response || 'Payment was rejected or cancelled. Please try again.');
  }

  // Plan 4.4 (N-23): any other gateway status (processing, initiated, ...) is not a decision yet.
  return fail(200, 'pending', 'Payment verification pending or unconfirmed.');
}
