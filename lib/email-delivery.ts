/**
 * ════════════════════════════════════════════════════════════════
 * Email Delivery Persistence & Unsubscribe Security Layer
 * ════════════════════════════════════════════════════════════════
 * Provides durable delivery tracking, defensive table handling
 * (safely degrading if migrations are deferred), and signed tokens.
 */
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { captureAlert, captureException } from '@/lib/telemetry';
import { getAppUrl } from '@/lib/email-templates';

/**
 * Plan 7 (M-6): unsubscribe links are signed with their own secret, UNSUBSCRIBE_SECRET (at least
 * 32 characters), never with another service's key or a hardcoded string. Without it no
 * unsubscribe link is generated (emails still go out) and staff are alerted.
 */
export const MIN_UNSUBSCRIBE_SECRET_LENGTH = 32;

function unsubscribeSecret(): string | null {
  const s = process.env.UNSUBSCRIBE_SECRET?.trim();
  return s && s.length >= MIN_UNSUBSCRIBE_SECRET_LENGTH ? s : null;
}

/**
 * Links sent before M-6 were signed with the first of these keys that was set. They are still
 * accepted when verifying (never used to sign new links), so old emails keep working.
 */
function legacySecret(): string | null {
  return process.env.RESEND_API_KEY || process.env.CLERK_SECRET_KEY || process.env.SIFALO_WEBHOOK_SECRET || null;
}

let missingSecretReported = false;
function reportMissingSecret() {
  if (missingSecretReported) return;
  missingSecretReported = true;
  captureAlert('UNSUBSCRIBE_SECRET is not set', 'Emails are sent without unsubscribe links until it is configured (32+ characters).', {});
}

function sign(secret: string, email: string): string {
  return crypto.createHmac('sha256', secret).update(`unsubscribe:${email.trim().toLowerCase()}`).digest('hex');
}

/** Opaque HMAC token for one-click unsubscribe links; null when UNSUBSCRIBE_SECRET is not set. */
export function generateUnsubscribeToken(email: string): string | null {
  const secret = unsubscribeSecret();
  if (!secret) {
    reportMissingSecret();
    return null;
  }
  return sign(secret, email);
}

function tokensMatch(expected: string, token: string): boolean {
  const expectedBuf = Buffer.from(expected, 'hex');
  const receivedBuf = Buffer.from(token, 'hex');
  return expectedBuf.length === receivedBuf.length && crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

/** Verifies an unsubscribe token (timing-safe), against the current secret or the pre-M-6 key. */
export function verifyUnsubscribeToken(email: string, token: string): boolean {
  try {
    if (typeof token !== 'string' || !/^[0-9a-f]{64}$/i.test(token)) return false;
    const secret = unsubscribeSecret();
    if (secret && tokensMatch(sign(secret, email), token)) return true;
    const legacy = legacySecret();
    return Boolean(legacy && tokensMatch(sign(legacy, email), token));
  } catch {
    return false;
  }
}

/** The full unsubscribe URL for a recipient, or undefined when UNSUBSCRIBE_SECRET is not set. */
export function buildUnsubscribeUrl(email: string): string | undefined {
  const token = generateUnsubscribeToken(email);
  if (!token) return undefined;
  return `${getAppUrl()}/api/unsubscribe?email=${encodeURIComponent(email)}&token=${token}`;
}

export interface EmailDeliveryRecord {
  eventKey: string;
  recipient: string;
  category: 'TRANSACTIONAL' | 'LIFECYCLE' | 'MARKETING';
  template: string;
  entityType?: string;
  entityId?: string;
  status: 'QUEUED' | 'SENT' | 'DELIVERED' | 'BOUNCED' | 'COMPLAINED' | 'FAILED';
  providerMessageId?: string;
  lastError?: string;
}

/**
 * Defensively records email delivery status.
 * If the EmailDelivery table is not yet migrated in PostgreSQL, it gracefully
 * records to WebhookEvent or logs telemetry without failing the main transaction.
 */
export async function recordEmailDelivery(record: EmailDeliveryRecord): Promise<void> {
  const client = prisma as any;

  // Try writing to the official EmailDelivery model if available
  if (typeof client?.emailDelivery?.upsert === 'function') {
    try {
      await client.emailDelivery.upsert({
        where: { eventKey: record.eventKey },
        create: {
          eventKey: record.eventKey,
          recipient: record.recipient.toLowerCase(),
          category: record.category,
          template: record.template,
          entityType: record.entityType || null,
          entityId: record.entityId || null,
          status: record.status,
          provider: 'RESEND',
          providerMessageId: record.providerMessageId || null,
          lastError: record.lastError || null,
          sentAt: new Date(),
        },
        update: {
          status: record.status,
          providerMessageId: record.providerMessageId || null,
          lastError: record.lastError || null,
          attempts: { increment: 1 },
        },
      });
      return;
    } catch (dbErr: any) {
      // P2021: Table does not exist yet (migration deferred)
      const isMissingTable =
        dbErr?.code === 'P2021' ||
        String(dbErr?.message || '').includes('does not exist') ||
        String(dbErr?.message || '').includes('EmailDelivery');

      if (!isMissingTable) {
        captureException(dbErr, { context: 'recordEmailDelivery.upsert' });
      }
    }
  }

  // Fallback to WebhookEvent (which already exists in the live PostgreSQL schema)
  try {
    await prisma.webhookEvent.upsert({
      where: {
        provider_eventId: {
          provider: 'EMAIL_DELIVERY',
          eventId: record.eventKey,
        },
      },
      create: {
        provider: 'EMAIL_DELIVERY',
        eventId: record.eventKey,
        eventType: `${record.template}.${record.status.toLowerCase()}`,
        payload: {
          recipient: record.recipient.toLowerCase(),
          category: record.category,
          template: record.template,
          providerMessageId: record.providerMessageId,
          lastError: record.lastError,
          recordedAt: new Date().toISOString(),
        },
      },
      update: {
        eventType: `${record.template}.${record.status.toLowerCase()}`,
        payload: {
          recipient: record.recipient.toLowerCase(),
          category: record.category,
          template: record.template,
          providerMessageId: record.providerMessageId,
          lastError: record.lastError,
          updatedAt: new Date().toISOString(),
        },
      },
    });
  } catch (fallbackErr) {
    console.warn('[Email Delivery Fallback Warn]', fallbackErr);
  }
}

/**
 * Reconciles provider delivery webhooks with existing delivery records.
 */
export async function updateDeliveryStatusFromWebhook(params: {
  providerMessageId: string;
  status: 'DELIVERED' | 'BOUNCED' | 'COMPLAINED';
  recipient?: string;
  details?: Record<string, unknown>;
}): Promise<void> {
  const { providerMessageId, status, recipient, details } = params;
  const client = prisma as any;

  if (typeof client?.emailDelivery?.updateMany === 'function') {
    try {
      await client.emailDelivery.updateMany({
        where: { providerMessageId },
        data: {
          status,
          deliveredAt: status === 'DELIVERED' ? new Date() : undefined,
          lastError: status === 'BOUNCED' || status === 'COMPLAINED' ? JSON.stringify(details) : undefined,
        },
      });
    } catch {
      // Gracefully ignore missing table
    }
  }

  // Deactivate marketing subscriber on hard bounce or complaint
  if ((status === 'BOUNCED' || status === 'COMPLAINED') && recipient) {
    try {
      await prisma.newsletterSubscriber.updateMany({
        where: { email: recipient.toLowerCase() },
        data: { active: false },
      });
      captureAlert(
        `Email Suppression Triggered: ${status}`,
        `Subscriber ${recipient} marked inactive due to Resend ${status}.`,
        { recipient, providerMessageId }
      );
    } catch (err) {
      console.warn('[Subscriber Suppression Warn]', err);
    }
  }
}
