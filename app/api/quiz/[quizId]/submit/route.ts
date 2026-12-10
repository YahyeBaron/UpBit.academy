import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  requireAuthUser,
  requireCourseAccess,
  handleApiError,
  badRequestResponse,
  notFoundResponse,
} from '@/lib/auth-policy';
import { logger } from '@/lib/logger';
import { recordLessonProgress } from '@/lib/learning/progress';
import { sendCertificateIssuedEvent } from '@/lib/learning/certificate-email';

// ─────────────────────────────────────────────────────────────────────────────
// Quiz attempt limit (audit L-7): at most QUIZ_ATTEMPT_LIMIT attempts per QUIZ_ATTEMPT_WINDOW_MS
// per student and quiz. Counted and recorded in one transaction under a per-(user, quiz)
// advisory lock, so parallel submissions cannot get past the limit.
// ─────────────────────────────────────────────────────────────────────────────
const QUIZ_ATTEMPT_LIMIT = 5;
const QUIZ_ATTEMPT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes

class AttemptLimitError extends Error {
  constructor(public retryAfterSeconds: number) {
    super('Too many quiz attempts');
  }
}

/**
 * POST /api/quiz/[quizId]/submit
 * Plan 3.1 (N-10): grades on the server; a failed attempt returns only the score (no per-question
 * results, so answers cannot be found by trial); a pass completes the lesson through the shared
 * progress module (progress and certificate in one place).
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ quizId: string }> }) {
  try {
    const dbUser = await requireAuthUser();
    const { quizId } = await params;

    const body = await req.json().catch(() => null);
    if (!body || !body.answers || typeof body.answers !== 'object' || Array.isArray(body.answers)) {
      return badRequestResponse('Invalid submission answers format');
    }
    const answers = body.answers as Record<string, unknown>;

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: 'Quizzes need the database' }, { status: 503 });
    }

    const quiz = await prisma.quiz.findUnique({
      where: { id: quizId },
      include: { questions: { include: { choices: true } } },
    });
    if (!quiz) return notFoundResponse('Quiz not found');

    // The quiz must belong to an existing lesson; access to that lesson's course is mandatory.
    const lesson = await prisma.lesson.findUnique({
      where: { id: quiz.lessonId },
      select: { id: true, section: { select: { courseId: true } } },
    });
    if (!lesson) return notFoundResponse('Quiz not found');
    const courseId = lesson.section.courseId;
    await requireCourseAccess(dbUser.id, dbUser.role, courseId);

    // ── Grade ────────────────────────────────────────────────────────────────
    let earnedPoints = 0;
    let totalPoints = 0;
    let correctCount = 0;
    const results: Record<string, { userChoiceId: string; isCorrect: boolean; correctChoiceId: string }> = {};
    for (const q of quiz.questions) {
      totalPoints += q.points;
      const correctChoice = q.choices.find((c) => c.isCorrect);
      const userChoiceId = typeof answers[q.id] === 'string' ? (answers[q.id] as string) : '';
      const isCorrect = Boolean(correctChoice && userChoiceId === correctChoice.id);
      if (isCorrect) {
        earnedPoints += q.points;
        correctCount++;
      }
      results[q.id] = { userChoiceId, isCorrect, correctChoiceId: correctChoice?.id || '' };
    }
    const score = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
    const passed = quiz.questions.length > 0 && score >= quiz.passingScore;

    // ── Record the attempt within the limit (atomic) ─────────────────────────
    let attemptId: string;
    try {
      attemptId = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${dbUser.id}), hashtext(${quizId}))`;
        const windowStart = new Date(Date.now() - QUIZ_ATTEMPT_WINDOW_MS);
        const recent = await tx.quizAttempt.findMany({
          where: { userId: dbUser.id, quizId, completedAt: { gte: windowStart } },
          orderBy: { completedAt: 'asc' },
          select: { completedAt: true },
        });
        if (recent.length >= QUIZ_ATTEMPT_LIMIT) {
          const retryMs = recent[0].completedAt.getTime() + QUIZ_ATTEMPT_WINDOW_MS - Date.now();
          throw new AttemptLimitError(Math.max(1, Math.ceil(retryMs / 1000)));
        }
        const attempt = await tx.quizAttempt.create({
          data: { quizId, userId: dbUser.id, score, passed },
          select: { id: true },
        });
        return attempt.id;
      });
    } catch (err) {
      if (err instanceof AttemptLimitError) {
        logger.warn('[Quiz Submit] Attempt limit reached', { userId: dbUser.id, quizId });
        return NextResponse.json(
          { error: 'Too many quiz attempts. Please wait before trying again.', retryAfterSeconds: err.retryAfterSeconds },
          { status: 429, headers: { 'Retry-After': String(err.retryAfterSeconds) } }
        );
      }
      throw err;
    }

    if (!passed) {
      // Only the score: no per-question results, no correct count.
      return NextResponse.json({ score, passed: false, passingScore: quiz.passingScore, attemptId });
    }

    // Pass: complete the lesson (and maybe the course) through the shared progress module.
    const progress = await recordLessonProgress(dbUser.id, courseId, lesson.id, {});
    if (progress.certificateIssued) await sendCertificateIssuedEvent(dbUser, courseId);

    return NextResponse.json({
      score,
      passed: true,
      passingScore: quiz.passingScore,
      earnedPoints,
      totalPoints,
      totalQuestions: quiz.questions.length,
      correctCount,
      results,
      attemptId,
      lessonCompleted: progress.completed,
      courseProgress: progress.courseProgress,
      certificateIssued: progress.certificateIssued,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
