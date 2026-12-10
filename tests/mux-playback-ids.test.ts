/**
 * Plan 3.2 regression tests (audit N-3): public course data carries playback IDs for preview
 * lessons only; paid lessons' IDs come from the playback API after the enrollment check.
 * Runs against the test database with a throwaway course and users.
 */
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { prisma } from '../lib/prisma.ts';
import { publicPlaybackId, withoutPaidPlayback } from '../lib/courses/public-lesson.ts';
import { getCourseAndInstructorAsync, getCoursesAsync } from '../lib/db-data.ts';
import { resolveAuthorizedLessonPlayback } from '../lib/mux-server.ts';
import { coursesRouter } from '../lib/trpc/routers/courses.ts';
import { createCallerFactory } from '../lib/trpc/server.ts';
import { testUserPool } from './helpers/fixtures.ts';

const tag = randomUUID().slice(0, 8);
const SLUG = `test-n3-${tag}`;
const PREVIEW = { id: `n3-prev-${tag}`, playback: `prevPlayback${tag}` };
const PAID = { id: `n3-paid-${tag}`, playback: `paidPlayback${tag}` };
const users = testUserPool('n3');

before(async () => {
  await prisma.course.create({
    data: {
      slug: SLUG,
      title: `N-3 ${tag}`,
      tagline: 'test',
      category: 'frontend',
      image: '/assets/w-rc.jpg',
      description: 'test',
      longDescription: 'test',
      instructorId: 'yahye',
      duration: '1h',
      level: 'Beginner',
      price: '19.00',
      originalPrice: '19.00',
      lastUpdated: '2026',
      isPublished: true,
      curriculum: {
        create: {
          title: 'Section',
          order: 0,
          lessons: {
            create: [
              { id: PREVIEW.id, title: 'Preview', duration: '1:00', type: 'video', preview: true, order: 0, muxPlaybackId: PREVIEW.playback },
              { id: PAID.id, title: 'Paid', duration: '1:00', type: 'video', preview: false, order: 1, muxPlaybackId: PAID.playback },
            ],
          },
        },
      },
    },
  });
});

after(async () => {
  await prisma.course.deleteMany({ where: { slug: SLUG } });
  await users.cleanup();
});

const lessonsOf = (course: { curriculum: { lessons: { id: string; muxPlaybackId?: string | null; hasVideo?: boolean }[] }[] }) =>
  Object.fromEntries(course.curriculum.flatMap((s) => s.lessons).map((l) => [l.id, l]));

describe('helpers', () => {
  test('publicPlaybackId keeps preview IDs only', () => {
    assert.strictEqual(publicPlaybackId({ preview: true, muxPlaybackId: 'abc' }), 'abc');
    assert.strictEqual(publicPlaybackId({ preview: false, muxPlaybackId: 'abc' }), undefined);
    assert.strictEqual(publicPlaybackId({ preview: true, muxPlaybackId: null }), undefined);
  });

  test('withoutPaidPlayback keeps hasVideo for paid lessons', () => {
    const course = withoutPaidPlayback({
      curriculum: [{ title: 's', lessons: [{ id: 'a', title: 'a', duration: '1:00', type: 'video', preview: false, muxPlaybackId: 'x' }] }],
    } as never);
    const lesson = (course as { curriculum: { lessons: { muxPlaybackId?: string; hasVideo?: boolean }[] }[] }).curriculum[0].lessons[0];
    assert.strictEqual(lesson.muxPlaybackId, undefined);
    assert.strictEqual(lesson.hasVideo, true);
  });
});

describe('public course data has no paid playback IDs', () => {
  test('course page and /api/courses/[slug] (getCourseAndInstructorAsync)', async () => {
    const { course } = await getCourseAndInstructorAsync(SLUG);
    assert.ok(course);
    const lessons = lessonsOf(course!);
    assert.strictEqual(lessons[PREVIEW.id].muxPlaybackId, PREVIEW.playback);
    assert.strictEqual(lessons[PAID.id].muxPlaybackId, undefined);
    assert.strictEqual(lessons[PAID.id].hasVideo, true);
    assert.ok(!JSON.stringify(course).includes(PAID.playback));
  });

  test('catalogue, homepage and /api/courses (getCoursesAsync)', async () => {
    const course = (await getCoursesAsync()).find((c) => c.slug === SLUG);
    assert.ok(course);
    assert.ok(!JSON.stringify(course).includes(PAID.playback));
    assert.strictEqual(lessonsOf(course!)[PREVIEW.id].muxPlaybackId, PREVIEW.playback);
  });

  test('tRPC courses.getCourse', async () => {
    const caller = createCallerFactory(coursesRouter)({ prisma, userId: null, headers: new Headers() } as never);
    const course = await caller.getCourse({ slug: SLUG });
    assert.ok(!JSON.stringify(course).includes(PAID.playback));
    assert.strictEqual(lessonsOf(course as never)[PREVIEW.id].muxPlaybackId, PREVIEW.playback);
  });
});

describe('the playback API hands out paid IDs only after the enrollment check', () => {
  test('anonymous: preview yes, paid no', async () => {
    const preview = await resolveAuthorizedLessonPlayback(SLUG, PREVIEW.id);
    assert.strictEqual(preview.config?.playbackId, PREVIEW.playback);
    const paid = await resolveAuthorizedLessonPlayback(SLUG, PAID.id);
    assert.strictEqual(paid.config, null);
  });

  test('signed in but not enrolled: paid no', async () => {
    const userId = await users.next();
    await assert.rejects(resolveAuthorizedLessonPlayback(SLUG, PAID.id, userId, 'STUDENT'));
  });

  test('enrolled: paid yes', async () => {
    const userId = await users.next();
    await prisma.enrollment.create({ data: { userId, courseId: SLUG, paymentStatus: 'COMPLETED', amountPaid: '19.00' } });
    const paid = await resolveAuthorizedLessonPlayback(SLUG, PAID.id, userId, 'STUDENT');
    assert.strictEqual(paid.config?.playbackId, PAID.playback);
  });
});

test('the learn page plays the ID from the playback API, not from the course data', () => {
  const src = readFileSync('app/courses/[slug]/learn/page.tsx', 'utf8');
  assert.match(src, /playbackId=\{authorizedPlaybackId\}/);
  assert.doesNotMatch(src, /playbackId=\{activeLesson\.muxPlaybackId\}/);
});
