import { test, describe, after } from 'node:test';
import assert from 'node:assert';
import bcrypt from 'bcrypt';
import { prisma } from '../lib/prisma.ts';
import { CourseUpdateSchema } from '../lib/validation-schemas.ts';
import {
  getCourseStudentDataCounts,
  hasStudentData,
  isCurriculumUnchanged,
  type CurriculumSectionLike,
} from '../lib/courses/curriculum-guard.ts';
import {
  ADMIN_BCRYPT_COST,
  adminHashNeedsRehash,
  getDummyAdminHash,
  hashAdminPassword,
  requireAdminPasswordFromEnv,
} from '../lib/admin-password.ts';
import { createTestUser, deleteTestUser } from './helpers/fixtures.ts';

const base: CurriculumSectionLike[] = [
  {
    title: 'Intro',
    order: 0,
    lessons: [
      { id: 'l1', title: 'Welcome', duration: '5m', type: 'video', preview: true, muxPlaybackId: 'mux1', order: 0 },
      { id: 'l2', title: 'Setup', duration: '10m', type: 'video', preview: false, muxPlaybackId: null, order: 1 },
    ],
  },
  { title: 'Core', order: 1, lessons: [{ id: 'l3', title: 'Quiz', duration: '10m', type: 'quiz', preview: false, order: 0 }] },
];

/** What the admin editor sends back: no `order` fields, muxPlaybackId undefined instead of null. */
const asEditorPayload = (sections: CurriculumSectionLike[]) =>
  sections.map((s) => ({
    title: s.title,
    lessons: (s.lessons ?? []).map(({ order: _order, ...l }) => ({ ...l, muxPlaybackId: l.muxPlaybackId ?? undefined })),
  }));

describe('N-1 stop-gap — curriculum change detection', () => {
  test('unchanged editor payload (no order fields, 0-based DB order) counts as unchanged', () => {
    assert.strictEqual(isCurriculumUnchanged(base, asEditorPayload(base)), true);
  });

  test('whitespace that CourseUpdateSchema trims does not count as a change', () => {
    const padded = asEditorPayload(base);
    padded[0].title = ' Intro ';
    assert.strictEqual(isCurriculumUnchanged(base, padded), true);
  });

  test('detects a renamed lesson, a removed lesson, a new lesson, and a reorder', () => {
    const renamed = asEditorPayload(base);
    renamed[0].lessons[1].title = 'Setup v2';
    assert.strictEqual(isCurriculumUnchanged(base, renamed), false);

    const removed = asEditorPayload(base);
    removed[0].lessons.pop();
    assert.strictEqual(isCurriculumUnchanged(base, removed), false);

    const added = asEditorPayload(base);
    added[1].lessons.push({ id: undefined as unknown as string, title: 'New', duration: '10m', type: 'video', preview: false, muxPlaybackId: undefined });
    assert.strictEqual(isCurriculumUnchanged(base, added), false);

    const reordered = asEditorPayload(base);
    reordered[0].lessons.reverse();
    assert.strictEqual(isCurriculumUnchanged(base, reordered), false);
  });

  test('hasStudentData is true when any count is non-zero', () => {
    const none = { enrollments: 0, lessonProgress: 0, notes: 0, discussionThreads: 0, lessonFiles: 0 };
    assert.strictEqual(hasStudentData(none), false);
    assert.strictEqual(hasStudentData({ ...none, notes: 1 }), true);
  });

  test('every course in the test DB round-trips through the editor + CourseUpdateSchema as unchanged', async () => {
    const courses = await prisma.course.findMany({
      include: { curriculum: { orderBy: { order: 'asc' }, include: { lessons: { orderBy: { order: 'asc' } } } } },
    });
    assert.ok(courses.length > 0, 'test DB should be seeded (pnpm test:db:prepare)');
    for (const course of courses) {
      // Same mapping as getAdminCourseBySlugAsync, then the PUT handler's schema parse.
      const editorCurriculum = course.curriculum.map((sec) => ({
        title: sec.title,
        lessons: sec.lessons.map((les) => ({
          id: les.id,
          title: les.title,
          duration: les.duration,
          type: les.type,
          preview: les.preview,
          muxPlaybackId: les.muxPlaybackId ?? undefined,
        })),
      }));
      const parsed = CourseUpdateSchema.parse({ curriculum: editorCurriculum });
      assert.strictEqual(
        isCurriculumUnchanged(course.curriculum, parsed.curriculum ?? []),
        true,
        `course ${course.slug} should be detected as unchanged`
      );
    }
  });

  describe('student data counts', () => {
    let userId: string | undefined;
    after(() => deleteTestUser(userId));

    test('counts an enrollment on the course', async () => {
      const course = await prisma.course.findFirst({ where: { isDeleted: false }, select: { slug: true } });
      assert.ok(course);
      const before = await getCourseStudentDataCounts(prisma, course.slug);

      const user = await createTestUser('curriculum_guard');
      userId = user.id;
      await prisma.enrollment.create({ data: { userId: user.id, courseId: course.slug } });

      const afterCounts = await getCourseStudentDataCounts(prisma, course.slug);
      assert.strictEqual(afterCounts.enrollments, before.enrollments + 1);
      assert.strictEqual(hasStudentData(afterCounts), true);
    });
  });
});

describe('N-5 — admin scripts require ADMIN_PASSWORD', () => {
  test('missing password throws (no default)', () => {
    assert.throws(() => requireAdminPasswordFromEnv({}), /ADMIN_PASSWORD is not set/);
  });

  test('short password throws', () => {
    assert.throws(() => requireAdminPasswordFromEnv({ ADMIN_PASSWORD: 'short-pass-123' }), /at least 16/);
  });

  test('long password is returned unchanged', () => {
    const pw = '  a-long-password-with-spaces  ';
    assert.strictEqual(requireAdminPasswordFromEnv({ ADMIN_PASSWORD: pw }), pw);
  });
});

describe('N-6 — admin login timing', () => {
  test('dummy hash is a real bcrypt hash at the admin cost', async () => {
    const dummy = await getDummyAdminHash();
    assert.strictEqual(bcrypt.getRounds(dummy), ADMIN_BCRYPT_COST);
    assert.strictEqual(await bcrypt.compare('anything', dummy), false);
  });

  test('admin hashes use the same cost; old-cost hashes are flagged for rehash', async () => {
    const real = await hashAdminPassword('a-correct-horse-battery');
    assert.strictEqual(bcrypt.getRounds(real), ADMIN_BCRYPT_COST);
    assert.strictEqual(adminHashNeedsRehash(real), false);
    assert.strictEqual(adminHashNeedsRehash(await bcrypt.hash('x', 10)), true);
  });

  test('unknown and known usernames take about the same time to check', async () => {
    const real = await hashAdminPassword('a-correct-horse-battery');
    const dummy = await getDummyAdminHash();
    const time = async (hash: string) => {
      const t0 = performance.now();
      for (let i = 0; i < 3; i++) await bcrypt.compare('wrong-password', hash);
      return performance.now() - t0;
    };
    const known = await time(real);
    const unknown = await time(dummy);
    const ratio = unknown / known;
    assert.ok(ratio > 0.7 && ratio < 1.4, `timing ratio unknown/known = ${ratio.toFixed(2)}`);
  });
});
