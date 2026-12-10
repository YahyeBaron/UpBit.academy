/**
 * Plan 3.1 (audit H-1, N-10, N-22): the server decides lesson completion, course progress and
 * certificates. One module, used by /api/progress, quiz submit, /api/certificates and the
 * certificate job.
 *
 * Completion rules (from evidence the server holds, never from a client flag):
 * - Video lesson with a video: complete when the credited watch time reaches 90% of the video's
 *   length. Watch time is credited only as fast as real time allows (up to 2x speed), so
 *   reporting the end position, or a huge position jump, does not complete the lesson.
 * - Quiz lesson with a quiz: complete when the student has a passing attempt.
 * - Lessons without a video (or quiz) and projects: the student marks them complete.
 * Completion never goes back to "not complete".
 *
 * Certificates: only when every lesson of the course is complete, the student has a completed
 * enrollment, and the course offers certificates.
 */
import crypto from 'node:crypto';
import { prisma } from '@/lib/prisma';
import { parseDurationSeconds } from '@/lib/course-stats';
import { fetchMuxDurationSeconds } from '@/lib/mux-duration';
import { logger } from '@/lib/logger';

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];
type Db = Tx | typeof prisma;

export const COMPLETE_AT_FRACTION = 0.9;
/** Fastest playback speed the player offers. */
export const MAX_PLAYBACK_RATE = 2;
/** Allowance per heartbeat for network delay and timer jitter. */
export const HEARTBEAT_SLACK_SECONDS = 5;
/**
 * Longest gap between heartbeats that still counts as watching. The player reports every few
 * seconds while playing; a long gap (tab left open, then a jump to the end) credits at most this.
 */
export const MAX_HEARTBEAT_GAP_SECONDS = 60;
/** Used only when the server cannot learn a video's length; the client's value is never trusted below it. */
export const MIN_ASSUMED_DURATION_SECONDS = 60;

export type CompletionRule = 'watch' | 'quiz' | 'manual';

export function completionRule(lesson: { type: string; muxPlaybackId: string | null; hasQuiz: boolean }): CompletionRule {
  if (lesson.type === 'video' && lesson.muxPlaybackId?.trim()) return 'watch';
  if (lesson.type === 'quiz' && lesson.hasQuiz) return 'quiz';
  return 'manual';
}

/**
 * Seconds of new playback to credit for one heartbeat: the forward movement of the position,
 * but no more than the wall-clock time since the previous heartbeat allows (capped, see above).
 */
export function creditWatchSeconds(i: {
  previousPosition: number;
  newPosition: number;
  secondsSinceLastUpdate: number | null;
}): number {
  const advance = i.newPosition - i.previousPosition;
  if (!(advance > 0)) return 0;
  const elapsed =
    i.secondsSinceLastUpdate !== null && i.secondsSinceLastUpdate > 0
      ? Math.min(i.secondsSinceLastUpdate, MAX_HEARTBEAT_GAP_SECONDS)
      : 0;
  return Math.min(advance, elapsed * MAX_PLAYBACK_RATE + HEARTBEAT_SLACK_SECONDS);
}

export function isWatchComplete(watchedSeconds: number, durationSeconds: number): boolean {
  return durationSeconds > 0 && watchedSeconds >= durationSeconds * COMPLETE_AT_FRACTION;
}

export function progressPercent(completed: number, total: number): number {
  return total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;
}

/**
 * The video's length as the server knows it: the lesson's stored duration (read from Mux when
 * the course is saved), else Mux itself, else the client's value but never below a minimum.
 */
export async function resolveVideoDurationSeconds(
  lesson: { id: string; duration: string | null; muxPlaybackId: string | null },
  clientDuration: number | null
): Promise<number> {
  const stored = parseDurationSeconds(lesson.duration);
  if (stored && stored > 0) return stored;
  const fromMux = await fetchMuxDurationSeconds(lesson.muxPlaybackId).catch(() => null);
  if (fromMux && fromMux > 0) return fromMux;
  logger.warn('Progress: video length unknown on the server; using a floor', { lessonId: lesson.id });
  return Math.max(MIN_ASSUMED_DURATION_SECONDS, clientDuration && Number.isFinite(clientDuration) ? clientDuration : 0);
}

function finiteNonNegative(n: unknown): number | null {
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : null;
}

/** Recounts the course progress for one student. Never lowers it (curriculum edits recount separately). */
export async function recalculateEnrollmentProgress(db: Db, userId: string, courseId: string) {
  const [totalLessons, completedCount, enrollment] = await Promise.all([
    db.lesson.count({ where: { section: { courseId } } }),
    db.lessonProgress.count({ where: { userId, courseId, completed: true, lesson: { section: { courseId } } } }),
    db.enrollment.findUnique({ where: { userId_courseId: { userId, courseId } }, select: { id: true, progress: true } }),
  ]);
  const computed = progressPercent(completedCount, totalLessons);
  let courseProgress = computed;
  if (enrollment) {
    courseProgress = Math.max(enrollment.progress, computed);
    if (courseProgress !== enrollment.progress) {
      await db.enrollment.update({ where: { id: enrollment.id }, data: { progress: courseProgress } });
    }
  }
  return { totalLessons, completedCount, courseProgress };
}

/** Format CERT-XXXX-XXXX-XXXX-XXXX (64 random bits). */
export function generateVerificationCode(): string {
  const hex = crypto.randomBytes(8).toString('hex').toUpperCase();
  return `CERT-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}`;
}

export type CertificateCheck =
  | { issued: true; created: boolean; certificateId: string }
  | { issued: false; reason: 'not_enrolled' | 'no_certificate' | 'incomplete' | 'no_lessons'; completedCount: number; totalLessons: number };

/**
 * The only place that creates a Certificate. Issues one when the student has a completed
 * enrollment, the course offers certificates, and every lesson is complete. Idempotent.
 */
export async function issueCertificateIfComplete(db: Db, userId: string, courseId: string): Promise<CertificateCheck> {
  const existing = await db.certificate.findUnique({ where: { userId_courseId: { userId, courseId } }, select: { id: true } });
  if (existing) return { issued: true, created: false, certificateId: existing.id };

  const [enrollment, course, totalLessons, completedCount] = await Promise.all([
    db.enrollment.findUnique({ where: { userId_courseId: { userId, courseId } }, select: { paymentStatus: true } }),
    db.course.findUnique({ where: { slug: courseId }, select: { hasCertificate: true } }),
    db.lesson.count({ where: { section: { courseId } } }),
    db.lessonProgress.count({ where: { userId, courseId, completed: true, lesson: { section: { courseId } } } }),
  ]);
  const counts = { completedCount, totalLessons };
  if (enrollment?.paymentStatus !== 'COMPLETED') return { issued: false, reason: 'not_enrolled', ...counts };
  if (!course || course.hasCertificate === false) return { issued: false, reason: 'no_certificate', ...counts };
  if (totalLessons === 0) return { issued: false, reason: 'no_lessons', ...counts };
  if (completedCount < totalLessons) return { issued: false, reason: 'incomplete', ...counts };

  const cert = await db.certificate.upsert({
    where: { userId_courseId: { userId, courseId } },
    update: {},
    create: { userId, courseId, verificationCode: generateVerificationCode() },
    select: { id: true },
  });
  logger.info('Certificate issued', { userId, courseId, certificateId: cert.id });
  return { issued: true, created: true, certificateId: cert.id };
}

export type ProgressReport = {
  /** Current playback position (seconds). Omit for non-video updates. */
  positionSeconds?: unknown;
  /** The player's reported length; used only when the server cannot learn it. */
  durationSeconds?: unknown;
  /** The student pressed "Mark complete". Honoured only for lessons completed manually. */
  markComplete?: boolean;
};

export type ProgressResult = {
  completed: boolean;
  /** Why a requested completion was not granted. */
  notCompletedReason?: 'watch_more' | 'pass_quiz';
  rule: CompletionRule;
  watchedPct: number;
  watchedSeconds: number;
  lastPositionSeconds: number;
  courseProgress: number;
  completedCount: number;
  totalLessons: number;
  certificateIssued: boolean;
  newlyCompleted: boolean;
};

/**
 * Records a progress report for one lesson and applies the completion rules. Course access and the
 * lesson/course relationship must be checked by the caller.
 */
export async function recordLessonProgress(
  userId: string,
  courseId: string,
  lessonId: string,
  report: ProgressReport
): Promise<ProgressResult> {
  const lesson = await prisma.lesson.findUniqueOrThrow({
    where: { id: lessonId },
    select: { id: true, type: true, duration: true, muxPlaybackId: true },
  });
  const hasQuiz =
    lesson.type === 'quiz' && (await prisma.quiz.count({ where: { lessonId, questions: { some: {} } } })) > 0;
  const rule = completionRule({ ...lesson, hasQuiz });
  const position = finiteNonNegative(report.positionSeconds);
  const duration =
    rule === 'watch' ? await resolveVideoDurationSeconds(lesson, finiteNonNegative(report.durationSeconds)) : null;

  return prisma.$transaction(
    async (tx) => {
      // Lock this student's row for the lesson so parallel heartbeats cannot both be credited.
      await tx.$queryRaw`SELECT 1 FROM "LessonProgress" WHERE "userId" = ${userId} AND "lessonId" = ${lessonId} FOR UPDATE`;
      const existing = await tx.lessonProgress.findUnique({ where: { userId_lessonId: { userId, lessonId } } });

      let watchedSeconds = existing?.watchedSeconds ?? 0;
      if (rule === 'watch' && position !== null && duration) {
        const since = existing ? (Date.now() - existing.updatedAt.getTime()) / 1000 : null;
        watchedSeconds = Math.min(
          duration,
          watchedSeconds +
            creditWatchSeconds({
              previousPosition: existing?.lastPositionSeconds ?? 0,
              newPosition: Math.min(position, duration),
              secondsSinceLastUpdate: since,
            })
        );
      }

      const earned =
        rule === 'watch'
          ? duration !== null && isWatchComplete(watchedSeconds, duration)
          : rule === 'quiz'
            ? (await tx.quizAttempt.count({ where: { userId, passed: true, quiz: { lessonId } } })) > 0
            : report.markComplete === true;

      const wasCompleted = existing?.completed ?? false;
      const completed = wasCompleted || earned;
      const newlyCompleted = completed && !wasCompleted;
      const watchedPct =
        rule === 'watch' && duration
          ? Math.min(100, Math.round((watchedSeconds / duration) * 100))
          : completed
            ? 100
            : existing?.watchedPct ?? 0;
      const lastPositionSeconds = position ?? existing?.lastPositionSeconds ?? 0;

      const data = {
        completed,
        watchedSeconds,
        watchedPct: Math.max(watchedPct, existing?.watchedPct ?? 0),
        lastPositionSeconds,
        ...(duration ? { durationSeconds: duration } : {}),
        ...(newlyCompleted ? { completedAt: new Date() } : {}),
      };
      await tx.lessonProgress.upsert({
        where: { userId_lessonId: { userId, lessonId } },
        update: data,
        create: { userId, lessonId, courseId, ...data },
      });

      const progress = await recalculateEnrollmentProgress(tx, userId, courseId);
      const cert = newlyCompleted ? await issueCertificateIfComplete(tx, userId, courseId) : null;

      return {
        completed,
        ...(report.markComplete && !completed
          ? { notCompletedReason: rule === 'quiz' ? ('pass_quiz' as const) : ('watch_more' as const) }
          : {}),
        rule,
        watchedPct: data.watchedPct,
        watchedSeconds,
        lastPositionSeconds,
        courseProgress: progress.courseProgress,
        completedCount: progress.completedCount,
        totalLessons: progress.totalLessons,
        certificateIssued: Boolean(cert?.issued && cert.created),
        newlyCompleted,
      };
    },
    { maxWait: 15000, timeout: 30000 }
  );
}
