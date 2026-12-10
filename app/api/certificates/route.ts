import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  requireAuthUser,
  requireCourseAccess,
  handleApiError,
  badRequestResponse,
  notFoundResponse,
  serverErrorResponse,
} from '@/lib/auth-policy';
import { logger } from '@/lib/logger';
import { issueCertificateIfComplete } from '@/lib/learning/progress';

// ─────────────────────────────────────────────
// GET /api/certificates?code=x OR ?courseId=y
// - ?code=x: Public certificate verification (no auth required)
// - ?courseId=y: Authenticated certificate issuance/retrieval
// ─────────────────────────────────────────────
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const code = searchParams.get('code');
    const courseId = searchParams.get('courseId');

    if (!process.env.DATABASE_URL) {
      if (process.env.NODE_ENV === 'production') {
        return serverErrorResponse('Database connection not configured');
      }
      // Non-production fallback for local development without DB
      if (code) {
        return NextResponse.json({
          certificate: {
            id: 'mock-cert-id',
            verificationCode: code,
            issuedAt: new Date().toISOString(),
            studentName: 'Demo Student',
            courseTitle: 'Demo Course',
            courseSlug: 'demo-course',
            instructors: ['BitScholar Academy'],
          },
          isValid: true,
        });
      }
      return NextResponse.json({
        certificate: {
          id: 'mock-cert-id',
          verificationCode: 'CERT-DEMO-LOCAL-ONLY',
          issuedAt: new Date().toISOString(),
          user: { name: 'Demo Student', email: 'student@example.com' },
          course: { title: 'Demo Course', slug: courseId || 'demo-course', instructors: ['BitScholar Academy'] },
        },
      });
    }

    // ─────────────────────────────────────────
    // 1. PUBLIC CERTIFICATE VERIFICATION BY CODE
    // ─────────────────────────────────────────
    if (code) {
      const certificate = await prisma.certificate.findUnique({
        where: { verificationCode: code },
        include: {
          user: { select: { name: true, email: true, avatar: true } },
          course: { select: { title: true, slug: true, duration: true, instructors: true } },
        },
      });

      if (!certificate) {
        return notFoundResponse('Certificate not found or verification code is invalid');
      }

      return NextResponse.json({
        certificate: {
          id: certificate.id,
          verificationCode: certificate.verificationCode,
          issuedAt: certificate.issuedAt.toISOString(),
          studentName: certificate.user.name,
          courseTitle: certificate.course.title,
          courseSlug: certificate.course.slug,
          instructors: certificate.course.instructors,
        },
        isValid: true,
      });
    }

    // ─────────────────────────────────────────
    // 2. AUTHENTICATED CERTIFICATE ISSUANCE BY COURSE ID
    // ─────────────────────────────────────────
    if (courseId) {
      const dbUser = await requireAuthUser();

      // Enforce course access / active enrollment check
      await requireCourseAccess(dbUser.id, dbUser.role, courseId);

      // Plan 3.1: the shared issuer decides (completed enrollment, course offers certificates,
      // every lesson complete). No role bypass: a certificate always means the course was completed.
      const check = await issueCertificateIfComplete(prisma, dbUser.id, courseId);
      if (!check.issued) {
        const messages = {
          not_enrolled: 'Certificates are issued to enrolled students',
          no_certificate: 'Certificates are not available for this course',
          no_lessons: 'This course has no lessons yet',
          incomplete: `Course completion requirements not fulfilled (${check.completedCount}/${check.totalLessons} lessons completed)`,
        } as const;
        logger.warn('Certificate not issued', { userId: dbUser.id, courseId, reason: check.reason });
        return badRequestResponse(messages[check.reason]);
      }

      const certificate = await prisma.certificate.findUniqueOrThrow({
        where: { id: check.certificateId },
        include: {
          user: { select: { name: true, email: true } },
          course: { select: { title: true, slug: true, instructors: true } },
        },
      });
      return NextResponse.json({ certificate }, { status: check.created ? 201 : 200 });
    }

    return badRequestResponse('Missing code or courseId query parameter');
  } catch (error) {
    return handleApiError(error);
  }
}
