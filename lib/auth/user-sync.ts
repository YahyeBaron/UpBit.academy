/**
 * Plan 2.2 (audit N-7, N-8): how a Clerk account maps onto a `User` row.
 *
 * N-7: reading the current user used to upsert on every request, so a name or avatar the student
 * set in the app was overwritten by Clerk's values on the next page load. Reads now only read;
 * a row is created once, when it is missing.
 *
 * N-8: when a Clerk account's email matched an existing row, the account was linked to that row
 * with no checks, so anyone who could put an address on a Clerk account (unverified) could take
 * over the matching student. Linking by email now needs a verified Clerk email and a row that has
 * no real Clerk account yet (`clerkId` null, or a `manual_` placeholder set by an admin).
 */
import type { prisma as appPrisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

export const DEFAULT_AVATAR = '/assets/w-rc.jpg';

/** The user-sync fields of a Clerk user, from `currentUser()` or a webhook payload. */
export type ClerkIdentity = {
  clerkId: string;
  email: string;
  emailVerified: boolean;
  name: string;
  avatar: string;
  joinedDate: string;
};

export type SyncResult<T> =
  | { status: 'found' | 'created' | 'linked' | 'updated'; user: T }
  | { status: 'conflict'; reason: string };

/** Placeholder Clerk IDs created by the admin "manual enrollment" flow. */
export function isPlaceholderClerkId(clerkId: string | null | undefined): boolean {
  return !clerkId || clerkId.startsWith('manual_');
}

/** May a Clerk account be linked onto an existing row that has the same email? */
export function canLinkByEmail(existingClerkId: string | null | undefined, emailVerified: boolean): boolean {
  return emailVerified && isPlaceholderClerkId(existingClerkId);
}

/** Avatars that came from Clerk (or the default), which Clerk may keep in sync. Uploads are kept. */
export function isClerkManagedAvatar(avatar: string | null | undefined): boolean {
  if (!avatar || avatar === DEFAULT_AVATAR) return true;
  try {
    const host = new URL(avatar).hostname;
    return host === 'img.clerk.com' || host.endsWith('.clerk.com') || host.endsWith('.clerk.dev');
  } catch {
    return false;
  }
}

export function displayName(first?: string | null, last?: string | null, username?: string | null): string {
  return `${first || ''} ${last || ''}`.trim() || username || 'Student';
}

export function joinedDateLabel(createdAt?: number | Date | null): string {
  const date = createdAt ? new Date(createdAt) : new Date();
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

type Db = Pick<typeof appPrisma, 'user'>;

function isUniqueViolation(err: unknown): boolean {
  return (err as { code?: string } | null)?.code === 'P2002';
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  return `${(local || '').slice(0, 2)}***@${domain || ''}`;
}

/**
 * Read path (every request): find the row by Clerk ID, create it when missing, link by email only
 * when `canLinkByEmail` allows it. Never overwrites name, avatar or email of an existing row.
 */
export async function findOrCreateUserForClerk<T>(
  db: Db,
  identity: ClerkIdentity,
  query: { include?: object; select?: object } = {}
): Promise<SyncResult<T>> {
  const user = db.user as unknown as {
    findUnique(args: object): Promise<(T & { id: string; clerkId: string | null }) | null>;
    create(args: object): Promise<T>;
    update(args: object): Promise<T>;
  };

  const existing = await user.findUnique({ where: { clerkId: identity.clerkId }, ...query });
  if (existing) return { status: 'found', user: existing };

  try {
    const created = await user.create({
      data: {
        clerkId: identity.clerkId,
        email: identity.email,
        name: identity.name,
        avatar: identity.avatar,
        role: 'student',
        joinedDate: identity.joinedDate,
      },
      ...query,
    });
    return { status: 'created', user: created };
  } catch (err) {
    if (!isUniqueViolation(err)) throw err;
  }

  // A concurrent request may have created the row for this Clerk ID.
  const raced = await user.findUnique({ where: { clerkId: identity.clerkId }, ...query });
  if (raced) return { status: 'found', user: raced };

  // Otherwise the email belongs to another row.
  return linkByEmail(db, identity, query);
}

async function linkByEmail<T>(db: Db, identity: ClerkIdentity, query: { include?: object; select?: object }) {
  const user = db.user as unknown as {
    findUnique(args: object): Promise<{ id: string; clerkId: string | null } | null>;
    updateMany(args: object): Promise<{ count: number }>;
    findUniqueOrThrow(args: object): Promise<T>;
  };

  const owner = await user.findUnique({ where: { email: identity.email }, select: { id: true, clerkId: true } });
  if (!owner) return { status: 'conflict', reason: 'email row vanished during sync' } as const;

  if (!canLinkByEmail(owner.clerkId, identity.emailVerified)) {
    const reason = identity.emailVerified ? 'email belongs to another Clerk account' : 'email is not verified';
    logger.warn('User sync: refused to link Clerk account by email', {
      clerkId: identity.clerkId,
      userId: owner.id,
      email: maskEmail(identity.email),
      reason,
    });
    return { status: 'conflict', reason } as const;
  }

  // Conditional update: only succeeds while the row still has no real Clerk account.
  const { count } = await user.updateMany({
    where: {
      id: owner.id,
      OR: [{ clerkId: null }, { clerkId: { startsWith: 'manual_' } }],
    },
    data: { clerkId: identity.clerkId },
  });
  if (count !== 1) return { status: 'conflict', reason: 'row was linked concurrently' } as const;

  logger.info('User sync: linked Clerk account to existing user by verified email', {
    clerkId: identity.clerkId,
    userId: owner.id,
  });
  const linked = await user.findUniqueOrThrow({ where: { id: owner.id }, ...query });
  return { status: 'linked', user: linked } as const;
}

/**
 * Webhook path (`user.created` / `user.updated`): same linking rules as the read path, then keeps
 * the row in step with Clerk. The name follows Clerk (the profile page saves names to Clerk too);
 * the avatar follows Clerk only while it is a Clerk or default image, so an uploaded one is kept;
 * the email changes only to a verified address that no other row uses.
 */
export async function syncUserFromClerkWebhook(db: Db, identity: ClerkIdentity) {
  const result = await findOrCreateUserForClerk<{
    id: string;
    email: string;
    name: string;
    avatar: string;
  }>(db, identity, { select: { id: true, email: true, name: true, avatar: true } });
  if (result.status === 'conflict' || result.status === 'created') return result;

  const current = result.user;
  const data: { name?: string; avatar?: string; email?: string } = {};
  if (current.name !== identity.name) data.name = identity.name;
  if (current.avatar !== identity.avatar && isClerkManagedAvatar(current.avatar)) data.avatar = identity.avatar;

  if (current.email !== identity.email && identity.emailVerified) {
    const taken = await db.user.findUnique({ where: { email: identity.email }, select: { id: true } });
    if (taken) {
      logger.warn('User sync: new Clerk email already used by another user; email not changed', {
        clerkId: identity.clerkId,
        userId: current.id,
        email: maskEmail(identity.email),
      });
    } else {
      data.email = identity.email;
    }
  }

  if (Object.keys(data).length === 0) return result;
  const updated = await db.user.update({
    where: { id: current.id },
    data,
    select: { id: true, email: true, name: true, avatar: true },
  });
  return { status: 'updated', user: updated } as const;
}
