/**
 * Lesson durations come from the video, not from what an admin types (UI plan, phase 6).
 *
 * Called by the admin course routes before the save transaction (network calls never run
 * inside a transaction). For every video lesson with a playback ID:
 *  - same playback ID as already stored, with a stored duration: keep the stored duration
 *    (no Mux call on settings-only saves);
 *  - otherwise: read the running time from Mux and use it;
 *  - Mux doesn't answer: keep the stored duration for that video, else leave it empty.
 * Lessons without a video keep whatever they have; the pages don't show or count it.
 */
import { fetchMuxDurationSeconds } from '../mux-duration.ts';
import { formatLessonClock } from '../course-stats.ts';

type LessonInput = { id?: string | null; type?: string | null; muxPlaybackId?: string | null; duration?: string | null };
type SectionInput = { lessons?: LessonInput[] | null };
type StoredLesson = { muxPlaybackId: string | null; duration: string };

export async function fillVideoDurations(
  sections: SectionInput[],
  stored: Map<string, StoredLesson> = new Map(),
  fetchDuration: (playbackId: string) => Promise<number | null> = (id) => fetchMuxDurationSeconds(id)
): Promise<{ fetched: number; failed: number }> {
  const jobs: Promise<void>[] = [];
  let fetched = 0;
  let failed = 0;
  for (const section of sections) {
    for (const lesson of section.lessons ?? []) {
      const playbackId = (lesson.muxPlaybackId ?? '').trim();
      if ((lesson.type ?? 'video') !== 'video' || !playbackId) continue;
      const current = lesson.id ? stored.get(lesson.id) : undefined;
      const sameVideo = current?.muxPlaybackId === playbackId;
      if (sameVideo && current!.duration) {
        lesson.duration = current!.duration;
        continue;
      }
      jobs.push(
        fetchDuration(playbackId).then((seconds) => {
          if (seconds && seconds > 0) {
            lesson.duration = formatLessonClock(seconds);
            fetched++;
          } else {
            lesson.duration = sameVideo ? current!.duration : '';
            failed++;
          }
        })
      );
    }
  }
  await Promise.all(jobs);
  return { fetched, failed };
}
