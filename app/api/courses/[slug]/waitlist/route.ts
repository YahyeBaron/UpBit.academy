import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentDbUserAsync } from '@/lib/db-data';
import { z } from 'zod';
import { checkPublicApiRateLimit } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/client-ip';
import { logger } from '@/lib/logger';

/**
 * Plan 7 (N-14): the waitlist never reveals whether an email address is on it, except the
 * signed-in user's own address; requests are rate limited per IP; errors are generic (details
 * are logged on the server only).
 */

const WaitlistJoinSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address')
    .transform((val) => val.toLowerCase()),
  name: z.string().trim().max(100).optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const limit = await checkPublicApiRateLimit(`waitlist:${getClientIp(req.headers)}`);
    if (!limit.allowed) {
      return NextResponse.json({ error: 'Too many requests. Please try again in a minute.' }, { status: 429 });
    }
    const body = await req.json().catch(() => null);

    const parseResult = WaitlistJoinSchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json(
        { error: parseResult.error.issues?.[0]?.message || 'Invalid input data' },
        { status: 400 }
      );
    }

    const { email, name } = parseResult.data;

    // Optional auth user check
    const authUser = await getCurrentDbUserAsync().catch(() => null);

    if (process.env.DATABASE_URL) {
      const courses: any = await prisma.$queryRaw`
        SELECT "slug", "title", "isPublished", "isComingSoon", "releaseDate"
        FROM "Course"
        WHERE "slug" = ${slug} AND "isDeleted" = false AND "isPublished" = true -- plan 3.3 (N-4)
        LIMIT 1
      `;
      const course = courses?.[0];

      if (!course) {
        return NextResponse.json({ error: 'Course not found' }, { status: 404 });
      }

      // Check if already on waitlist
      const existing: any = await prisma.$queryRaw`
        SELECT "id" FROM "CourseWaitlist"
        WHERE "courseId" = ${slug} AND "email" = ${email}
        LIMIT 1
      `;

      const countResult: any = await prisma.$queryRaw`
        SELECT COUNT(*)::int as count FROM "CourseWaitlist" WHERE "courseId" = ${slug}
      `;
      const currentCount = Number(countResult?.[0]?.count ?? 0);

      // Only the signed-in owner of this address may learn it was already on the list.
      const ownsEmail = Boolean(authUser?.email && authUser.email.toLowerCase() === email);
      if (existing && existing.length > 0 && !ownsEmail) {
        return NextResponse.json({
          success: true,
          alreadyJoined: false,
          message: 'Successfully joined the waitlist! We will notify you when enrollment opens.',
          waitlistCount: currentCount,
        });
      }
      if (existing && existing.length > 0) {
        return NextResponse.json({
          success: true,
          alreadyJoined: true,
          message: "You're already on the priority waitlist for this course!",
          waitlistCount: currentCount,
        });
      }

      // Insert new waitlist entry
      const newId = crypto.randomUUID();
      const userName = name || authUser?.name || null;
      const userId = authUser?.id || null;

      await prisma.$executeRaw`
        INSERT INTO "CourseWaitlist" ("id", "courseId", "email", "name", "userId", "createdAt")
        VALUES (${newId}, ${slug}, ${email}, ${userName}, ${userId}, NOW())
        ON CONFLICT ("courseId", "email") DO NOTHING
      `;

      return NextResponse.json({
        success: true,
        alreadyJoined: false,
        message: 'Successfully joined the waitlist! We will notify you when enrollment opens.',
        waitlistCount: currentCount + 1,
      });
    }

    // Fallback if no DATABASE_URL configured
    return NextResponse.json({
      success: true,
      alreadyJoined: false,
      message: 'Successfully joined the waitlist!',
      waitlistCount: 42,
    });
  } catch (error: unknown) {
    logger.error('Error joining waitlist', error);
    return NextResponse.json({ error: 'Failed to join waitlist. Please try again.' }, { status: 500 });
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const limit = await checkPublicApiRateLimit(`waitlist:${getClientIp(req.headers)}`);
    if (!limit.allowed) {
      return NextResponse.json({ error: 'Too many requests. Please try again in a minute.' }, { status: 429 });
    }
    const authUser = await getCurrentDbUserAsync().catch(() => null);

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({
        waitlistCount: 0,
        isUserWaitlisted: false,
      });
    }

    const countResult: any = await prisma.$queryRaw`
      SELECT COUNT(*)::int as count FROM "CourseWaitlist" WHERE "courseId" = ${slug}
    `;
    const count = Number(countResult?.[0]?.count ?? 0);

    let isUserWaitlisted = false;
    // Only the signed-in user's own address is checked; an ?email= parameter is ignored.
    const targetEmail = authUser?.email?.toLowerCase();

    if (targetEmail) {
      const entry: any = await prisma.$queryRaw`
        SELECT "id" FROM "CourseWaitlist"
        WHERE "courseId" = ${slug} AND "email" = ${targetEmail}
        LIMIT 1
      `;
      isUserWaitlisted = Boolean(entry && entry.length > 0);
    }

    return NextResponse.json({
      waitlistCount: count,
      isUserWaitlisted,
    });
  } catch (error: unknown) {
    logger.error('Error checking waitlist status', error);
    return NextResponse.json(
      { error: 'Failed to check waitlist status' },
      { status: 500 }
    );
  }
}
