import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { BRAND } from '@/lib/brand';
import { confirmSubscription } from '@/lib/newsletter/subscribe';
import { sendWelcomeEmail } from '@/lib/email';
import { buildUnsubscribeUrl } from '@/lib/email-delivery';
import { checkPublicApiRateLimit } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/client-ip';
import { captureException } from '@/lib/telemetry';

const C = BRAND.colors;
const MUTED = 'rgba(255, 255, 255, 0.7)';

function page(status: number, title: string, heading: string, body: string, color: string) {
  return new NextResponse(
    `<!DOCTYPE html>
    <html lang="en">
      <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title></head>
      <body style="font-family: sans-serif; background: ${C.page}; color: ${C.white}; text-align: center; padding: 60px 20px;">
        <h1 style="color: ${color};">${heading}</h1>
        <p style="color: ${MUTED};">${body}</p>
        <p><a href="/courses" style="color: ${C.sky};">Browse the courses</a></p>
      </body>
    </html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }
  );
}

/**
 * GET /api/subscribe/confirm?token=… — the link from the double opt-in email (plan 8, N-28).
 * Activates the subscription once, then sends the welcome email the first time.
 */
export async function GET(req: NextRequest) {
  const limit = await checkPublicApiRateLimit(`subscribe_confirm:${getClientIp(req.headers)}`);
  if (!limit.allowed) return page(429, 'Too many requests', 'Please try again in a minute', 'Too many attempts from your connection.', C.coral);

  const token = new URL(req.url).searchParams.get('token')?.trim() || '';
  const result = await confirmSubscription(prisma, token);

  if (result.status !== 'confirmed') {
    return result.status === 'expired'
      ? page(410, 'Link expired', 'This link has expired', 'Confirmation links work for 7 days. Sign up again to get a new one.', C.coral)
      : page(400, 'Link not valid', 'This link is not valid', 'It may have been used already. Sign up again to get a new link.', C.coral);
  }

  if (result.firstTime) {
    try {
      const sent = await sendWelcomeEmail(result.email, {
        idempotencyKey: `welcome/${result.email}`,
        unsubscribeUrl: buildUnsubscribeUrl(result.email),
      });
      if (sent.success) {
        await prisma.newsletterSubscriber.update({ where: { email: result.email }, data: { lastWelcomeSentAt: new Date() } });
      }
    } catch (err) {
      captureException(err, { endpoint: 'GET /api/subscribe/confirm' });
    }
  }

  return page(200, 'Subscription confirmed', 'You are subscribed', 'Thanks for confirming. Watch your inbox for the developer dispatch.', C.sky);
}
