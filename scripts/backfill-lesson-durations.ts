/**
 * Backfill real lesson durations from Mux (UI plan, phase 6).
 *
 * Every video lesson with a playback ID gets the running time of its video, read from the
 * public Mux stream (lib/mux-duration.ts). Lessons without a video are not touched: the
 * pages no longer show or count their typed durations.
 *
 * Dry run by default: only reads, and prints what would change.
 *   node --experimental-strip-types scripts/backfill-lesson-durations.ts
 * Write the changes (live data: only after the owner says "apply"):
 *   node --experimental-strip-types scripts/backfill-lesson-durations.ts --apply
 *
 * Uses DATABASE_URL from the environment (DIRECT_URL when set).
 */
import { PrismaClient } from '@prisma/client';
import { fetchMuxDurationSeconds } from '../lib/mux-duration.ts';
import { formatLessonClock } from '../lib/course-stats.ts';

const apply = process.argv.includes('--apply');
const url = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!url) throw new Error('Set DATABASE_URL (or DIRECT_URL).');

const prisma = new PrismaClient({ datasources: { db: { url } } });

async function main() {
  console.log(`Database host: ${new URL(url!).host}`);
  console.log(apply ? 'Mode: APPLY (writes)' : 'Mode: dry run (read-only, nothing is written)');

  const lessons = await prisma.lesson.findMany({
    where: { type: 'video', muxPlaybackId: { not: null } },
    select: { id: true, title: true, duration: true, muxPlaybackId: true },
    orderBy: { id: 'asc' },
  });

  const changes: { id: string; from: string; to: string }[] = [];
  const rows: Record<string, string>[] = [];
  for (const l of lessons) {
    const seconds = l.muxPlaybackId ? await fetchMuxDurationSeconds(l.muxPlaybackId) : null;
    const to = seconds ? formatLessonClock(seconds) : null;
    rows.push({
      lesson: l.id,
      title: l.title.slice(0, 40),
      stored: l.duration || '(empty)',
      video: to ?? 'unreadable (kept)',
      change: to && to !== l.duration ? 'yes' : 'no',
    });
    if (to && to !== l.duration) changes.push({ id: l.id, from: l.duration, to });
  }
  console.table(rows);
  console.log(`${lessons.length} video lessons, ${changes.length} to update.`);

  if (!apply) {
    console.log('Dry run: nothing written. Re-run with --apply to write.');
    return;
  }
  await prisma.$transaction(
    changes.map((c) => prisma.lesson.update({ where: { id: c.id }, data: { duration: c.to } }))
  );
  console.log(`Updated ${changes.length} lessons.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
