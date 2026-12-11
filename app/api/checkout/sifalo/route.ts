import { NextRequest, NextResponse } from 'next/server';
import { requireAuthUser, AuthError } from '@/lib/auth-policy';
import { checkCheckoutRateLimit, checkPromoRateLimit, recordInvalidPromoAttempt } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/client-ip';
import { absoluteUrl } from '@/lib/brand';
import { getSifaloAuthHeaders } from '@/lib/sifalo-config';
import { inngest } from '@/lib/inngest/client';
import { captureException } from '@/lib/telemetry';
import { trackServerEvent, ANALYTICS_EVENTS } from '@/lib/posthog';
import { PAYMENT_STATUS } from '@/lib/payments/domain';
import {
  createCheckoutQuoteAndOrder,
  finalizeSuccessfulPayment,
  handlePaymentFailure,
  PaymentError,
} from '@/lib/payments/service';
import { finalizeGatewayPayment } from '@/lib/payments/paid-order';
import { checkGatewayAmount, isGatewayPending, mapChannelToGateway, validateSifaloAccount } from '@/lib/payments/sifalo';
import { verifySifaloOrderForUser, type VerifyResult } from '@/lib/payments/sifalo-verify';
import { callSifaloVerify, SIFALO_GATEWAY_URL } from '@/lib/payments/sifalo-client';

// ─── Sifalo Pay Endpoints ────────────────────────────────────────────────────
/** Sends the purchase receipt the first time an order is completed by verification. */
function sendVerifiedReceipt(email: string | null | undefined, result: VerifyResult) {
  if (!result.newlyCompleted || !email || !result.body.sid) return;
  inngest.send({
    name: 'email/send',
    data: {
      type: 'receipt',
      to: email,
      data: {
        courseTitle: result.body.courseTitle || result.body.courseSlug,
        amountPaid: result.body.amount ?? 0,
        transactionRef: result.body.sid,
        provider: result.body.channel || 'Sifalo Pay',
      },
      idempotencyKey: `receipt/${result.body.sid}`,
    },
  }).catch(() => null);
}

// ─── GET: Verify transaction by sid or order_id ───────────────────────────────
export async function GET(req: NextRequest) {
  try {
    const dbUser = await requireAuthUser();

    const ip = getClientIp(req.headers);
    const rateLimit = await checkCheckoutRateLimit(ip, dbUser.id);
    if (!rateLimit.allowed) {
      return NextResponse.json({ success: false, error: 'Rate limit exceeded.' }, { status: 429 });
    }

    // C-2: the order ID is required; the lookup is scoped to the signed-in user.
    const { searchParams } = new URL(req.url);
    const result = await verifySifaloOrderForUser({
      userId: dbUser.id,
      orderId: searchParams.get('order_id') || searchParams.get('orderId'),
      sid: searchParams.get('sid'),
      verify: callSifaloVerify,
    });
    sendVerifiedReceipt(dbUser.email, result);
    return NextResponse.json(result.body, { status: result.httpStatus });

  } catch (err: any) {
    if (err instanceof AuthError || err?.name === 'AuthError') {
      return NextResponse.json({ success: false, error: err.message }, { status: err.statusCode || 401 });
    }
    captureException(err, { endpoint: 'GET /api/checkout/sifalo' });
    return NextResponse.json({ success: false, error: "We couldn't confirm your payment right now. If you were charged, don't pay again: check back in a few minutes or contact us with your order ID." }, { status: 500 });
  }
}

// ─── POST: DIRECT_PAY, HOSTED_CHECKOUT, or VERIFY ────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const dbUser = await requireAuthUser();

    const ip = getClientIp(req.headers);
    const rateLimit = await checkCheckoutRateLimit(ip, dbUser.id);
    if (!rateLimit.allowed) {
      return NextResponse.json({ success: false, error: 'Too many checkout attempts. Please wait.' }, { status: 429 });
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ success: false, error: 'Request body is required.' }, { status: 400 });
    }

    const {
      accountNumber,
      channel = 'ZAAD',
      promoCode,
      quantity = 1,
      action = 'DIRECT_PAY',
      sid,
      orderId: passedOrderId,
      order_id: passedOrderIdSnake,
      idempotencyKey,
    } = body;

    const courseSlug = body.courseSlug || body.course;
    const effectiveOrderId = passedOrderId || passedOrderIdSnake;

    // ── Action: VERIFY (never creates orders; C-2, N-13) ─────────────────────
    if (action === 'VERIFY') {
      const result = await verifySifaloOrderForUser({
        userId: dbUser.id,
        orderId: effectiveOrderId,
        sid,
        verify: callSifaloVerify,
      });
      sendVerifiedReceipt(dbUser.email, result);
      return NextResponse.json(result.body, { status: result.httpStatus });
    }

    // ── Pre-gateway actions (DIRECT_PAY, HOSTED_CHECKOUT) require courseSlug ──
    if (!courseSlug) {
      return NextResponse.json({ success: false, error: 'Course slug is required.' }, { status: 400 });
    }

    // M-7: a paid DIRECT_PAY needs the payer's wallet number; never a placeholder.
    const accountCheck = validateSifaloAccount(accountNumber);
    const isFreeChannel = String(channel || '').toUpperCase() === 'PROMO_FREE';
    if (action === 'DIRECT_PAY' && !accountCheck.ok && (!isFreeChannel || accountNumber)) {
      return NextResponse.json({ success: false, error: accountCheck.error }, { status: 400 });
    }

    if (promoCode) {
      const promoCheck = await checkPromoRateLimit(ip, dbUser.id);
      if (!promoCheck.allowed) {
        return NextResponse.json({ success: false, error: 'Too many promo code attempts. Please try again later.' }, { status: 429 });
      }
    }

    // ── Phase 4: Server-authoritative quote & immutable CheckoutOrder creation ─
    let quote;
    try {
      quote = await createCheckoutQuoteAndOrder({
        userId: dbUser.id,
        userEmail: dbUser.email,
        courseSlug,
        promoCode,
        quantity,
        provider: channel,
        idempotencyKey: idempotencyKey || effectiveOrderId,
      });
    } catch (err: any) {
      if (err instanceof PaymentError || err?.name === 'PaymentError') {
        // N-12: invalid codes count towards the promo lockout.
        if (err.code === 'INVALID_PROMO') await recordInvalidPromoAttempt(dbUser.id);
        return NextResponse.json({ success: false, error: err.message }, { status: err.statusCode || 400 });
      }
      throw err;
    }

    const orderId = quote.orderId;

    // ── Phase 4: Support Zero-Value Orders Explicitly ─────────────────────────
    if (quote.isZeroValue) {
      await finalizeSuccessfulPayment({
        orderId,
        userId: dbUser.id,
        provider: 'PROMO_FREE',
        providerRef: orderId,
        payment: { kind: 'zero-value' },
      });

      if (dbUser.email) {
        inngest.send({
          name: 'email/send',
          data: {
            type: 'receipt',
            to: dbUser.email,
            data: {
              courseTitle: quote.courseTitle,
              amountPaid: 0,
              transactionRef: orderId,
              provider: 'Free Promo Code',
            },
            idempotencyKey: `receipt/${orderId}`,
          },
        }).catch(() => null);
      }

      await trackServerEvent(
        ANALYTICS_EVENTS.PAYMENT_COMPLETED,
        dbUser.id,
        { courseSlug, transactionRef: orderId, provider: 'PROMO_FREE', amountPaid: 0, isZeroValue: true }
      );

      const redirectUrl = `/checkout/verify?order_id=${encodeURIComponent(orderId)}&course=${encodeURIComponent(courseSlug)}&courseSlug=${encodeURIComponent(courseSlug)}`;

      return NextResponse.json({
        success: true,
        status: PAYMENT_STATUS.COMPLETED,
        isZeroValue: true,
        redirectUrl,
        sid: orderId,
        orderId,
        amount: 0,
        courseTitle: quote.courseTitle,
        courseSlug,
        message: 'Free enrollment redeemed successfully!',
      });
    }

    // ── Action: HOSTED_CHECKOUT ───────────────────────────────────────────────
    if (action === 'HOSTED_CHECKOUT') {
      // M-5: gateway URLs come from the site's own address, never from the request's Origin header.
      const cancelUrl = absoluteUrl(`/checkout?course=${encodeURIComponent(courseSlug)}&cancelled=true&order_id=${encodeURIComponent(orderId)}`);
      const returnUrl = absoluteUrl(`/checkout/verify?order_id=${encodeURIComponent(orderId)}&course=${encodeURIComponent(courseSlug)}&courseSlug=${encodeURIComponent(courseSlug)}`);

      const checkoutPayload = {
        amount: String(quote.finalAmount),
        gateway: 'checkout',
        currency: 'USD',
        order_id: orderId,
        return_url: returnUrl,
        cancel_url: cancelUrl,
        callback_url: absoluteUrl('/api/webhooks/sifalo'),
      };

      try {
        const apiRes = await fetch(SIFALO_GATEWAY_URL, {
          method: 'POST',
          headers: getSifaloAuthHeaders(),
          body: JSON.stringify(checkoutPayload),
        });

        if (apiRes.ok) {
          const data = await apiRes.json().catch(() => null);
          if (data?.key && data?.token) {
            const redirectUrl = `https://pay.sifalo.com/checkout/?key=${encodeURIComponent(data.key)}&token=${encodeURIComponent(data.token)}`;

            return NextResponse.json({
              success: true,
              redirectUrl,
              key: data.key,
              token: data.token,
              orderId,
              amount: quote.finalAmount,
            });
          }
        }
      } catch (err) {
        captureException(err, { endpoint: 'POST /api/checkout/sifalo HOSTED_CHECKOUT action' });
      }

      return NextResponse.json({
        success: false,
        error: 'Failed to generate Sifalo Hosted Checkout session.',
      }, { status: 500 });
    }

    // ── Action: DIRECT_PAY ───────────────────────────────────────────────────
    const gateway = mapChannelToGateway(channel);
    if (!accountCheck.ok) {
      // A non-free order on the PROMO_FREE channel without a wallet number: close it.
      await handlePaymentFailure({ orderId, userId: dbUser.id, provider: `${channel} (${gateway})`, reason: 'Missing wallet number' }).catch(console.warn);
      return NextResponse.json({ success: false, error: accountCheck.error }, { status: 400 });
    }

    const directPayload = {
      account: accountCheck.account,
      gateway: gateway,
      amount: String(quote.finalAmount),
      currency: 'USD',
      order_id: orderId,
    };

    let sifaloResponseData: any = null;
    let isDirectSuccess = false;

    try {
      const apiRes = await fetch(SIFALO_GATEWAY_URL, {
        method: 'POST',
        headers: getSifaloAuthHeaders(),
        body: JSON.stringify(directPayload),
      });

      if (apiRes.ok) {
        sifaloResponseData = await apiRes.json().catch(() => null);
        const codeStr = String(sifaloResponseData?.code || '');
        isDirectSuccess = codeStr === '601' || sifaloResponseData?.code === 601;
      }
    } catch (apiErr) {
      captureException(apiErr, { endpoint: 'POST /api/checkout/sifalo DIRECT_PAY fetch' });
      return NextResponse.json({
        success: false,
        error: "We couldn't reach the payment provider (Sifalo Pay). Check your phone for a payment prompt or charge before trying again.",
      }, { status: 502 });
    }

    if (!sifaloResponseData) {
      return NextResponse.json({
        success: false,
        error: 'Empty response received from Sifalo Pay gateway.',
      }, { status: 502 });
    }

    if (!isDirectSuccess && isGatewayPending(sifaloResponseData)) {
      // 603: awaiting the customer's approval. Keep the order PENDING; the verify page re-checks it.
      return NextResponse.json({
        success: false,
        status: 'pending',
        orderId,
        code: sifaloResponseData?.code,
        error: 'Waiting for you to approve the payment on your phone.',
      }, { status: 202 });
    }

    if (!isDirectSuccess) {
      const errorMsg = sifaloResponseData?.response || `Payment request rejected (Code: ${sifaloResponseData?.code || 'Unknown'}).`;

      // Clean up state immediately: mark order FAILED and release promo reservations
      await handlePaymentFailure({
        orderId,
        userId: dbUser.id,
        provider: `${channel} (${gateway})`,
        reason: errorMsg,
        providerPayload: sifaloResponseData,
      }).catch(console.warn);

      return NextResponse.json({
        success: false,
        code: sifaloResponseData?.code,
        error: errorMsg,
      }, { status: 400 });
    }

    // Amount & currency must be reported by the gateway and match the order (C-2, N-13)
    const amountCheck = checkGatewayAmount(
      { finalAmount: quote.finalAmount, currency: quote.currency },
      sifaloResponseData?.amount,
      sifaloResponseData?.currency
    );
    if (!amountCheck.ok) {
      await handlePaymentFailure({
        orderId,
        userId: dbUser.id,
        provider: `${channel} (${gateway})`,
        reason: amountCheck.reason,
        providerPayload: sifaloResponseData,
      }).catch(console.warn);

      return NextResponse.json({
        success: false,
        error: 'Payment gateway amount or currency mismatch.',
      }, { status: 400 });
    }

    const sidResult = sifaloResponseData?.sid || orderId;

    // Phase 5: Atomic single-transaction payment completion. Plan 4.2 (H-4): if enrolling fails
    // after the gateway confirmed the payment, the order is kept as PAID_NOT_ENROLLED and retried.
    const finalizeResult = await finalizeGatewayPayment({
      orderId,
      userId: dbUser.id,
      provider: `${channel} (${gateway})`,
      providerRef: sidResult,
      providerPayload: sifaloResponseData,
      payment: { kind: 'gateway', amount: sifaloResponseData?.amount, currency: sifaloResponseData?.currency },
    });
    if (finalizeResult.paidNotEnrolled) {
      return NextResponse.json(
        {
          success: true,
          status: 'PAID_NOT_ENROLLED',
          sid: sidResult,
          orderId,
          amount: quote.finalAmount,
          channel,
          message: 'Payment received. We are finishing your enrollment; it will appear in a few minutes. No need to pay again.',
        },
        { status: 202 }
      );
    }

    if (!finalizeResult.idempotent && dbUser.email) {
      inngest.send({
        name: 'email/send',
        data: {
          type: 'receipt',
          to: dbUser.email,
          data: {
            courseTitle: quote.courseTitle,
            amountPaid: quote.finalAmount,
            transactionRef: sidResult,
            provider: `${channel} (${gateway})`,
          },
          idempotencyKey: `receipt/${sidResult}`,
        },
      }).catch(() => null);
    }

    return NextResponse.json({
      success: true,
      status: PAYMENT_STATUS.COMPLETED,
      code: 601,
      sid: sidResult,
      orderId,
      amount: quote.finalAmount,
      channel,
      message: sifaloResponseData?.response || 'Your Transaction has been Processed!',
    });

  } catch (error: any) {
    if (error instanceof AuthError || error?.name === 'AuthError') {
      return NextResponse.json({ success: false, error: error.message }, { status: error.statusCode || 401 });
    }
    captureException(error, { endpoint: 'POST /api/checkout/sifalo' });
    return NextResponse.json(
      { success: false, error: "Something failed on our side while starting your payment. Check for a charge before trying again, and contact us if you see one." },
      { status: 500 }
    );
  }
}
