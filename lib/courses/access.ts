/**
 * Plan 3.3 (N-4): who may see a course that is not public.
 *
 * Unpublished (draft) courses: staff (admin session, ADMIN or INSTRUCTOR) and students with a
 * completed enrollment, so unpublishing a course never locks out people who paid for it.
 * Deleted courses: nobody, through public routes (the admin editor has its own queries).
 */
import { getCourseAndInstructorAsync } from '@/lib/db-data';
import { checkEnrollment } from '@/lib/payments/service';

export type CourseViewer = { isStaff: boolean; userId: string | null };
export const ANONYMOUS_VIEWER: CourseViewer = { isStaff: false, userId: null };

export async function canViewUnpublishedCourse(slug: string, viewer: CourseViewer): Promise<boolean> {
  if (viewer.isStaff) return true;
  if (!viewer.userId) return false;
  const check = await checkEnrollment(viewer.userId, slug);
  return check.isEnrolled;
}

/**
 * The course as this viewer may see it. Public courses never resolve the viewer (no auth
 * lookup on the common path). `isPublic: false` means the response must not be cached publicly.
 */
export async function getCourseForViewerAsync(slug: string, resolveViewer: () => Promise<CourseViewer>) {
  const visible = await getCourseAndInstructorAsync(slug);
  if (visible.course || visible.error) return { ...visible, isPublic: true };

  const viewer = await resolveViewer().catch(() => ANONYMOUS_VIEWER);
  if (!(await canViewUnpublishedCourse(slug, viewer))) return { isPublic: true };

  const hidden = await getCourseAndInstructorAsync(slug, true);
  return { ...hidden, isPublic: false };
}
