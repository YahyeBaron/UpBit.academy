/**
 * Plan 6.1 regression tests (audit M-2): instructors manage, upload to and moderate only their own
 * courses (via the tutor profile linked to their account); admins manage everything; private
 * notes belong to their owner only. Runs against the test database with throwaway rows.
 */
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { prisma } from '../lib/prisma.ts';
import {
  AuthError,
  assertCanManageCourse,
  assertCanManageLesson,
  assertCanModerateDiscussion,
  validateOwnership,
} from '../lib/auth-policy.ts';
import type { CourseManager } from '../lib/courses/resources.ts';
import { testUserPool } from './helpers/fixtures.ts';

const tag = randomUUID().slice(0, 8);
const INST_A = `test-m2-a-${tag}`;
const INST_B = `test-m2-b-${tag}`;
const COURSE_A = `test-m2-ca-${tag}`;
const COURSE_B = `test-m2-cb-${tag}`;
const COURSE_DEL = `test-m2-cd-${tag}`;
const LESSON_A = `les_m2_a_${tag}`;
const LESSON_B = `les_m2_b_${tag}`;
const users = testUserPool('m2');
const read = (f: string) => readFileSync(f, 'utf8');

const admin: CourseManager = { kind: 'admin', adminId: 'a', userId: null, uploadedBy: 'admin:a' };
const instA: CourseManager = { kind: 'staff', userId: 'ua', role: 'INSTRUCTOR', uploadedBy: 'ua', instructorId: INST_A };
const unlinked: CourseManager = { kind: 'staff', userId: 'un', role: 'INSTRUCTOR', uploadedBy: 'un', instructorId: null };

const status = (code: number) => (err: unknown) => err instanceof AuthError && err.statusCode === code;

async function instructor(id: string) {
  await prisma.instructor.create({ data: { id, name: id, title: 't', bio: 'b', avatar: '/a.png', cover: '/c.png' } });
}
async function course(slug: string, instructorId: string, lessonId: string | null, isDeleted = false) {
  await prisma.course.create({
    data: {
      slug, title: slug, tagline: 't', category: 'frontend', image: '/assets/w-rc.jpg', description: 't',
      longDescription: 't', instructorId, duration: '1h', level: 'Beginner', price: '19.00', originalPrice: '19.00',
      lastUpdated: '2026', isPublished: true, isDeleted,
      ...(lessonId
        ? { curriculum: { create: [{ title: 'S', order: 1, lessons: { create: [{ id: lessonId, title: 'L', duration: '', type: 'video', order: 1 }] } }] } }
        : {}),
    },
  });
}

before(async () => {
  await instructor(INST_A);
  await instructor(INST_B);
  await course(COURSE_A, INST_A, LESSON_A);
  await course(COURSE_B, INST_B, LESSON_B);
  await course(COURSE_DEL, INST_A, null, true);
});

after(async () => {
  await users.cleanup();
  await prisma.course.deleteMany({ where: { slug: { in: [COURSE_A, COURSE_B, COURSE_DEL] } } });
  await prisma.instructor.deleteMany({ where: { id: { in: [INST_A, INST_B] } } });
});

describe('M-2: course management by ownership', () => {
  test('an instructor manages their own course, not another instructor’s', async () => {
    await assertCanManageCourse(instA, COURSE_A);
    await assert.rejects(() => assertCanManageCourse(instA, COURSE_B), status(403));
    await assertCanManageLesson(instA, LESSON_A);
    await assert.rejects(() => assertCanManageLesson(instA, LESSON_B), status(403));
  });

  test('an instructor account with no linked profile manages nothing', async () => {
    await assert.rejects(() => assertCanManageCourse(unlinked, COURSE_A), status(403));
  });

  test('admins manage every course; only admins may open an archived one', async () => {
    await assertCanManageCourse(admin, COURSE_A);
    await assertCanManageCourse(admin, COURSE_B);
    await assertCanManageCourse(admin, COURSE_DEL, { allowDeletedForAdmins: true });
    await assert.rejects(() => assertCanManageCourse(admin, COURSE_DEL), status(404));
    await assert.rejects(() => assertCanManageCourse(instA, COURSE_DEL, { allowDeletedForAdmins: true }), status(404));
  });

  test('one account per tutor profile', async () => {
    const u1 = await users.next();
    const u2 = await users.next();
    await prisma.user.update({ where: { id: u1 }, data: { role: 'INSTRUCTOR', instructorId: INST_A } });
    await assert.rejects(() => prisma.user.update({ where: { id: u2 }, data: { role: 'INSTRUCTOR', instructorId: INST_A } }));
    await prisma.user.update({ where: { id: u1 }, data: { instructorId: null } });
  });
});

describe('M-2: moderation and private notes', () => {
  test('a post can be removed by its author, an admin, or the course’s own instructor', async () => {
    const author = { id: 'author', role: 'student' };
    const post = (courseId: string) => ({ userId: 'author', courseId });
    await assertCanModerateDiscussion(author, post(COURSE_B));
    await assertCanModerateDiscussion({ id: 'adm', role: 'ADMIN' }, post(COURSE_B));
    await assertCanModerateDiscussion({ id: 'ia', role: 'INSTRUCTOR', instructorId: INST_A }, post(COURSE_A));
    await assert.rejects(
      () => assertCanModerateDiscussion({ id: 'ia', role: 'INSTRUCTOR', instructorId: INST_A }, post(COURSE_B)),
      status(403)
    );
    await assert.rejects(() => assertCanModerateDiscussion({ id: 'other', role: 'student' }, post(COURSE_A)), status(403));
  });

  test('notes belong to their owner only, whatever the role', () => {
    assert.strictEqual(validateOwnership('me', 'me', 'student'), true);
    for (const role of ['ADMIN', 'INSTRUCTOR']) {
      assert.throws(() => validateOwnership('student-1', 'staff-1', role), status(403), role);
    }
  });
});

describe('M-2: routes', () => {
  const section = (src: string, name: string) => src.slice(src.indexOf(`export async function ${name}`)).split('export async function')[1];

  test('course detail, edit and waitlist check ownership; archiving is admin-only', () => {
    const slug = read('app/api/admin/courses/[slug]/route.ts');
    for (const m of ['GET', 'PUT']) assert.ok(section(slug, m).includes('assertCanManageCourse(manager, slug'), m);
    assert.ok(section(slug, 'PUT').includes('Only an admin can change the course instructor'));
    assert.ok(section(slug, 'DELETE').includes('requireAdminOnly()'));
    assert.ok(read('app/api/admin/courses/[slug]/waitlist/route.ts').includes('assertCanManageCourse(manager, slug'));
  });

  test('course list and create are limited to the instructor’s own profile', () => {
    const src = read('app/api/admin/courses/route.ts');
    assert.ok(section(src, 'GET').includes('courses.filter((c) => c.instructorId === own)'));
    assert.ok(section(src, 'POST').includes('isAdminManager(manager) ? parsedData.instructorId : (ownInstructorId as string)'));
  });

  test('tutor profiles: add/remove admin-only, edit own only', () => {
    assert.ok(section(read('app/api/admin/instructors/route.ts'), 'POST').includes('requireAdminOnly()'));
    const one = read('app/api/admin/instructors/[id]/route.ts');
    assert.ok(section(one, 'DELETE').includes('requireAdminOnly()'));
    assert.ok(section(one, 'PUT').includes('managedInstructorId(manager) !== id'));
  });

  test('quizzes and lesson overviews check the lesson’s course', () => {
    const list = read('app/api/admin/quizzes/route.ts');
    assert.ok(section(list, 'GET').includes('assertCanManageLesson(manager, lessonId)'));
    assert.ok(section(list, 'POST').includes('assertCanManageLesson(manager, lessonId)'));
    const one = read('app/api/admin/quizzes/[quizId]/route.ts');
    for (const m of ['GET', 'PUT', 'DELETE']) assert.ok(section(one, m).includes('authorizeQuiz(quizId)'), m);
    assert.ok(read('app/api/admin/lessons/[lessonId]/overview/route.ts').includes('assertCanManageLesson(manager, lessonId)'));
  });

  test('discussion deletes use the moderation rule', () => {
    assert.ok(read('app/api/discussions/route.ts').includes('assertCanModerateDiscussion(dbUser'));
    assert.ok(read('app/api/discussions/[threadId]/replies/route.ts').includes('assertCanModerateDiscussion(dbUser'));
  });

  test('admins link an instructor account to its tutor profile', () => {
    assert.ok(read('app/api/admin/users/[id]/route.ts').includes('That instructor profile is already linked to another account'));
    assert.ok(read('app/admin/users/page.tsx').includes('No tutor profile (manages nothing)'));
  });
});
