/**
 * Curriculum diff for the admin course editor (audit N-1, plan step 2.1).
 *
 * Replaces the old delete-and-recreate save, which cascaded to every
 * student's LessonProgress, Notes, DiscussionThreads and lesson files.
 *
 * Rules:
 *  - Lessons are matched by ID and updated in place (title, type, order,
 *    section, ...). Their IDs never change, so student data stays attached.
 *  - Sections are matched by ID when the editor sends one that belongs to the
 *    course; otherwise a new section is created. Lessons move between sections
 *    by updating `sectionId`. Sections left with no lessons are deleted.
 *  - A lesson missing from the payload is deleted. If it has student data
 *    (progress, notes, discussions, files, quiz attempts) and its ID is not in
 *    `confirmDeleteLessonIds`, nothing is written and CurriculumDeleteConflict
 *    is thrown, carrying per-lesson counts for the 409 response.
 *  - Quizzes of deleted lessons are deleted with them (Quiz.lessonId has no
 *    foreign key, so they would otherwise be orphaned).
 *  - After lessons are deleted, Enrollment.progress is recalculated for the
 *    course (completed lessons / lessons), so dashboards match the checkmarks.
 */
import { randomUUID } from 'crypto';
import type { prisma } from '@/lib/prisma';

export type IncomingLesson = {
  id?: string | null;
  title?: string | null;
  duration?: string | null;
  type?: string | null;
  preview?: boolean | null;
  muxPlaybackId?: string | null;
  order?: number | null;
};

export type IncomingSection = {
  id?: string | null;
  title?: string | null;
  order?: number | null;
  lessons?: IncomingLesson[] | null;
};

export type LessonStudentData = {
  lessonId: string;
  title: string;
  lessonProgress: number;
  notes: number;
  discussionThreads: number;
  lessonFiles: number;
  quizAttempts: number;
};

export class CurriculumDeleteConflict extends Error {
  constructor(public readonly lessons: LessonStudentData[]) {
    super(
      `Deleting ${lessons.length} lesson(s) would remove student data. ` +
        'Resend with confirmDeleteLessonIds listing these lessons to proceed.'
    );
    this.name = 'CurriculumDeleteConflict';
  }
}

export class CurriculumValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CurriculumValidationError';
  }
}

export type CurriculumSyncResult = {
  sectionsCreated: number;
  sectionsUpdated: number;
  sectionsDeleted: number;
  lessonsCreated: number;
  lessonsUpdated: number;
  lessonsDeleted: number;
  quizzesDeleted: number;
  enrollmentsRecalculated: number;
};

/** The transaction client of the app's (extended) Prisma client. */
type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

function byOrder<T extends { order?: number | null }>(items: T[]): T[] {
  return items
    .map((item, idx) => ({ item, key: item.order ?? idx + 1, idx }))
    .sort((a, b) => a.key - b.key || a.idx - b.idx)
    .map(({ item }) => item);
}

const t = (v: string | null | undefined) => (v ?? '').trim();

export function hasLessonStudentData(d: LessonStudentData): boolean {
  return d.lessonProgress + d.notes + d.discussionThreads + d.lessonFiles + d.quizAttempts > 0;
}

/** Per-lesson student data counts, for the given lesson IDs. */
export async function getLessonStudentData(
  db: Tx,
  lessons: { id: string; title: string }[]
): Promise<LessonStudentData[]> {
  if (lessons.length === 0) return [];
  const ids = lessons.map((l) => l.id);
  const where = { lessonId: { in: ids } };
  const [progress, notes, threads, files, quizzes] = await Promise.all([
    db.lessonProgress.groupBy({ by: ['lessonId'], where, _count: { _all: true } }),
    db.note.groupBy({ by: ['lessonId'], where, _count: { _all: true } }),
    db.discussionThread.groupBy({ by: ['lessonId'], where, _count: { _all: true } }),
    db.uploadedFile.groupBy({ by: ['lessonId'], where, _count: { _all: true } }),
    db.quiz.findMany({ where, select: { lessonId: true, _count: { select: { attempts: true } } } }),
  ]);
  const count = (rows: { lessonId: string | null; _count: { _all: number } }[], id: string) =>
    rows.find((r) => r.lessonId === id)?._count._all ?? 0;
  return lessons.map((l) => ({
    lessonId: l.id,
    title: l.title,
    lessonProgress: count(progress, l.id),
    notes: count(notes, l.id),
    discussionThreads: count(threads, l.id),
    lessonFiles: count(files, l.id),
    quizAttempts: quizzes.filter((q) => q.lessonId === l.id).reduce((n, q) => n + q._count.attempts, 0),
  }));
}

/**
 * Applies `incoming` to the course's curriculum inside the caller's transaction.
 * Throws CurriculumDeleteConflict (before any write) when unconfirmed lessons
 * with student data would be deleted.
 */
export async function syncCurriculum(
  tx: Tx,
  courseId: string,
  incoming: IncomingSection[],
  options: { confirmDeleteLessonIds?: string[] } = {}
): Promise<CurriculumSyncResult> {
  const result: CurriculumSyncResult = {
    sectionsCreated: 0,
    sectionsUpdated: 0,
    sectionsDeleted: 0,
    lessonsCreated: 0,
    lessonsUpdated: 0,
    lessonsDeleted: 0,
    quizzesDeleted: 0,
    enrollmentsRecalculated: 0,
  };

  const existingSections = await tx.curriculumSection.findMany({
    where: { courseId },
    include: { lessons: true },
  });
  const existingSectionIds = new Set(existingSections.map((s) => s.id));
  const existingLessons = new Map(
    existingSections.flatMap((s) => s.lessons.map((l) => [l.id, l] as const))
  );

  // ── Plan (no writes) ──────────────────────────────────────────────────────
  const sections = byOrder(incoming);
  const seenLessonIds = new Set<string>();
  const seenSectionIds = new Set<string>();
  for (const sec of sections) {
    if (sec.id && existingSectionIds.has(sec.id)) {
      if (seenSectionIds.has(sec.id)) throw new CurriculumValidationError(`Section ${sec.id} appears twice.`);
      seenSectionIds.add(sec.id);
    }
    for (const les of sec.lessons ?? []) {
      if (!les.id) continue;
      if (seenLessonIds.has(les.id)) throw new CurriculumValidationError(`Lesson ${les.id} appears twice.`);
      seenLessonIds.add(les.id);
    }
  }

  const removedLessons = [...existingLessons.values()].filter((l) => !seenLessonIds.has(l.id));
  const removedData = await getLessonStudentData(tx, removedLessons);
  const confirmed = new Set(options.confirmDeleteLessonIds ?? []);
  const unconfirmed = removedData.filter((d) => hasLessonStudentData(d) && !confirmed.has(d.lessonId));
  if (unconfirmed.length > 0) throw new CurriculumDeleteConflict(unconfirmed);

  // New lesson IDs: keep the editor's ID when no lesson anywhere uses it.
  const candidateNewIds = sections
    .flatMap((s) => s.lessons ?? [])
    .map((l) => l.id)
    .filter((id): id is string => !!id && !existingLessons.has(id));
  const takenElsewhere = new Set(
    candidateNewIds.length
      ? (await tx.lesson.findMany({ where: { id: { in: candidateNewIds } }, select: { id: true } })).map((l) => l.id)
      : []
  );

  // ── Apply ─────────────────────────────────────────────────────────────────
  const keptSectionIds = new Set<string>();
  for (let i = 0; i < sections.length; i++) {
    const sec = sections[i];
    const sectionData = { title: t(sec.title) || `Section ${i + 1}`, order: i + 1 };

    let sectionId: string;
    if (sec.id && existingSectionIds.has(sec.id)) {
      sectionId = sec.id;
      const current = existingSections.find((s) => s.id === sectionId)!;
      if (current.title !== sectionData.title || current.order !== sectionData.order) {
        await tx.curriculumSection.update({ where: { id: sectionId }, data: sectionData });
        result.sectionsUpdated++;
      }
    } else {
      sectionId = (await tx.curriculumSection.create({ data: { courseId, ...sectionData } })).id;
      result.sectionsCreated++;
    }
    keptSectionIds.add(sectionId);

    const lessons = byOrder(sec.lessons ?? []);
    for (let j = 0; j < lessons.length; j++) {
      const les = lessons[j];
      const lessonData = {
        sectionId,
        title: t(les.title) || `Lesson ${j + 1}`,
        duration: t(les.duration) || '10m',
        type: les.type || 'video',
        preview: les.preview || false,
        muxPlaybackId: t(les.muxPlaybackId) || null,
        order: j + 1,
      };
      const current = les.id ? existingLessons.get(les.id) : undefined;
      if (current) {
        // Only write lessons that actually changed (keeps saves fast on large courses).
        const changed = (Object.keys(lessonData) as (keyof typeof lessonData)[]).some((k) => current[k] !== lessonData[k]);
        if (changed) {
          await tx.lesson.update({ where: { id: current.id }, data: lessonData });
          result.lessonsUpdated++;
        }
      } else {
        const id = les.id && !takenElsewhere.has(les.id) ? les.id : `les_${randomUUID()}`;
        await tx.lesson.create({ data: { id, ...lessonData } });
        result.lessonsCreated++;
      }
    }
  }

  if (removedLessons.length > 0) {
    const removedIds = removedLessons.map((l) => l.id);
    result.quizzesDeleted = (await tx.quiz.deleteMany({ where: { lessonId: { in: removedIds } } })).count;
    result.lessonsDeleted = (await tx.lesson.deleteMany({ where: { id: { in: removedIds } } })).count;
  }

  // Sections not kept are empty now (their lessons were moved or deleted above).
  const staleSectionIds = existingSections.map((s) => s.id).filter((id) => !keptSectionIds.has(id));
  if (staleSectionIds.length > 0) {
    result.sectionsDeleted = (
      await tx.curriculumSection.deleteMany({ where: { id: { in: staleSectionIds }, lessons: { none: {} } } })
    ).count;
  }

  if (result.lessonsDeleted > 0) {
    result.enrollmentsRecalculated = await recalculateCourseProgress(tx, courseId);
  }

  return result;
}

/** Sets Enrollment.progress = completed lessons / lessons for every enrollment of the course. */
export async function recalculateCourseProgress(tx: Tx, courseId: string): Promise<number> {
  const totalLessons = await tx.lesson.count({ where: { section: { courseId } } });
  const enrollments = await tx.enrollment.findMany({ where: { courseId }, select: { id: true, userId: true } });
  if (enrollments.length === 0) return 0;
  const completed = await tx.lessonProgress.groupBy({
    by: ['userId'],
    where: { courseId, completed: true, userId: { in: enrollments.map((e) => e.userId) } },
    _count: { _all: true },
  });
  for (const e of enrollments) {
    const done = completed.find((c) => c.userId === e.userId)?._count._all ?? 0;
    const progress = totalLessons > 0 ? Math.min(100, Math.round((done / totalLessons) * 100)) : 0;
    await tx.enrollment.update({ where: { id: e.id }, data: { progress } });
  }
  return enrollments.length;
}
