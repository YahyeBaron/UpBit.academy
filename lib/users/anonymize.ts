/**
 * Plan 7 (audit N-16): deleting a user anonymizes them instead of erasing their history.
 *
 * Kept (attached to an anonymous "Deleted user"): orders, promo usages, payment events,
 * enrollments, certificates, learning progress, quiz attempts and discussion posts (so other
 * students' replies and the revenue history survive).
 * Removed: private notes, avatar uploads, waitlist and newsletter entries, email preferences and
 * unsent emails. Scrubbed: email, name, avatar, Clerk and tutor-profile links; logged email
 * deliveries keep the event but lose the address.
 *
 * Used by the admin "Delete user" action and the Clerk `user.deleted` webhook. Idempotent.
 */
import type { prisma as appPrisma } from '@/lib/prisma';
import { DEFAULT_AVATAR } from '@/lib/auth/user-sync';

type Db = typeof appPrisma;

export const DELETED_USER_NAME = 'Deleted user';
export const anonymizedEmail = (userId: string) => `deleted+${userId}@deleted.invalid`;

export type AnonymizeResult = { status: 'anonymized' | 'already' | 'not_found'; previousEmail?: string };

export async function anonymizeUser(db: Db, userId: string): Promise<AnonymizeResult> {
  return db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId }, select: { id: true, email: true, role: true } });
    if (!user) return { status: 'not_found' as const };
    const placeholder = anonymizedEmail(user.id);
    if (user.role === 'DELETED' && user.email === placeholder) return { status: 'already' as const };

    const email = user.email.toLowerCase();
    await tx.note.deleteMany({ where: { userId } });
    await tx.uploadedFile.deleteMany({ where: { userId, courseId: null } }); // avatar uploads
    await tx.courseWaitlist.deleteMany({ where: { OR: [{ userId }, { email }] } });
    await tx.newsletterSubscriber.deleteMany({ where: { email } });
    await tx.emailPreference.deleteMany({ where: { email } });
    await tx.emailOutbox.deleteMany({ where: { recipient: email, status: { in: ['PENDING', 'PROCESSING', 'FAILED'] } } });
    await tx.emailOutbox.updateMany({ where: { recipient: email }, data: { recipient: placeholder } });
    await tx.emailDelivery.updateMany({ where: { recipient: email }, data: { recipient: placeholder } });

    await tx.user.update({
      where: { id: userId },
      data: {
        role: 'DELETED',
        email: placeholder,
        name: DELETED_USER_NAME,
        avatar: DEFAULT_AVATAR,
        clerkId: null,
        instructorId: null,
      },
    });
    return { status: 'anonymized' as const, previousEmail: user.email };
  }, { maxWait: 15000, timeout: 30000 }); // about 10 steps; same limits as the payment transactions
}
