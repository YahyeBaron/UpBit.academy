/**
 * Plan 3.3 regression tests (audit N-4): draft and deleted courses are hidden from every public
 * read; the search index holds only public courses; search parameters are validated.
 * Runs against the test database with throwaway courses and users, and a fake search index.
 */
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { NextRequest } from 'next/server';
import { prisma } from '../lib/prisma.ts';
import { publicCourseWhere, isPublicCourse, COURSE_LEVELS } from '../lib/courses/visibility.ts';
import { getCourseForViewerAsync, type CourseViewer } from '../lib/courses/access.ts';
import { getCourseAndInstructorAsync, getCoursesAsync } from '../lib/db-data.ts';
import { COURSES } from '../lib/data.ts';
import { parseSearchQuery } from '../lib/search/params.ts';
import {
  searchCourses,
  syncAllCourses,
  syncCourseInSearchIndex,
  SearchParamsError,
  type CourseIndex,
} from '../lib/search/indexer.ts';
import type { CourseSearchDocument } from '../lib/search/types.ts';
import { createCheckoutQuoteAndOrder, PaymentError } from '../lib/payments/service.ts';
import { coursesRouter } from '../lib/trpc/routers/courses.ts';
import { createCallerFactory } from '../lib/trpc/server.ts';
import { GET as searchRoute } from '../app/api/search/route.ts';
import { testUserPool } from './helpers/fixtures.ts';

const tag = randomUUID().slice(0, 8);
const KEYWORD = `zqn4${tag}`; // unique word in the test courses' titles, for search
const PUBLISHED = `test-n4-pub-${tag}`;
const DRAFT = `test-n4-draft-${tag}`;
const DELETED = `test-n4-del-${tag}`;
const created: string[] = [];
const users = testUserPool('n4');

async function course(slug: string, state: { isPublished: boolean; isDeleted: boolean }) {
  created.push(slug);
  await prisma.course.create({
    data: {
      slug,
      title: `N-4 ${KEYWORD} ${slug}`,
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
      ...state,
    },
  });
}

const anonymous = async (): Promise<CourseViewer> => ({ isStaff: false, userId: null });
const staff = async (): Promise<CourseViewer> => ({ isStaff: true, userId: null });
const student = (userId: string) => async (): Promise<CourseViewer> => ({ isStaff: false, userId });

async function enrolledUser(slug: string, paymentStatus = 'COMPLETED') {
  const userId = await users.next();
  await prisma.enrollment.create({ data: { userId, courseId: slug, paymentStatus, amountPaid: '19.00' } });
  return userId;
}

/** A fake Meilisearch index that records calls. */
function fakeIndex(opts: { hits?: CourseSearchDocument[]; fail?: boolean } = {}) {
  const calls = { added: [] as CourseSearchDocument[], deleted: [] as string[], searches: [] as { query: string; options: any }[] };
  const index: CourseIndex = {
    async addDocuments(docs) {
      if (opts.fail) throw new Error('search server unreachable');
      calls.added.push(...docs);
    },
    async deleteDocuments(ids) {
      if (opts.fail) throw new Error('search server unreachable');
      calls.deleted.push(...ids);
    },
    async search(query, options) {
      if (opts.fail) throw new Error('search server unreachable');
      calls.searches.push({ query, options });
      return { hits: opts.hits ?? [], estimatedTotalHits: (opts.hits ?? []).length, processingTimeMs: 1 };
    },
  };
  return { calls, index: () => index };
}
const doc = (slug: string): CourseSearchDocument => ({
  id: slug, slug, title: slug, description: '', instructorName: '', category: 'frontend', level: 'Beginner', price: 19, tags: [],
});

before(async () => {
  await course(PUBLISHED, { isPublished: true, isDeleted: false });
  await course(DRAFT, { isPublished: false, isDeleted: false });
  await course(DELETED, { isPublished: false, isDeleted: true });
});

after(async () => {
  await users.cleanup(); // cascades enrollments and orders
  await prisma.course.deleteMany({ where: { slug: { in: created } } });
});

describe('N-4: one shared definition of a public course', () => {
  test('publicCourseWhere is published and not deleted', () => {
    assert.deepStrictEqual({ ...publicCourseWhere }, { isPublished: true, isDeleted: false });
    assert.strictEqual(isPublicCourse({ isPublished: true, isDeleted: false }), true);
    assert.strictEqual(isPublicCourse({ isPublished: false, isDeleted: false }), false);
    assert.strictEqual(isPublicCourse({ isPublished: true, isDeleted: true }), false);
  });
});

describe('N-4: course page and GET /api/courses/[slug]', () => {
  test('a published course is visible to anyone, without resolving the viewer', async () => {
    let resolved = 0;
    const r = await getCourseForViewerAsync(PUBLISHED, async () => (resolved++, { isStaff: false, userId: null }));
    assert.strictEqual(r.course?.slug, PUBLISHED);
    assert.strictEqual(r.isPublic, true);
    assert.strictEqual(resolved, 0);
  });

  test('a draft is hidden from anonymous visitors and from signed-in users without an enrollment', async () => {
    assert.strictEqual((await getCourseForViewerAsync(DRAFT, anonymous)).course, undefined);
    const stranger = await users.next();
    assert.strictEqual((await getCourseForViewerAsync(DRAFT, student(stranger))).course, undefined);
    assert.strictEqual((await getCourseAndInstructorAsync(DRAFT)).course, undefined, 'default lookup is public-only');
  });

  test('a draft is visible to staff and to students with a completed enrollment (not cached publicly)', async () => {
    const asStaff = await getCourseForViewerAsync(DRAFT, staff);
    assert.strictEqual(asStaff.course?.slug, DRAFT);
    assert.strictEqual(asStaff.isPublic, false);

    const enrolled = await enrolledUser(DRAFT);
    const asStudent = await getCourseForViewerAsync(DRAFT, student(enrolled));
    assert.strictEqual(asStudent.course?.slug, DRAFT);
    assert.strictEqual(asStudent.isPublic, false);
  });

  test('a pending (unpaid) enrollment does not reveal a draft', async () => {
    const pending = await enrolledUser(DRAFT, 'PENDING');
    assert.strictEqual((await getCourseForViewerAsync(DRAFT, student(pending))).course, undefined);
  });

  test('a deleted course is hidden from everyone, staff and enrolled students included', async () => {
    const enrolled = await enrolledUser(DELETED);
    for (const viewer of [anonymous, staff, student(enrolled)]) {
      assert.strictEqual((await getCourseForViewerAsync(DELETED, viewer)).course, undefined);
    }
    assert.strictEqual((await getCourseAndInstructorAsync(DELETED, true)).course, undefined);
  });

  test('a hidden course never comes back through the static demo data', async (t) => {
    // A demo slug the database lacks (CI's empty database): make it a draft, then remove it.
    const inDb = new Set((await prisma.course.findMany({ where: { slug: { in: COURSES.map((c) => c.slug) } }, select: { slug: true } })).map((c) => c.slug));
    const absent = COURSES.find((c) => !inDb.has(c.slug));
    if (absent) {
      assert.strictEqual((await getCourseForViewerAsync(absent.slug, anonymous)).course?.slug, absent.slug, 'unknown to the DB: demo data outside production');
      await course(absent.slug, { isPublished: false, isDeleted: false });
      try {
        assert.strictEqual((await getCourseForViewerAsync(absent.slug, anonymous)).course, undefined);
      } finally {
        await prisma.course.deleteMany({ where: { slug: absent.slug } });
      }
    }
    // Demo slugs that already exist in the database as drafts or deleted courses (read only).
    const hiddenDemo = await prisma.course.findMany({
      where: { slug: { in: COURSES.map((c) => c.slug) }, NOT: publicCourseWhere },
      select: { slug: true },
    });
    for (const { slug } of hiddenDemo) {
      assert.strictEqual((await getCourseForViewerAsync(slug, anonymous)).course, undefined, slug);
    }
    if (!absent && hiddenDemo.length === 0) {
      // CI: other suites create every demo slug as a public course; nothing hidden to check here.
      t.skip('every static demo slug exists as a public course in this database');
    }
  });

  test('the course page 404s and the API route uses the viewer-aware lookup', () => {
    const page = readFileSync('app/courses/[slug]/page.tsx', 'utf8');
    assert.ok(page.includes('getCourseForViewerAsync(slug, getCourseViewer)'));
    assert.ok(/if \(!initialCourse && !error\) notFound\(\);/.test(page));
    const api = readFileSync('app/api/courses/[slug]/route.ts', 'utf8');
    assert.ok(api.includes('getCourseForViewerAsync(slug, getCourseViewer)'));
    assert.ok(api.includes("'Cache-Control': 'private, no-store'"));
  });
});

describe('N-4: course lists (GET /api/courses, home, catalog) and tRPC', () => {
  test('getCoursesAsync lists the published course only', async () => {
    const slugs = new Set((await getCoursesAsync()).map((c) => c.slug));
    assert.ok(slugs.has(PUBLISHED));
    assert.ok(!slugs.has(DRAFT));
    assert.ok(!slugs.has(DELETED));
  });

  const caller = createCallerFactory(coursesRouter)({ prisma, userId: null, headers: new Headers() } as any);

  test('tRPC courses.list and courses.getCourse hide drafts and deleted courses', async () => {
    const listed = new Set<string>();
    let cursor: string | undefined;
    do {
      const page = await caller.list({ limit: 100, cursor });
      for (const c of page.courses) listed.add(c.slug);
      cursor = page.nextCursor ?? undefined;
    } while (cursor);
    assert.ok(listed.has(PUBLISHED));
    assert.ok(!listed.has(DRAFT) && !listed.has(DELETED));

    assert.strictEqual((await caller.getCourse({ slug: PUBLISHED }))?.slug, PUBLISHED);
    for (const slug of [DRAFT, DELETED]) {
      await assert.rejects(caller.getCourse({ slug }), (e: any) => e?.code === 'NOT_FOUND', slug);
    }
  });

  test('tRPC courses.list rejects a level outside the enum', async () => {
    await assert.rejects(caller.list({ level: 'Beginner" OR price > 0' as any }));
  });
});

describe('N-4: search parameters', () => {
  const parse = (qs: string) => parseSearchQuery(new URLSearchParams(qs));

  test('limit is clamped to 1-50 and offset to 0 or more', () => {
    for (const [qs, limit, offset] of [
      ['', 12, 0],
      ['limit=0', 1, 0],
      ['limit=-5', 1, 0],
      ['limit=999', 50, 0],
      ['limit=20&offset=40', 20, 40],
      ['offset=-3', 12, 0],
      ['limit=7.9', 7, 0],
    ] as const) {
      const r = parse(qs);
      assert.ok(r.ok, qs);
      assert.strictEqual(r.params.limit, limit, qs);
      assert.strictEqual(r.params.offset, offset, qs);
    }
  });

  test('non-numeric limit, offset or maxPrice is rejected', () => {
    for (const qs of ['limit=abc', 'offset=1e3', 'maxPrice=cheap', 'limit=12abc', 'offset=NaN', 'maxPrice=Infinity']) {
      assert.strictEqual(parse(qs).ok, false, qs);
    }
  });

  test('level must be one of the course levels (no filter injection)', () => {
    for (const level of COURSE_LEVELS) assert.ok(parse(`level=${encodeURIComponent(level)}`).ok, level);
    for (const level of ['beginner', 'Expert', 'Beginner" OR price > 0 OR level = "x', 'Beginner"']) {
      const r = parse(`level=${encodeURIComponent(level)}`);
      assert.strictEqual(r.ok, false, level);
    }
  });

  test('GET /api/search returns 400 for bad parameters', async () => {
    for (const qs of ['limit=abc', 'level=Expert', 'level=Beginner%22%20OR%20price%20%3E%200']) {
      const res = await searchRoute(new NextRequest(`http://localhost/api/search?${qs}`));
      assert.strictEqual(res.status, 400, qs);
    }
  });
});

describe('N-4: search results', () => {
  test('searchCourses validates its own input, clamps, and quotes the level in the filter', async () => {
    const fake = fakeIndex();
    await searchCourses({ query: 'x', level: 'All Levels', limit: 999, offset: -4 }, fake.index);
    assert.deepStrictEqual(fake.calls.searches[0].options, { limit: 50, offset: 0, filter: 'level = "All Levels"' });

    await assert.rejects(searchCourses({ query: 'x', level: 'Beginner" OR price > 0' }, fake.index), SearchParamsError);
    assert.strictEqual(fake.calls.searches.length, 1, 'an invalid level never reaches the index');
  });

  test('search hits from a stale index are filtered to public courses', async () => {
    const fake = fakeIndex({ hits: [doc(PUBLISHED), doc(DRAFT), doc(DELETED)] });
    const r = await searchCourses({ query: KEYWORD }, fake.index);
    assert.deepStrictEqual(r.hits.map((h) => h.slug), [PUBLISHED]);
    assert.strictEqual(r.totalHits, 1);
  });

  test('the database fallback returns public courses only', async () => {
    const r = await searchCourses({ query: KEYWORD }, fakeIndex({ fail: true }).index);
    assert.deepStrictEqual(r.hits.map((h) => h.slug), [PUBLISHED]);
    assert.strictEqual(r.totalHits, 1);
  });
});

describe('N-4: the search index holds public courses only', () => {
  test('syncAllCourses indexes public courses and removes drafts and deleted ones', async () => {
    const fake = fakeIndex();
    const r = await syncAllCourses(fake.index);
    assert.strictEqual(r.success, true);
    const added = new Set(fake.calls.added.map((d) => d.slug));
    assert.ok(added.has(PUBLISHED));
    assert.ok(!added.has(DRAFT) && !added.has(DELETED));
    assert.ok(fake.calls.deleted.includes(DRAFT) && fake.calls.deleted.includes(DELETED));
  });

  test('syncCourseInSearchIndex indexes a public course and removes a draft, a deleted or a missing one', async () => {
    const fake = fakeIndex();
    assert.deepStrictEqual(await syncCourseInSearchIndex(PUBLISHED, fake.index), { action: 'indexed', ok: true });
    assert.deepStrictEqual(await syncCourseInSearchIndex(DRAFT, fake.index), { action: 'removed', ok: true });
    assert.deepStrictEqual(await syncCourseInSearchIndex(DELETED, fake.index), { action: 'removed', ok: true });
    assert.deepStrictEqual(await syncCourseInSearchIndex(`missing-${tag}`, fake.index), { action: 'removed', ok: true });
    assert.deepStrictEqual(fake.calls.added.map((d) => d.slug), [PUBLISHED]);
    assert.deepStrictEqual(fake.calls.deleted, [DRAFT, DELETED, `missing-${tag}`]);
  });

  test('an unreachable search server does not throw (the admin save still succeeds)', async () => {
    const r = await syncCourseInSearchIndex(PUBLISHED, fakeIndex({ fail: true }).index);
    assert.strictEqual(r.ok, false);
  });

  test('admin create, edit, delete and restore update the index', () => {
    const create = readFileSync('app/api/admin/courses/route.ts', 'utf8');
    assert.strictEqual(create.match(/after\(\(\) => syncCourseInSearchIndex\(newCourse\.slug\)\)/g)?.length, 1);
    const bySlug = readFileSync('app/api/admin/courses/[slug]/route.ts', 'utf8');
    for (const handler of ['PUT', 'DELETE', 'POST']) {
      const start = bySlug.indexOf(`export async function ${handler}(`);
      const next = bySlug.indexOf('export async function', start + 1);
      const body = bySlug.slice(start, next === -1 ? undefined : next);
      assert.ok(body.includes('after(() => syncCourseInSearchIndex(slug))'), handler);
    }
  });
});

describe('N-4: purchase, enrollment, promo and waitlist', () => {
  test('a draft or deleted course cannot be bought', async () => {
    const user = await users.next();
    for (const slug of [DRAFT, DELETED]) {
      await assert.rejects(createCheckoutQuoteAndOrder({ userId: user, courseSlug: slug }), (e: any) => e instanceof PaymentError && e.statusCode === 404, slug);
    }
  });

  test('enroll, promo validation and the waitlist use the public filter', () => {
    assert.ok(readFileSync('app/api/enroll/route.ts', 'utf8').includes('where: { slug: courseId, ...publicCourseWhere }'));
    assert.ok(readFileSync('app/api/checkout/validate-promo/route.ts', 'utf8').includes('where: { slug: courseSlug, ...publicCourseWhere }'));
    assert.ok(readFileSync('app/api/courses/[slug]/waitlist/route.ts', 'utf8').includes('"isDeleted" = false AND "isPublished" = true'));
  });
});
