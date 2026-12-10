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
