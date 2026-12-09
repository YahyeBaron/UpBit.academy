// Course numbers shown to students, derived from real data only.
//
// The Course row has free-text fields (rating, reviews, students, duration, lastUpdated,
// includes, originalPrice) that were typed in by hand and do not match the course. The UI
// must not show them. Everything here is computed from the lessons, prices and timestamps.

import type { Course, Lesson } from '@/lib/data';

/** Lesson duration text to seconds. Accepts "19:30", "1:02:03", "10m", "45 min", "1h 20m", "90s". Null if unknown. */
export function parseDurationSeconds(raw?: string | null): number | null {
  if (!raw) return null;
  const s = String(raw).trim().toLowerCase();
  if (!s) return null;

  const clock = /^(\d+):([0-5]?\d)(?::([0-5]?\d))?$/.exec(s);
  if (clock) {
    const [a, b, c] = [Number(clock[1]), Number(clock[2]), clock[3] === undefined ? null : Number(clock[3])];
    return c === null ? a * 60 + b : a * 3600 + b * 60 + c;
  }

  const unit = /(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours|m|min|mins|minute|minutes|s|sec|secs|second|seconds)\b/g;
  let total = 0;
  let matched = false;
  let m: RegExpExecArray | null;
  while ((m = unit.exec(s))) {
    matched = true;
    const n = Number(m[1]);
    const u = m[2];
    total += u.startsWith('h') ? n * 3600 : u.startsWith('m') ? n * 60 : n;
  }
  if (matched) return Math.round(total);

  if (/^\d+$/.test(s)) return Number(s) * 60; // a bare number is minutes
  return null;
}

/** Seconds to "2 h 11 m", "45 m" or "under 1 m". */
export function formatDuration(seconds: number): string {
  const totalMinutes = Math.round(seconds / 60);
  if (totalMinutes < 1) return 'under 1 m';
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (!h) return `${m} m`;
  return m ? `${h} h ${m} m` : `${h} h`;
}

/** Seconds to a lesson clock: "4:16" or "1:02:03". */
export function formatLessonClock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

/** A video lesson that has a video. Quizzes and projects never have a running time. */
export function lessonHasVideo(lesson: Pick<Lesson, 'type' | 'muxPlaybackId' | 'hasVideo'>): boolean {
  return lesson.type === 'video' && (lesson.hasVideo ?? !!lesson.muxPlaybackId);
}

/**
 * The lesson's running time in seconds, only when it has a video. Durations of lessons
 * without a video were typed in by hand and are not shown or counted.
 */
export function lessonDurationSeconds(lesson: Pick<Lesson, 'type' | 'muxPlaybackId' | 'hasVideo' | 'duration'>): number | null {
  return lessonHasVideo(lesson) ? parseDurationSeconds(lesson.duration) : null;
}

/** What to show next to a lesson: its clock, or "—" when there is no real duration. */
export function lessonDurationLabel(lesson: Pick<Lesson, 'type' | 'muxPlaybackId' | 'hasVideo' | 'duration'>): string {
  const s = lessonDurationSeconds(lesson);
  return s === null ? '—' : formatLessonClock(s);
}

type CourseLike = Pick<Course, 'curriculum'>;

export function courseLessons(course: CourseLike): Lesson[] {
  return (course.curriculum ?? []).flatMap((section) => section.lessons ?? []);
}

export function courseLessonCount(course: CourseLike): number {
  return courseLessons(course).length;
}

/**
 * Total running time: the sum of the durations of lessons that have a video. Null when
 * none has one, so the UI can leave it out instead of inventing one.
 */
export function courseDuration(course: CourseLike): { seconds: number; label: string } | null {
  let seconds = 0;
  let timed = 0;
  for (const lesson of courseLessons(course)) {
    const s = lessonDurationSeconds(lesson);
    if (s !== null) {
      seconds += s;
      timed++;
    }
  }
  if (!timed || seconds <= 0) return null;
  return { seconds, label: formatDuration(seconds) };
}

export interface PriceInfo {
  isFree: boolean;
  /** The higher price to strike through, only when the course is paid and actually discounted. */
  original: number | null;
  /** Whole-number percentage computed from the two prices, only alongside `original`. */
  percentOff: number | null;
}

export function priceInfo(price: number, originalPrice?: number | null): PriceInfo {
  const p = Number(price) || 0;
  const o = Number(originalPrice) || 0;
  if (p <= 0) return { isFree: true, original: null, percentOff: null };
  if (o > p) return { isFree: false, original: o, percentOff: Math.round(((o - p) / o) * 100) };
  return { isFree: false, original: null, percentOff: null };
}

/** "Dec 2026" from an ISO time, or null. */
export function formatMonthYear(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/** What the course includes, generated from data so it can't contradict the course. */
export function courseIncludes(course: Pick<Course, 'curriculum' | 'hasCertificate' | 'seriesName'>): string[] {
  const items: string[] = [];
  const lessons = courseLessonCount(course);
  if (lessons > 0) {
    const duration = courseDuration(course);
    items.push(`${lessons} ${lessons === 1 ? 'lesson' : 'lessons'}${duration ? ` (${duration.label})` : ''}`);
  }
  if (course.hasCertificate) items.push('Certificate of completion');
  if (course.seriesName) items.push(`Part of the ${course.seriesName} series`);
  return items;
}
