import { test, describe, after, beforeEach } from 'node:test';
import assert from 'node:assert';
import { randomUUID } from 'node:crypto';
import { prisma } from '../lib/prisma.ts';
import { isCurriculumUnchanged } from '../lib/courses/curriculum-guard.ts';
import {
  CurriculumDeleteConflict,
  CurriculumValidationError,
  syncCurriculum,
  type IncomingSection,
} from '../lib/courses/curriculum-sync.ts';
import { CourseUpdateSchema } from '../lib/validation-schemas.ts';
import { createTestUser } from './helpers/fixtures.ts';

/**
 * Audit N-1 / plan 2.1: saving the curriculum must keep lesson IDs and all
 * student data, and must refuse (before writing) to delete lessons with
 * student data unless confirmed.
 */

const courses: string[] = [];
const users: string[] = [];
after(async () => {
  await prisma.course.deleteMany({ where: { slug: { in: courses } } });
  await prisma.user.deleteMany({ where: { id: { in: users } } });
});

type Fixture = Awaited<ReturnType<typeof makeCourse>>;

async function makeCourse() {
  const slug = `test-curriculum-${randomUUID().slice(0, 8)}`;
  courses.push(slug);
  await prisma.course.create({
    data: {
      slug,
      title: 'Curriculum Sync Test',
      tagline: 'Test',
      category: 'frontend',
      image: '/assets/w-rc.jpg',
      description: 'Test',
      longDescription: 'Test',
      instructorId: 'yahye',
      duration: '1h',
      level: 'Beginner',
      price: 10,
      originalPrice: 10,
      lastUpdated: '2026',
    },
  });
  const s = randomUUID().slice(0, 8);
  const ids = { a: `lesA_${s}`, b: `lesB_${s}`, c: `lesC_${s}` };
  const sec1 = await prisma.curriculumSection.create({
    data: {
      courseId: slug, title: 'Intro', order: 1,
      lessons: { create: [
        { id: ids.a, title: 'Welcome', duration: '5m', type: 'video', order: 1 },
        { id: ids.b, title: 'Setup', duration: '10m', type: 'video', order: 2 },
      ] },
    },
  });
  const sec2 = await prisma.curriculumSection.create({
    data: {
      courseId: slug, title: 'Core', order: 2,
      lessons: { create: [{ id: ids.c, title: 'Deep dive', duration: '20m', type: 'video', order: 1 }] },
    },
  });

  const user = await createTestUser('curriculum_sync');
  users.push(user.id);
  await prisma.enrollment.create({ data: { userId: user.id, courseId: slug, paymentStatus: 'COMPLETED', progress: 67 } });
  for (const lessonId of [ids.a, ids.b]) {
    await prisma.lessonProgress.create({ data: { userId: user.id, lessonId, courseId: slug, completed: true, watchedPct: 100 } });
  }
  await prisma.lessonProgress.create({ data: { userId: user.id, lessonId: ids.c, courseId: slug, completed: false, watchedPct: 40 } });
  for (const lessonId of [ids.a, ids.b, ids.c]) {
    await prisma.note.create({ data: { userId: user.id, lessonId, courseId: slug, content: `note on ${lessonId}` } });
  }
  await prisma.discussionThread.create({ data: { courseId: slug, lessonId: ids.b, userId: user.id, title: 'Q', content: 'Q?' } });

  return { slug, ids, sec1: sec1.id, sec2: sec2.id, userId: user.id };
}

/** What the admin editor sends for the current DB state (same mapping as getAdminCourseBySlugAsync). */
async function editorPayload(slug: string): Promise<IncomingSection[]> {
  const sections = await prisma.curriculumSection.findMany({
    where: { courseId: slug },
    orderBy: { order: 'asc' },
    include: { lessons: { orderBy: { order: 'asc' } } },
  });
  return sections.map((sec) => ({
    id: sec.id,
    title: sec.title,
    lessons: sec.lessons.map((l) => ({
      id: l.id, title: l.title, duration: l.duration, type: l.type, preview: l.preview,
      muxPlaybackId: l.muxPlaybackId ?? undefined,
    })),
  }));
}

async function save(slug: string, curriculum: IncomingSection[], confirmDeleteLessonIds?: string[]) {
  // Same path as the PUT handler: schema parse, then sync inside a transaction.
  const parsed = CourseUpdateSchema.parse({ curriculum, confirmDeleteLessonIds });
  return prisma.$transaction(
    (tx) => syncCurriculum(tx, slug, parsed.curriculum ?? [], { confirmDeleteLessonIds: parsed.confirmDeleteLessonIds }),
    { maxWait: 15000, timeout: 60000 } // same as the PUT handler
  );
}

async function snapshot(f: Fixture) {
  const [progress, notes, threads, lessons, enrollment] = await Promise.all([
    prisma.lessonProgress.findMany({ where: { courseId: f.slug }, select: { id: true, lessonId: true, completed: true }, orderBy: { id: 'asc' } }),
    prisma.note.findMany({ where: { courseId: f.slug }, select: { id: true, lessonId: true }, orderBy: { id: 'asc' } }),
    prisma.discussionThread.findMany({ where: { courseId: f.slug }, select: { id: true, lessonId: true } }),
    prisma.lesson.findMany({ where: { section: { courseId: f.slug } }, include: { section: true }, orderBy: { id: 'asc' } }),
    prisma.enrollment.findFirst({ where: { courseId: f.slug }, select: { progress: true } }),
  ]);
  return { progress, notes, threads, lessons, enrollment };
}

describe('N-1 / 2.1 — curriculum diff keeps student data', () => {
  let f: Fixture;
  beforeEach(async () => {
    f = await makeCourse();
  });

  test('unchanged save: detected as unchanged, and a forced sync keeps every row and ID', async () => {
    const before = await snapshot(f);
    const payload = await editorPayload(f.slug);
    assert.strictEqual(isCurriculumUnchanged(await prisma.curriculumSection.findMany({ where: { courseId: f.slug }, include: { lessons: true } }), payload), true);

    const res = await save(f.slug, payload);
    const afterSave = await snapshot(f);
    assert.deepStrictEqual(afterSave.progress, before.progress);
    assert.deepStrictEqual(afterSave.notes, before.notes);
    assert.deepStrictEqual(afterSave.threads, before.threads);
    assert.deepStrictEqual(afterSave.lessons.map((l) => l.id), before.lessons.map((l) => l.id));
    assert.deepStrictEqual(
      { ...res },
      { sectionsCreated: 0, sectionsUpdated: 0, sectionsDeleted: 0, lessonsCreated: 0, lessonsUpdated: 0, lessonsDeleted: 0, quizzesDeleted: 0, enrollmentsRecalculated: 0 },
      'an unchanged payload writes nothing'
    );
  });

  test('reorder: lessons within a section, across sections, and sections themselves keep all rows', async () => {
    const before = await snapshot(f);
    const p = await editorPayload(f.slug);
    // Swap A/B, move C into section 1, and put section 2 first (now empty → deleted).
    const [s1, s2] = p;
    const [a, b] = s1.lessons!;
    const c = s2.lessons![0];
    const reordered: IncomingSection[] = [
      { id: s2.id, title: s2.title, lessons: [] },
      { id: s1.id, title: s1.title, lessons: [b, c, a] },
    ];
    const res = await save(f.slug, reordered);

    const afterSave = await snapshot(f);
    assert.deepStrictEqual(afterSave.progress, before.progress);
    assert.deepStrictEqual(afterSave.notes, before.notes);
    assert.deepStrictEqual(afterSave.threads, before.threads);
    const order = await prisma.lesson.findMany({ where: { section: { courseId: f.slug } }, orderBy: { order: 'asc' }, select: { id: true, sectionId: true } });
    assert.deepStrictEqual(order.map((l) => l.id), [f.ids.b, f.ids.c, f.ids.a]);
    assert.ok(order.every((l) => l.sectionId === f.sec1));
    assert.strictEqual(res.lessonsDeleted, 0);
  });

  test('rename: lesson and section titles change, IDs and all rows stay', async () => {
    const before = await snapshot(f);
    const p = await editorPayload(f.slug);
    p[0].title = 'Getting started';
    p[0].lessons![1].title = 'Install everything';
    p[1].lessons![0].duration = '25m';
    await save(f.slug, p);

    const afterSave = await snapshot(f);
    assert.deepStrictEqual(afterSave.progress, before.progress);
    assert.deepStrictEqual(afterSave.notes, before.notes);
    assert.deepStrictEqual(afterSave.lessons.map((l) => l.id), before.lessons.map((l) => l.id));
    const b = afterSave.lessons.find((l) => l.id === f.ids.b)!;
    assert.strictEqual(b.title, 'Install everything');
    assert.strictEqual(b.section.title, 'Getting started');
    assert.strictEqual(b.section.id, f.sec1, 'section keeps its ID');
  });

  test('payload without section IDs (older editor) still keeps every lesson ID and row', async () => {
    const before = await snapshot(f);
    const p = (await editorPayload(f.slug)).map(({ id: _id, ...sec }) => sec);
    const res = await save(f.slug, p);
    const afterSave = await snapshot(f);
    assert.deepStrictEqual(afterSave.progress, before.progress);
    assert.deepStrictEqual(afterSave.notes, before.notes);
    assert.deepStrictEqual(afterSave.lessons.map((l) => l.id), before.lessons.map((l) => l.id));
    assert.strictEqual(res.sectionsCreated, 2);
    assert.strictEqual(res.sectionsDeleted, 2);
  });

  test('removing a lesson with student data → CurriculumDeleteConflict with per-lesson counts, nothing written', async () => {
    const before = await snapshot(f);
    const p = await editorPayload(f.slug);
    p[0].title = 'Renamed in the same save';
    p[0].lessons = p[0].lessons!.filter((l) => l.id !== f.ids.b);

    await assert.rejects(save(f.slug, p), (err: unknown) => {
      assert.ok(err instanceof CurriculumDeleteConflict);
      assert.deepStrictEqual(err.lessons, [
        { lessonId: f.ids.b, title: 'Setup', lessonProgress: 1, notes: 1, discussionThreads: 1, lessonFiles: 0, quizAttempts: 0 },
      ]);
      return true;
    });
    const afterSave = await snapshot(f);
    assert.deepStrictEqual(afterSave, before, 'the whole transaction rolled back');
  });

  test('confirmed removal deletes only that lesson, its data and quiz; progress is recalculated', async () => {
    const quiz = await prisma.quiz.create({ data: { lessonId: f.ids.b, title: 'Setup quiz' } });
    const p = await editorPayload(f.slug);
    p[0].lessons = p[0].lessons!.filter((l) => l.id !== f.ids.b);
    const res = await save(f.slug, p, [f.ids.b]);

    const afterSave = await snapshot(f);
    assert.strictEqual(res.lessonsDeleted, 1);
    assert.strictEqual(res.quizzesDeleted, 1);
    assert.strictEqual(await prisma.quiz.count({ where: { id: quiz.id } }), 0);
    assert.deepStrictEqual(afterSave.lessons.map((l) => l.id).sort(), [f.ids.a, f.ids.c].sort());
    assert.deepStrictEqual(afterSave.notes.map((n) => n.lessonId).sort(), [f.ids.a, f.ids.c].sort());
    assert.strictEqual(afterSave.threads.length, 0);
    // 1 of the 2 remaining lessons completed → 50%.
    assert.strictEqual(afterSave.enrollment?.progress, 50);
  });

  test('a lesson without student data is removed without confirmation', async () => {
    const p = await editorPayload(f.slug);
    p[1].lessons!.push({ id: 'will-be-created', title: 'Temp', duration: '1m', type: 'video', preview: false });
    await save(f.slug, p);
    const p2 = await editorPayload(f.slug);
    p2[1].lessons = p2[1].lessons!.filter((l) => l.title !== 'Temp');
    const res = await save(f.slug, p2);
    assert.strictEqual(res.lessonsDeleted, 1);
  });

  test('new lessons keep a free editor ID; an ID owned by another course gets a fresh one', async () => {
    const other = await makeCourse();
    const freeId = `lesson-${Date.now()}`;
    const p = await editorPayload(f.slug);
    p[1].lessons!.push(
      { id: freeId, title: 'New one', duration: '3m', type: 'video', preview: false },
      { id: other.ids.a, title: 'Hijack attempt', duration: '3m', type: 'video', preview: false }
    );
    const res = await save(f.slug, p);
    assert.strictEqual(res.lessonsCreated, 2);
    assert.strictEqual(await prisma.lesson.count({ where: { id: freeId, section: { courseId: f.slug } } }), 1);
    const otherLesson = await prisma.lesson.findUnique({ where: { id: other.ids.a }, include: { section: true } });
    assert.strictEqual(otherLesson?.section.courseId, other.slug, "other course's lesson is untouched");
    assert.strictEqual(otherLesson?.title, 'Welcome');
  });

  test('duplicate lesson IDs in one payload are rejected', async () => {
    const p = await editorPayload(f.slug);
    p[1].lessons!.push({ ...p[0].lessons![0] });
    await assert.rejects(save(f.slug, p), CurriculumValidationError);
  });
});
