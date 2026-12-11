/**
 * Course resources (files staff attach to a course or lesson; students open or download them).
 *
 * Lesson videos are streamed from Mux and must never be downloadable, so video files are not
 * accepted as resources, whatever MIME type the client reports.
 */
const VIDEO_EXTENSIONS = /\.(mp4|m4v|mov|webm|mkv|avi|wmv|flv|mpe?g|3gp|ts|m3u8|mpd)$/i;

export function isVideoResource(name: string, mimeType: string): boolean {
  return mimeType.toLowerCase().startsWith('video/') || VIDEO_EXTENSIONS.test(name.trim());
}

/** Who may upload, attach or delete course resources: staff only (never students). */
export function canManageCourseResources(viewer: {
  adminSessionActive: boolean;
  role: string | null | undefined;
}): boolean {
  return viewer.adminSessionActive || viewer.role === 'ADMIN' || viewer.role === 'INSTRUCTOR';
}

/**
 * Plan 3.5 (H-3): who is managing course content. An admin-panel login works on its own (no
 * student account needed); a Clerk user needs the ADMIN or INSTRUCTOR role.
 */
export type CourseManager =
  | { kind: 'admin'; adminId: string; userId: null; uploadedBy: string }
  | { kind: 'staff'; userId: string; role: 'ADMIN' | 'INSTRUCTOR'; uploadedBy: string };

/**
 * May this manager change this course's content? Admins: any course. Instructors: any course for
 * now; Phase 6 links instructor accounts to their courses and narrows this to their own.
 * Deleted courses take no new content.
 */
export function canManageCourse(manager: CourseManager, course: { isDeleted: boolean; instructorId: string }): boolean {
  if (course.isDeleted) return false;
  if (manager.kind === 'admin' || manager.role === 'ADMIN') return true;
  return manager.role === 'INSTRUCTOR'; // Phase 6: && course.instructorId === <the instructor's own id>
}
