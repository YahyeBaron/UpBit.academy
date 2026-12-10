/**
 * Dashboard "Next up" (UI plan 5.4): the unfinished course the student touched last.
 * Only completed (paid or free) enrollments count. Returns null when nothing is left to resume.
 */
export interface NextUpEnrollment {
  courseId: string;
  progress: number;
  paymentStatus?: string | null;
  updatedAt?: Date | string | null;
}

export function pickNextUp<E extends NextUpEnrollment>(enrollments: E[], availableSlugs: string[]): E | null {
  const available = new Set(availableSlugs);
  const open = enrollments.filter(
    (e) => e.paymentStatus === 'COMPLETED' && e.progress < 100 && available.has(e.courseId),
  );
  if (!open.length) return null;
  const time = (e: E) => (e.updatedAt ? new Date(e.updatedAt).getTime() || 0 : 0);
  return [...open].sort((a, b) => time(b) - time(a) || b.progress - a.progress)[0];
}

/** How many of `total` squares a progress percentage fills (never rounds a started course to 0). */
export function filledSquares(progress: number, total = 10): number {
  const p = Math.max(0, Math.min(100, Math.round(progress)));
  if (p === 0) return 0;
  return Math.max(1, Math.round((p / 100) * total));
}
