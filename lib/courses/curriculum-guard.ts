/**
 * Stop-gap for audit N-1 (Phase 0.3), until the curriculum diff (Phase 2.1) ships.
 *
 * `PUT /api/admin/courses/[slug]` rewrites the curriculum by deleting every
 * section and lesson and recreating them. The Lesson cascades then delete all
 * students' LessonProgress, Notes, DiscussionThreads and lesson files.
 *
 * This module lets the route:
 *  1. skip the rewrite entirely when the submitted curriculum is unchanged
 *     (the editor always sends it, even for a title-only edit), and
 *  2. refuse (409) a changed curriculum when the course has any student data.
 */

export type CurriculumLessonLike = {
  id?: string | null;
  title?: string | null;
  duration?: string | null;
  type?: string | null;
  preview?: boolean | null;
  muxPlaybackId?: string | null;
  order?: number | null;
};

export type CurriculumSectionLike = {
  title?: string | null;
  order?: number | null;
  lessons?: CurriculumLessonLike[] | null;
};

type NormalizedLesson = {
  id: string | null;
  title: string;
  duration: string;
  type: string;
  preview: boolean;
  muxPlaybackId: string | null;
};

type NormalizedSection = { title: string; lessons: NormalizedLesson[] };

function byOrder<T extends { order?: number | null }>(items: T[]): T[] {
  return items
    .map((item, idx) => ({ item, key: item.order ?? idx + 1, idx }))
    .sort((a, b) => a.key - b.key || a.idx - b.idx)
    .map(({ item }) => item);
}

/**
 * Normalizes a curriculum the same way the PUT handler fills defaults, and
 * orders it by position. `order` values themselves are not compared: only the
 * resulting sequence matters.
 */
export function normalizeCurriculum(sections: CurriculumSectionLike[]): NormalizedSection[] {
  // Strings are trimmed because CourseUpdateSchema trims the submitted values.
  const t = (v: string | null | undefined) => (v ?? '').trim();
  return byOrder(sections).map((sec, i) => ({
    title: t(sec.title) || `Section ${i + 1}`,
    lessons: byOrder(sec.lessons ?? []).map((les, j) => ({
      id: les.id || null,
      title: t(les.title) || `Lesson ${j + 1}`,
      duration: t(les.duration) || '10m',
      type: les.type || 'video',
      preview: les.preview || false,
      muxPlaybackId: t(les.muxPlaybackId) || null,
    })),
  }));
}

export function isCurriculumUnchanged(
  existing: CurriculumSectionLike[],
  incoming: CurriculumSectionLike[]
): boolean {
  return JSON.stringify(normalizeCurriculum(existing)) === JSON.stringify(normalizeCurriculum(incoming));
}

export type CourseStudentDataCounts = {
  enrollments: number;
  lessonProgress: number;
  notes: number;
  discussionThreads: number;
  lessonFiles: number;
};

export function hasStudentData(counts: CourseStudentDataCounts): boolean {
  return Object.values(counts).some((n) => n > 0);
}

type CountClient = {
  enrollment: { count(args: { where: { courseId: string } }): Promise<number> };
  lessonProgress: { count(args: { where: { courseId: string } }): Promise<number> };
  note: { count(args: { where: { courseId: string } }): Promise<number> };
  discussionThread: { count(args: { where: { courseId: string } }): Promise<number> };
  uploadedFile: { count(args: { where: { lesson: { section: { courseId: string } } } }): Promise<number> };
};

export async function getCourseStudentDataCounts(
  db: CountClient,
  courseId: string
): Promise<CourseStudentDataCounts> {
  const [enrollments, lessonProgress, notes, discussionThreads, lessonFiles] = await Promise.all([
    db.enrollment.count({ where: { courseId } }),
    db.lessonProgress.count({ where: { courseId } }),
    db.note.count({ where: { courseId } }),
    db.discussionThread.count({ where: { courseId } }),
    db.uploadedFile.count({ where: { lesson: { section: { courseId } } } }),
  ]);
  return { enrollments, lessonProgress, notes, discussionThreads, lessonFiles };
}
