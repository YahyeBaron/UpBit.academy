/**
 * Plan 3.3 (audit N-4): one definition of "publicly visible course".
 * Every public read (course page, /api/courses, tRPC, search index and search fallback) uses
 * `publicCourseWhere`. Staff and enrolled students reach unpublished courses only through
 * `lib/courses/access.ts`; deleted courses are never served publicly.
 */
import type { Prisma } from '@prisma/client';

export const publicCourseWhere = { isPublished: true, isDeleted: false } as const satisfies Prisma.CourseWhereInput;

export function isPublicCourse(course: { isPublished: boolean; isDeleted: boolean }): boolean {
  return course.isPublished === true && course.isDeleted === false;
}

/** The course levels the admin editor accepts (lib/validation-schemas.ts). */
export const COURSE_LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'All Levels'] as const;
export type CourseLevel = (typeof COURSE_LEVELS)[number];
