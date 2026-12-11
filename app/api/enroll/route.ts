import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  requireAuthUser,
  resolveCourseBySlug,
  handleApiError,
  badRequestResponse,
  notFoundResponse,
  unauthorizedResponse,
} from '@/lib/auth-policy';
import { logger } from '@/lib/logger';

import { checkEnrollment } from '@/lib/payments/service';
import { publicCourseWhere } from '@/lib/courses/visibility';

// ─────────────────────────────────────────────
// GET /api/enroll?courseId=x
// Returns enrollment status for the current user
// ─────────────────────────────────────────────
export async function GET(req: NextRequest) {
  try {
    const dbUser = await requireAuthUser();

    const { searchParams } = new URL(req.url);
    const courseId = searchParams.get('courseId');

    const isPrivileged = dbUser.role === 'ADMIN' || dbUser.role === 'INSTRUCTOR';

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({
        isEnrolled: false,
        enrolledCourseIds: [],
        isAdmin: isPrivileged,
        isPrivileged,
      });
    }

    const enrollments = await prisma.enrollment.findMany({
      where: { userId: dbUser.id, paymentStatus: 'COMPLETED' },
      select: { courseId: true },
    });

    // courseId already stores the course slug (it's the Course primary key)
    const enrolledCourseIds = enrollments.map((e) => e.courseId);

    if (!courseId) {
      return NextResponse.json({
        enrolledCourseIds,
        isEnrolled: false,
        isAdmin: isPrivileged,
        isPrivileged,
      });
    }

    // Strict enrollment validation: must be an active, verified COMPLETED record
    const check = await checkEnrollment(dbUser.id, courseId);
    return NextResponse.json({
      isEnrolled: check.isEnrolled,
      enrolledCourseIds,
      isAdmin: isPrivileged,
      isPrivileged,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// ─────────────────────────────────────────────
// POST /api/enroll
// Enrolls in a free course, or records the enrollment for a paid course that has a verified
// COMPLETED order. Plan 4.3 (M-3): the amount and payment reference come from that order or the
// course price, never from the request body.
// ─────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const dbUser = await requireAuthUser();

    const body = await req.json().catch(() => null);
    const courseId = typeof body?.courseId === 'string' ? body.courseId : '';
    if (!courseId) {
      return badRequestResponse('Missing courseId');
    }

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({
        message: 'Enrolled successfully (no-DB mode)',
        enrollment: { userId: dbUser.id, courseId, progress: 0, paymentStatus: 'COMPLETED' },
      });
    }

    // Verify course exists and is published
    const course = await prisma.course.findUnique({
      where: { slug: courseId, ...publicCourseWhere },
      select: { slug: true, price: true, isComingSoon: true, releaseDate: true },
    });

    if (!course) {
      return notFoundResponse('Course not found or not currently available');
    }

    if ((course as any).isComingSoon && dbUser.role !== 'ADMIN' && dbUser.role !== 'INSTRUCTOR') {
      return badRequestResponse('This course is currently in Coming Soon mode and enrollment is locked. Please join the waitlist.');
    }

    const existing = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: dbUser.id, courseId } },
    });
    if (existing?.paymentStatus === 'COMPLETED') {
      // Already enrolled: nothing to change.
      return NextResponse.json({ message: 'Already enrolled', enrollment: existing }, { status: 200 });
    }

    // Paid courses need a verified COMPLETED order; its amount and reference are recorded.
    const isPaidCourse = Number(course.price) > 0;
    let payment: { amountPaid: unknown; transactionRef: string | null; orderId: string | null } = {
      amountPaid: 0,
      transactionRef: null,
      orderId: null,
    };
    if (isPaidCourse) {
      const order = await prisma.checkoutOrder.findFirst({
        where: { userId: dbUser.id, courseId, status: 'COMPLETED' },
        orderBy: { completedAt: 'desc' },
        select: { id: true, finalAmount: true, providerRef: true },
      });
      if (!order) {
        return badRequestResponse('Paid courses require a completed and verified checkout order. Direct paid enrollment is not allowed.');
      }
      payment = { amountPaid: order.finalAmount, transactionRef: order.providerRef || order.id, orderId: order.id };
    }

    const data = {
      paymentStatus: 'COMPLETED',
      amountPaid: payment.amountPaid as any,
      transactionRef: payment.transactionRef,
      ...(payment.orderId ? { orderId: payment.orderId } : {}),
    };
    const enrollment = await prisma.enrollment.upsert({
      where: { userId_courseId: { userId: dbUser.id, courseId } },
      update: data,
      create: { userId: dbUser.id, courseId, progress: 0, ...data },
    });

    logger.info('User enrolled', { userId: dbUser.id, courseId, paymentStatus: 'COMPLETED', paid: isPaidCourse });

    return NextResponse.json({ message: 'Enrolled successfully', enrollment }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
