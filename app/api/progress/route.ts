import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  requireAuthUser,
  requireCourseAccess,
  validateLessonRelationship,
  handleApiError,
  badRequestResponse,
  privateJsonResponse,
} from '@/lib/auth-policy';
import { logger } from '@/lib/logger';
import { trackServerEvent, ANALYTICS_EVENTS } from '@/lib/posthog';
import { recordLessonProgress } from '@/lib/learning/progress';
import { sendCertificateIssuedEvent } from '@/lib/learning/certificate-email';

// ─────────────────────────────────────────────
// GET /api/progress?courseId=x
// Strictly read-only: returns completed lesson IDs, positions, and
// server-calculated progress. Does NOT perform any database writes.
// ─────────────────────────────────────────────
export async function GET(req: NextRequest) {
  try {
    const dbUser = await requireAuthUser();

    const { searchParams } = new URL(req.url);
    const courseId = searchParams.get('courseId');
    if (!courseId) {
      return badRequestResponse('Missing courseId parameter');
    }

    // Verify user enrollment or admin status
    await requireCourseAccess(dbUser.id, dbUser.role, courseId);

    if (!process.env.DATABASE_URL) {
      return privateJsonResponse({
        completedLessonIds: [],
        courseProgress: 0,
        lessonProgress: [],
        totalLessons: 0,
      });
    }

    // Fetch total eligible lessons for course
    const totalLessons = await prisma.lesson.count({
      where: {
        section: { courseId },
      },
    });

    // Fetch user lesson progress records
    const records = await prisma.lessonProgress.findMany({
      where: { userId: dbUser.id, courseId },
      select: {
        lessonId: true,
        completed: true,
        watchedPct: true,
        lastPositionSeconds: true,
        durationSeconds: true,
        completedAt: true,
      },
    });

    const completedLessonIds = records
      .filter((r) => r.completed)
      .map((r) => r.lessonId);

    // Calculate server-authoritative progress
    const serverProgress =
      totalLessons > 0 ? Math.min(100, Math.round((completedLessonIds.length / totalLessons) * 100)) : 0;

    // Read enrollment progress without writing (GET must be idempotent).
    // Any drift between enrollment.progress and serverProgress is reconciled
    // the next time the learner POSTs a progress update.
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: dbUser.id, courseId } },
      select: { progress: true },
    });

    return privateJsonResponse({
      completedLessonIds,
      courseProgress: Math.max(enrollment?.progress ?? 0, serverProgress),
      lessonProgress: records,
      totalLessons,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// ─────────────────────────────────────────────
// POST /api/progress
// Progress report from the player or a "Mark complete" press. The server decides completion
// from its own evidence (plan 3.1, H-1): see lib/learning/progress.ts. Client fields such as
// `completed`, `explicitComplete` and `watchedPct` are not trusted.
// ─────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const dbUser = await requireAuthUser();

    // Parse body robustly (handles standard fetch as well as sendBeacon text/json blobs)
    let body: Record<string, unknown> | null = null;
    const contentType = req.headers.get('content-type') || '';
    try {
      if (contentType.includes('application/json')) {
        body = await req.json();
      } else {
        const text = await req.text();
        body = text ? JSON.parse(text) : {};
      }
    } catch (parseErr) {
      logger.warn('Failed to parse progress update body', { error: String(parseErr) });
      return badRequestResponse('Invalid JSON payload');
    }

    const courseId = typeof body?.courseId === 'string' ? body.courseId : '';
    const lessonId = typeof body?.lessonId === 'string' ? body.lessonId : '';
    if (!courseId || !lessonId) {
      return badRequestResponse('Missing required courseId or lessonId');
    }

    await requireCourseAccess(dbUser.id, dbUser.role, courseId);
    await validateLessonRelationship(courseId, lessonId);

    if (!process.env.DATABASE_URL) {
      return privateJsonResponse({ message: 'Progress not stored (no database)', completed: false });
    }

    const result = await recordLessonProgress(dbUser.id, courseId, lessonId, {
      positionSeconds: body?.positionSeconds ?? body?.videoTime,
      durationSeconds: body?.durationSeconds,
      markComplete: body?.markComplete === true || body?.explicitComplete === true,
    });

    if (result.certificateIssued) await sendCertificateIssuedEvent(dbUser, courseId);

    if (result.newlyCompleted) {
      await trackServerEvent(ANALYTICS_EVENTS.LESSON_COMPLETED, dbUser.id, {
        courseId,
        lessonId,
        courseProgress: result.courseProgress,
        watchedPct: result.watchedPct,
      });
    }

    return privateJsonResponse({
      message: 'Progress updated',
      completed: result.completed,
      ...(result.notCompletedReason ? { notCompletedReason: result.notCompletedReason } : {}),
      completionRule: result.rule,
      lastPositionSeconds: result.lastPositionSeconds,
      watchedPct: result.watchedPct,
      courseProgress: result.courseProgress,
      completedCount: result.completedCount,
      totalLessons: result.totalLessons,
      certificateIssued: result.certificateIssued,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
