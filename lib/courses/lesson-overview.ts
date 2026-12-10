/**
 * Feature F-1: lesson overviews written in Markdown by staff (admin or tutor) and read by students
 * in the lesson page's Overview tab. Supports GitHub-flavoured Markdown (headings, steps, tables,
 * checklists, code, images, links) and Mermaid diagrams and charts in ```mermaid blocks.
 *
 * Overviews are paid lesson content, so they live in their own table (never loaded by course or
 * curriculum queries) and are served only by the overview endpoint, with the same rules as video:
 * staff, students with a completed enrollment, or anyone for a free-preview lesson of a public course.
 */
import { prisma } from '@/lib/prisma';
import { checkEnrollment } from '@/lib/payments/service';
import type { CourseViewer } from './access';

export const MAX_OVERVIEW_CHARS = 100_000;
/** Largest .md file the admin editor will read (a little over the character limit, in bytes). */
export const MAX_OVERVIEW_FILE_BYTES = 400 * 1024;

// Control characters except tab and newline. Markdown indentation and trailing double spaces
// (hard line breaks) matter, so lines are not trimmed.
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F]/g;
const INVISIBLE_CHARS = /[\u200B\u200C\u200E\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g;

/** Cleans Markdown for storage: NFC, LF line endings, no control/bidi characters, no outer blank lines. */
export function normalizeOverviewMarkdown(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(INVISIBLE_CHARS, '')
    .replace(CONTROL_CHARS, '')
    .replace(/^\s*\n/, '')
    .replace(/\s+$/, '');
}

export type OverviewAccessInput = {
  isStaff: boolean;
  isEnrolled: boolean;
  preview: boolean;
  course: { isPublished: boolean; isDeleted: boolean };
};

/** Same rules as lesson video: staff; enrolled students (not for deleted courses); free previews of public courses. */
export function canReadLessonOverview(i: OverviewAccessInput): boolean {
  if (i.isStaff) return true;
  if (i.course.isDeleted) return false;
  if (i.isEnrolled) return true;
  return i.preview && i.course.isPublished;
}

export type LessonOverviewResult =
  | { status: 'ok'; markdown: string | null; updatedAt: string | null }
  | { status: 'not_found' }
  | { status: 'forbidden' };

function isMissingTable(err: unknown): boolean {
  return (err as { code?: string } | null)?.code === 'P2021';
}

export async function getLessonOverviewForViewer(
  courseSlug: string,
  lessonId: string,
  viewer: CourseViewer
): Promise<LessonOverviewResult> {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    select: {
      preview: true,
      section: { select: { course: { select: { slug: true, isPublished: true, isDeleted: true } } } },
    },
  });
  if (!lesson || lesson.section.course.slug !== courseSlug) return { status: 'not_found' };

  const course = lesson.section.course;
  const isEnrolled =
    !viewer.isStaff && viewer.userId ? (await checkEnrollment(viewer.userId, courseSlug)).isEnrolled : false;
  if (!canReadLessonOverview({ isStaff: viewer.isStaff, isEnrolled, preview: lesson.preview, course })) {
    // Hide drafts and deleted courses entirely; for a public course, say it is locked.
    return course.isPublished && !course.isDeleted ? { status: 'forbidden' } : { status: 'not_found' };
  }

  try {
    const overview = await prisma.lessonOverview.findUnique({
      where: { lessonId },
      select: { markdown: true, updatedAt: true },
    });
    return { status: 'ok', markdown: overview?.markdown ?? null, updatedAt: overview?.updatedAt.toISOString() ?? null };
  } catch (err) {
    // Deployed before the migration: behave as "no overview yet" instead of failing the page.
    if (isMissingTable(err)) return { status: 'ok', markdown: null, updatedAt: null };
    throw err;
  }
}
