import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { calculatePromoDiscount } from '@/lib/payments/domain';
import { COURSES } from '@/lib/data';
import { requireAuthUser, AuthError } from '@/lib/auth-policy';
import { checkPromoRateLimit, recordInvalidPromoAttempt } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/client-ip';
import { publicCourseWhere } from '@/lib/courses/visibility';

export async function POST(req: NextRequest) {
  try {
    const dbUser = await requireAuthUser();

    const body = await req.json().catch(() => ({}));
    const { code, courseSlug } = body;

    if (!code || typeof code !== 'string') {
      return NextResponse.json({ isValid: false, error: 'Promo code is required' }, { status: 400 });
    }

    const cleanCode = code.trim().toUpperCase();

    // N-12: limited per student and per IP (not per code), with a lockout after repeated invalid codes.
    const ip = getClientIp(req.headers);
    const promoCheck = await checkPromoRateLimit(ip, dbUser.id);
    if (!promoCheck.allowed) {
      return NextResponse.json({ isValid: false, error: 'Too many promo code attempts. Please try again later.' }, { status: 429 });
    }

    // Determine course base price
    let basePrice = 0;
    if (courseSlug && process.env.DATABASE_URL) {
      const course = await prisma.course.findUnique({ where: { slug: courseSlug, ...publicCourseWhere } });
      if (course) {
        basePrice = Number(course.price);
      }
    }
    if (!basePrice && courseSlug) {
      const staticCourse = COURSES.find((c: any) => c.slug === courseSlug);
      if (staticCourse) {
        basePrice = staticCourse.price;
      }
    }

    let promoRecord = null;
    if (process.env.DATABASE_URL) {
      promoRecord = await prisma.promoCode.findUnique({
        where: { code: cleanCode },
        include: {
          usage: true,
          targetedCourses: true,
        },
      });
    }

    const result = calculatePromoDiscount({
      code: cleanCode,
      userId: dbUser.id,
      userEmail: dbUser.email,
      courseSlug: courseSlug || '',
      basePrice,
      promoRecord: promoRecord as any,
    });

    if (!result.isValid) {
      const { lockedOut } = await recordInvalidPromoAttempt(dbUser.id);
      if (lockedOut) {
        return NextResponse.json({ isValid: false, error: 'Too many invalid promo codes. Please try again later.' }, { status: 429 });
      }
      return NextResponse.json({
        isValid: false,
        error: result.error || 'Invalid or expired coupon code.',
      }, { status: 400 });
    }

    return NextResponse.json({
      isValid: true,
      code: result.code,
      discountType: result.discountType,
      discountValue: result.discountValue,
      calculatedDiscount: result.calculatedDiscount,
      finalPrice: result.finalPrice,
      isZeroValue: result.isZeroValue,
    });
  } catch (error: any) {
    if (error instanceof AuthError || error?.name === 'AuthError') {
      return NextResponse.json({ isValid: false, error: error.message }, { status: error.statusCode || 401 });
    }
    console.error('Error validating promo code:', error);
    return NextResponse.json({ isValid: false, error: 'Failed to validate promo code' }, { status: 500 });
  }
}

