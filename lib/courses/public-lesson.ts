/**
 * Plan 3.2 (audit N-3): public course data never carries the Mux playback ID of a paid lesson.
 *
 * Course pages, /api/courses[/slug], tRPC and the homepage are readable by anyone, so a paid
 * lesson's playback ID there lets anyone stream it. Only preview lessons keep their ID (they are
 * free to watch). Enrolled students get a paid lesson's playback ID and tokens from
 * /api/courses/[slug]/lessons/[lessonId]/playback, which checks enrollment first.
 * `hasVideo` still says whether a lesson has a video, for durations and icons.
 */
import type { Course } from '@/lib/data';

type LessonPlayback = { preview?: boolean | null; muxPlaybackId?: string | null };

export function publicPlaybackId(lesson: LessonPlayback): string | undefined {
  return lesson.preview ? lesson.muxPlaybackId || undefined : undefined;
}

/** A copy of the course with paid lessons' playback IDs removed (`hasVideo` kept). */
export function withoutPaidPlayback<T extends Course>(course: T): T {
  return {
    ...course,
    curriculum: course.curriculum.map((section) => ({
      ...section,
      lessons: section.lessons.map((lesson) => ({
        ...lesson,
        hasVideo: lesson.hasVideo ?? !!lesson.muxPlaybackId,
        muxPlaybackId: publicPlaybackId(lesson),
      })),
    })),
  };
}
