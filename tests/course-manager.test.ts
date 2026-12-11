/**
 * Plan 3.5 regression tests (audit H-3, N-9): course resources are managed by staff, and an
 * admin-panel login works on its own (no student account); the admin editor's Resources tab
 * sends the course and checks responses. Runs against the test database for the schema change.
 */
import { test, describe, after } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { prisma } from '../lib/prisma.ts';
import { canManageCourse, type CourseManager } from '../lib/courses/resources.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const section = (src: string, name: string) =>
  src.slice(src.indexOf(`export async function ${name}`)).split('export async function')[1];
const keys: string[] = [];

after(async () => {
  await prisma.uploadedFile.deleteMany({ where: { key: { in: keys } } });
});

describe('H-3: who may manage a course', () => {
  const admin: CourseManager = { kind: 'admin', adminId: 'a1', userId: null, uploadedBy: 'admin:a1' };
  const staffAdmin: CourseManager = { kind: 'staff', userId: 'u1', role: 'ADMIN', uploadedBy: 'u1' };
  const instructor: CourseManager = { kind: 'staff', userId: 'u2', role: 'INSTRUCTOR', uploadedBy: 'u2', instructorId: 'someone' };
  const unlinked: CourseManager = { kind: 'staff', userId: 'u3', role: 'INSTRUCTOR', uploadedBy: 'u3', instructorId: null };
  const live = { isDeleted: false, instructorId: 'someone' };
  const deleted = { isDeleted: true, instructorId: 'someone' };

  test('admins (panel login or ADMIN role) manage any course; deleted courses take nothing', () => {
    assert.strictEqual(canManageCourse(admin, live), true);
    assert.strictEqual(canManageCourse(staffAdmin, live), true);
    assert.strictEqual(canManageCourse(admin, deleted), false);
    assert.strictEqual(canManageCourse(staffAdmin, deleted), false);
  });

  test('plan 6.1: instructors manage only their own courses; unlinked instructors nothing', () => {
    assert.strictEqual(canManageCourse(instructor, live), true);
    assert.strictEqual(canManageCourse(instructor, { isDeleted: false, instructorId: 'other' }), false);
    assert.strictEqual(canManageCourse(instructor, deleted), false);
    assert.strictEqual(canManageCourse(unlinked, live), false);
  });
});

describe('N-9: admin-panel uploads without a student account', () => {
  test('an uploaded file can be stored with no user (admin-panel login)', async () => {
    const key = `test-n9-${randomUUID()}`;
    keys.push(key);
    const row = await prisma.uploadedFile.create({
      data: { key, url: 'https://utfs.io/f/x.pdf', name: 'slides.pdf', uploadedBy: 'admin:test', userId: null },
    });
    assert.strictEqual(row.userId, null);
    assert.strictEqual(row.uploadedBy, 'admin:test');
  });

  test('requireCourseManager accepts an admin-panel session alone and prefers a staff account', () => {
    const src = read('lib/auth-policy.ts');
    const fn = src.slice(src.indexOf('export async function requireCourseManager'), src.indexOf('export async function assertCanManageCourse'));
    assert.ok(fn.indexOf("dbUser.role === 'ADMIN' || dbUser.role === 'INSTRUCTOR'") < fn.indexOf('admin?.isActive'));
    assert.ok(fn.includes("uploadedBy: `admin:${admin.id}`"));
    assert.ok(fn.includes('userId: null'));
  });
});

describe('Routes and the admin editor', () => {
  test('resource writes need a course manager for that course', () => {
    const src = read('app/api/resources/route.ts');
    for (const m of ['POST', 'DELETE']) {
      const body = section(src, m);
      assert.ok(body.includes('requireCourseManager()'), m);
      assert.ok(body.includes('assertCanManageCourse(manager, courseId)'), m);
    }
    assert.ok(section(src, 'POST').includes('userId: manager.userId'));
  });

  test('staff list resources without an enrollment; students still need course access', () => {
    const body = section(read('app/api/resources/route.ts'), 'GET');
    assert.ok(body.includes('getCourseViewer()'));
    assert.ok(/if \(!viewer\.isStaff\) \{[\s\S]*requireCourseAccess\(/.test(body));
  });

  test('the uploader checks the course with the same rule', () => {
    const src = read('app/api/uploadthing/core.ts');
    const uploader = src.slice(src.indexOf('courseResourceUploader'));
    assert.ok(uploader.includes('requireCourseManager()'));
    assert.ok(uploader.includes('assertCanManageCourse(manager, courseId)'));
    assert.ok(uploader.includes('userId: metadata.userId'));
  });

  test('the editor sends the course with uploads and deletes, and checks every response', () => {
    const src = read('components/admin/course-editor.tsx');
    assert.ok(src.includes("'x-course-id': formData.slug"));
    assert.ok(src.includes("'x-lesson-id': selectedLessonForResource"));
    assert.ok(src.includes('&courseId=${encodeURIComponent(formData.slug)}'));
    assert.ok(src.includes("if (!res.ok) throw new Error('delete failed')"));
    assert.ok(src.includes("if (!res.ok) throw new Error(data.error || 'Failed to fetch resources')"));
    assert.ok(src.includes('if (!saved.ok) failed++'));
  });
});
