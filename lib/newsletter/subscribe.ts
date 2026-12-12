/**
 * Plan 8 (audit N-28): newsletter double opt-in.
 *
 * - Signing up (or re-subscribing an unsubscribed address) never activates anything: it sends a
 *   confirmation link (valid 7 days) and the address is subscribed only when the link is clicked.
 * - The answer is the same for every address, so the form does not reveal who is subscribed.
 * - Only the SHA-256 of the link's token is stored. A new link is not sent more than once every
 *   2 minutes per address (no mail-bombing through the form).
 * - Addresses already active (including subscribers from before N-28) are left as they are.
 */
import crypto from 'node:crypto';
import type { prisma as appPrisma } from '@/lib/prisma';

type Db = Pick<typeof appPrisma, 'newsletterSubscriber'>;

export const CONFIRM_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const RESEND_COOLDOWN_MS = 2 * 60 * 1000;
export const NEUTRAL_MESSAGE = 'Check your inbox: we sent a link to confirm your subscription.';

export const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex');

export type SubscribeOutcome =
  | { action: 'sent'; token: string }
  | { action: 'cooldown' | 'already_active' };

/** Records the request and returns a fresh confirmation token to email, unless none should be sent. */
export async function requestSubscription(db: Db, email: string, now = new Date()): Promise<SubscribeOutcome> {
  const existing = await db.newsletterSubscriber.findUnique({
    where: { email },
    select: { active: true, confirmTokenExpiresAt: true },
  });
  if (existing?.active) return { action: 'already_active' };

  const issuedAt = existing?.confirmTokenExpiresAt ? existing.confirmTokenExpiresAt.getTime() - CONFIRM_TTL_MS : 0;
  if (issuedAt && now.getTime() - issuedAt < RESEND_COOLDOWN_MS) return { action: 'cooldown' };

  const token = crypto.randomBytes(32).toString('hex');
  const data = { confirmTokenHash: hashToken(token), confirmTokenExpiresAt: new Date(now.getTime() + CONFIRM_TTL_MS) };
  await db.newsletterSubscriber.upsert({
    where: { email },
    create: { email, active: false, consentSource: 'website_subscribe_double_optin', ...data },
    update: data, // stays inactive until confirmed
  });
  return { action: 'sent', token };
}

export type ConfirmOutcome =
  | { status: 'confirmed'; email: string; firstTime: boolean }
  | { status: 'invalid' | 'expired' };

/** Activates the subscription the token belongs to. Tokens work once. */
export async function confirmSubscription(db: Db, token: string, now = new Date()): Promise<ConfirmOutcome> {
  if (typeof token !== 'string' || !/^[0-9a-f]{64}$/i.test(token)) return { status: 'invalid' };
  const row = await db.newsletterSubscriber.findUnique({
    where: { confirmTokenHash: hashToken(token) },
    select: { id: true, email: true, confirmTokenExpiresAt: true, confirmedAt: true, lastWelcomeSentAt: true },
  });
  if (!row) return { status: 'invalid' };
  if (!row.confirmTokenExpiresAt || row.confirmTokenExpiresAt.getTime() < now.getTime()) return { status: 'expired' };

  await db.newsletterSubscriber.update({
    where: { id: row.id },
    data: { active: true, confirmedAt: row.confirmedAt ?? now, confirmTokenHash: null, confirmTokenExpiresAt: null },
  });
  return { status: 'confirmed', email: row.email, firstTime: !row.lastWelcomeSentAt };
}
