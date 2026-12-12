import { NextRequest, NextResponse } from 'next/server';
import { getClientIp } from '@/lib/client-ip';
import { prisma } from '@/lib/prisma';
import { checkPublicApiRateLimit } from '@/lib/rate-limit';
import { captureException } from '@/lib/telemetry';
import { requestSubscription, NEUTRAL_MESSAGE } from '@/lib/newsletter/subscribe';
import { sendSubscribeConfirmEmail } from '@/lib/email';
import { absoluteUrl } from '@/lib/brand';

function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const rateLimit = await checkPublicApiRateLimit(`subscribe:${ip}`);

    if (!rateLimit.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many requests. Please try again later.' },
        { status: 429, headers: { 'Retry-After': '60' } }
      );
    }

    const body = await req.json().catch(() => null);

    if (!body || typeof body.email !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Email address is required.' },
        { status: 400 }
      );
    }

    const email = body.email.trim().toLowerCase();

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    // Plan 8 (N-28): double opt-in. Nothing is activated here; a confirmation link is emailed and
    // the answer is the same for every address (it never says whether an address was on the list).
    const outcome = await requestSubscription(prisma, email);
    if (outcome.action === 'sent') {
      const confirmUrl = absoluteUrl(`/api/subscribe/confirm?token=${outcome.token}`);
      const sent = await sendSubscribeConfirmEmail(email, confirmUrl);
      if (!sent.success) {
        captureException(new Error('Subscription confirmation email failed'), { endpoint: 'POST /api/subscribe' });
      }
    }

    return NextResponse.json({ success: true, message: NEUTRAL_MESSAGE });
  } catch (error: unknown) {
    captureException(error, { endpoint: 'POST /api/subscribe' });
    return NextResponse.json(
      { success: false, error: 'An unexpected error occurred. Please try again.' },
      { status: 500 }
    );
  }
}
