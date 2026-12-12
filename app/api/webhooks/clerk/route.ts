import { Webhook } from 'svix';
import { headers } from 'next/headers';
import { WebhookEvent } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { captureException, captureAlert } from '@/lib/telemetry';
import { logger } from '@/lib/logger';
import {
  DEFAULT_AVATAR,
  displayName,
  joinedDateLabel,
  syncUserFromClerkWebhook,
} from '@/lib/auth/user-sync';
import { anonymizeUser } from '@/lib/users/anonymize';

const PLACEHOLDER_SECRET = 'whsec_placeholder_clerk_webhook_secret';
const MAX_PAYLOAD_SIZE_BYTES = 65536; // 64 KB

/**
 * POST /api/webhooks/clerk
 *
 * Cryptographically verified Clerk user lifecycle webhook.
 * Events handled: user.created, user.updated, user.deleted
 *
 * Security:
 *  - Svix HMAC-SHA256 signature verification (via Clerk SDK)
 *  - WebhookEvent table deduplication by svix-id (idempotent)
 *  - Placeholder secret detection → 503 + Retry-After (never 500)
 *  - Soft-delete on user.deleted (preserves enrollment + certificate data)
 *  - No internal error details exposed in response body
 */
export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET || process.env.WEBHOOK_SECRET;

  // ── Guard: placeholder or missing secret → 503 (retriable) ─────────────────
  const isPlaceholder = !WEBHOOK_SECRET || WEBHOOK_SECRET === PLACEHOLDER_SECRET;
  if (isPlaceholder) {
    captureAlert(
      'Clerk Webhook Secret Unconfigured',
      'CLERK_WEBHOOK_SECRET is missing or is a placeholder. User sync is disabled.',
    );
    return NextResponse.json(
      { error: 'Webhook processing temporarily unavailable.' },
      { status: 503, headers: { 'Retry-After': '60' } }
    );
  }

  // ── Payload size guard ──────────────────────────────────────────────────────
  const contentLength = req.headers.get('content-length');
  if (contentLength && parseInt(contentLength, 10) > MAX_PAYLOAD_SIZE_BYTES) {
    return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
  }

  // ── Extract Svix signature headers ─────────────────────────────────────────
  const headerPayload = await headers();
  const svix_id = headerPayload.get('svix-id');
  const svix_timestamp = headerPayload.get('svix-timestamp');
  const svix_signature = headerPayload.get('svix-signature');

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return NextResponse.json(
      { error: 'Missing required Svix signature headers' },
      { status: 400 }
    );
  }

  // ── Read raw body ───────────────────────────────────────────────────────────
  const rawBody = await req.text();
  if (rawBody.length > MAX_PAYLOAD_SIZE_BYTES) {
    return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
  }

  // ── Verify Svix HMAC signature ──────────────────────────────────────────────
  const wh = new Webhook(WEBHOOK_SECRET);
  let evt: WebhookEvent;
  try {
    evt = wh.verify(rawBody, {
      'svix-id': svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    }) as WebhookEvent;
  } catch (err) {
    captureAlert('Clerk Webhook Signature Invalid', 'Svix HMAC verification failed', { svix_id });
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
  }

  const eventType = evt.type;

  // ── Idempotency: skip already-processed events ──────────────────────────────
  try {
    const { prisma } = await import('@/lib/prisma');
    const existing = await prisma.webhookEvent.findUnique({
      where: { provider_eventId: { provider: 'CLERK', eventId: svix_id } },
    });
    if (existing) {
      return NextResponse.json({ received: true, idempotent: true });
    }

    // ── Route to event handlers ────────────────────────────────────────────────

    if (eventType === 'user.created' || eventType === 'user.updated') {
      const { id, email_addresses, first_name, last_name, username, image_url, created_at } = evt.data;

      const primary =
        email_addresses?.find((e) => e.id === evt.data.primary_email_address_id) || email_addresses?.[0];
      const primaryEmail = primary?.email_address;

      if (!primaryEmail) {
        logger.warn('Clerk webhook: user event has no primary email', { clerkId: id, eventType });
        return NextResponse.json({ message: 'Skipped: no primary email on user' }, { status: 200 });
      }

      // Plan 2.2 (N-8): link by email only for a verified address onto a row with no real
      // Clerk account; never replace another account's clerkId. Rules in lib/auth/user-sync.
      const result = await syncUserFromClerkWebhook(prisma, {
        clerkId: id,
        email: primaryEmail,
        emailVerified: primary?.verification?.status === 'verified',
        name: displayName(first_name, last_name, username),
        avatar: image_url || DEFAULT_AVATAR,
        joinedDate: joinedDateLabel(created_at),
      });

      if (result.status === 'conflict') {
        captureAlert('Clerk webhook: account not linked', result.reason, { clerkId: id, eventType });
        // 200 so Svix does not retry: the outcome is the same on every retry.
        return NextResponse.json({ message: `Skipped: ${result.reason}` }, { status: 200 });
      }

      logger.info('Clerk user synced', { clerkId: id, eventType, status: result.status });

    } else if (eventType === 'user.deleted') {
      const { id } = evt.data;

      if (id) {
        // Plan 7 (N-16): anonymize, keeping orders, enrollments and certificates; the email is
        // scrubbed, so a new account with the same address starts fresh (FU-13).
        const row = await prisma.user.findUnique({ where: { clerkId: id }, select: { id: true } });
        if (row) await anonymizeUser(prisma, row.id);

        logger.info('Clerk user anonymized', { clerkId: id, found: Boolean(row) });
      }
    }

    // ── Record processed event for deduplication ───────────────────────────────
    await prisma.webhookEvent.upsert({
      where: { provider_eventId: { provider: 'CLERK', eventId: svix_id } },
      create: {
        provider: 'CLERK',
        eventId: svix_id,
        eventType,
        payload: evt.data as any,
      },
      update: { eventType },
    }).catch((dedupeErr) => {
      // Non-fatal: event was processed successfully, deduplication record failed
      logger.warn('Non-fatal: Failed to persist Clerk WebhookEvent', { svix_id, dedupeErr });
    });

    return NextResponse.json({
      received: true,
      eventType,
      processed: true,
    });

  } catch (err: unknown) {
    captureException(err, { endpoint: 'POST /api/webhooks/clerk', eventType });
    return NextResponse.json({ error: 'Internal processing error' }, { status: 500 });
  }
}
