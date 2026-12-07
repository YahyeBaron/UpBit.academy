/**
 * Public certificate lookup for /certificates/[id] (audit H-2, plan 3.4).
 * Finds a real Certificate by its ID or verification code; null when there is none.
 * There is no demo fallback: an unknown ID must 404, never render as "Digitally Verified".
 * Only what the public page shows is selected (no email).
 */
import { prisma } from '../prisma.ts';

export async function findPublicCertificate(idOrCode: string) {
  const key = (idOrCode || '').trim();
  if (!key || key.length > 200) return null;
  return prisma.certificate.findFirst({
    where: { OR: [{ id: key }, { verificationCode: key }] },
    select: {
      id: true,
      verificationCode: true,
      issuedAt: true,
      user: { select: { name: true } },
      course: { select: { title: true, slug: true, duration: true } },
    },
  });
}
