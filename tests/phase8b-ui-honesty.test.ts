/**
 * Plan 8 part B regression tests: N-19 / FU-12 (unknown course pages are a real 404; checkout never
 * shows built-in sample prices), N-20 (discount badge from real prices; free courses), N-21 / FU-9
 * (the dashboard lists purchased courses even after they are unpublished; never deleted ones).
 */
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import { existsSync, readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { prisma } from '../lib/prisma.ts';
import { getEnrolledCoursesAsync } from '../lib/db-data.ts';
import { priceInfo } from '../lib/course-stats.ts';

const tag = randomUUID().slice(0, 8);
const PUB = `test-n21-pub-${tag}`;
const UNPUB = `test-n21-unpub-${tag}`;
const DEL = `test-n21-del-${tag}`;
const read = (f: string) => readFileSync(f, 'utf8');

async function course(slug: string, isPublished: boolean, isDeleted: boolean) {
  await prisma.course.create({
    data: {
      slug, title: slug, tagline: 't', category: 'frontend', image: '/assets/w-rc.jpg', description: 't', longDescription: 't',
      instructorId: 'yahye', duration: '1h', level: 'Beginner', price: '19.00', originalPrice: '19.00', lastUpdated: '2026',
      isPublished, isDeleted,
    },
  });
}

before(async () => {
  await course(PUB, true, false);
  await course(UNPUB, false, false);
  await course(DEL, true, true);
});

after(async () => {
  await prisma.course.deleteMany({ where: { slug: { in: [PUB, UNPUB, DEL] } } });
});

describe('N-21 / FU-9: the dashboard lists the student’s own courses', () => {
  test('published and unpublished-after-purchase courses are listed; deleted ones never', async () => {
    const courses = await getEnrolledCoursesAsync([PUB, UNPUB, DEL]);
    assert.deepStrictEqual(courses.map((c) => c.slug).sort(), [PUB, UNPUB].sort());
    assert.deepStrictEqual(await getEnrolledCoursesAsync([]), []);
  });

  test('dashboard and My courses load by enrollment, not from the public catalogue', () => {
    for (const f of ['app/dashboard/page.tsx', 'app/dashboard/my-courses/page.tsx']) {
      const src = read(f);
      assert.ok(src.includes('getEnrolledCoursesAsync('), f);
      assert.ok(!src.includes('getCoursesAsync()'), f);
      assert.ok(src.includes("paymentStatus === 'COMPLETED'"), `${f}: only paid enrollments`);
    }
  });
});

describe('N-19 / FU-12: unknown courses and checkout prices', () => {
  test('the course page has no loading screen, so "not found" becomes a real 404', () => {
    assert.ok(!existsSync('app/courses/[slug]/loading.tsx'));
    assert.ok(!existsSync('app/courses/loading.tsx'), 'catalogue loading screen moved into its own group');
    assert.ok(existsSync('app/courses/(catalog)/loading.tsx') && existsSync('app/courses/(catalog)/page.tsx'));
    assert.ok(read('app/courses/[slug]/page.tsx').includes('notFound()'));
  });

  test('checkout never falls back to the built-in sample catalogue', () => {
    const src = read('app/checkout/page.tsx');
    assert.ok(!/\bCOURSES\b/.test(src));
    assert.ok(src.includes("We couldn&apos;t load this course"));
    assert.ok(src.includes('r.status === 404'));
  });
});

describe('N-20: honest prices', () => {
  test('discount only when the original price is higher; free is free', () => {
    assert.deepStrictEqual(priceInfo(10, 20), { isFree: false, original: 20, percentOff: 50 });
    assert.deepStrictEqual(priceInfo(19, 19), { isFree: false, original: null, percentOff: null });
    assert.deepStrictEqual(priceInfo(0, 50), { isFree: true, original: null, percentOff: null });
    const page = read('components/course-detail-client.tsx');
    assert.ok(page.includes("price.isFree ? 'Enroll for free'"));
    assert.ok(!/70% OFF/.test(page));
  });
});
