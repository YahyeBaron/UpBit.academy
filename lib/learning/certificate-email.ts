/**
 * Plan 3.1: after the shared progress module issues a certificate, queue the certificate email.
 * Non-fatal: the certificate exists either way.
 */
import { prisma } from '@/lib/prisma';
import { inngest } from '@/lib/inngest/client';
import { logger } from '@/lib/logger';

export async function sendCertificateIssuedEvent(user: { id: string; email: string | null }, courseId: string) {
  if (!user.email) return;
  try {
    const course = await prisma.course.findUnique({ where: { slug: courseId }, select: { title: true } });
    await inngest.send({
      name: 'certificate/generate',
      data: { userId: user.id, courseId, userEmail: user.email, courseTitle: course?.title || courseId },
    });
  } catch (err) {
    logger.warn('Non-fatal: certificate email dispatch skipped', { courseId, error: String(err) });
  }
}
