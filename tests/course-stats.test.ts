/**
 * Course numbers shown to students come from real data only (UI plan, phase 1):
 * durations from lessons, discounts from the two prices, "includes" from the course,
 * and no ratings, review counts or student counts in the public pages.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import {
  parseDurationSeconds,
  formatDuration,
  courseDuration,
  courseLessonCount,
  priceInfo,
  formatMonthYear,
  courseIncludes,
} from '../lib/course-stats.ts';

// Test lessons have a video: only lessons with one have a duration (phase 6).
const lesson = (duration: string) => ({ id: duration, title: 't', duration, type: 'video' as const, hasVideo: true });
const courseWith = (...durations: string[]) => ({ curriculum: [{ title: 's', lessons: durations.map(lesson) }] });

describe('parseDurationSeconds', () => {
  test('clock formats', () => {
    assert.strictEqual(parseDurationSeconds('19:30'), 1170);
    assert.strictEqual(parseDurationSeconds('1:02:03'), 3723);
  });
  test('unit formats', () => {
    assert.strictEqual(parseDurationSeconds('10m'), 600);
    assert.strictEqual(parseDurationSeconds('45 min'), 2700);
    assert.strictEqual(parseDurationSeconds('1h 20m'), 4800);
    assert.strictEqual(parseDurationSeconds('90s'), 90);
    assert.strictEqual(parseDurationSeconds('12'), 720);
  });
  test('unknown is null, not zero', () => {
    assert.strictEqual(parseDurationSeconds(''), null);
    assert.strictEqual(parseDurationSeconds(undefined), null);
    assert.strictEqual(parseDurationSeconds('soon'), null);
  });
});

describe('courseDuration', () => {
  test('sums the lessons (CS50 week 2 lessons add up to 2 h 11 m)', () => {
    const c = courseWith('19:30', '21:00', '23:45', '18:20', '20:15', '28:00');
    assert.strictEqual(courseDuration(c)?.label, '2 h 11 m');
    assert.strictEqual(courseLessonCount(c), 6);
  });
  test('no lessons means no duration', () => {
    assert.strictEqual(courseDuration({ curriculum: [] }), null);
    assert.strictEqual(courseLessonCount({ curriculum: [] }), 0);
  });
  test('formatDuration', () => {
    assert.strictEqual(formatDuration(45 * 60), '45 m');
    assert.strictEqual(formatDuration(2 * 3600), '2 h');
    assert.strictEqual(formatDuration(20), 'under 1 m');
  });
});

describe('priceInfo', () => {
  test('free courses show no struck-through price and no discount', () => {
    assert.deepStrictEqual(priceInfo(0, 69), { isFree: true, original: null, percentOff: null });
  });
  test('discount is computed from the prices', () => {
    assert.deepStrictEqual(priceInfo(5, 50), { isFree: false, original: 50, percentOff: 90 });
    assert.deepStrictEqual(priceInfo(25, 89), { isFree: false, original: 89, percentOff: 72 });
  });
  test('no discount when the original is not higher', () => {
    assert.deepStrictEqual(priceInfo(25, 25), { isFree: false, original: null, percentOff: null });
    assert.deepStrictEqual(priceInfo(25, 0), { isFree: false, original: null, percentOff: null });
  });
});

describe('formatMonthYear and courseIncludes', () => {
  test('month and year from ISO', () => {
    assert.strictEqual(formatMonthYear('2026-12-09T10:00:00.000Z'), 'Dec 2026');
    assert.strictEqual(formatMonthYear(undefined), null);
    assert.strictEqual(formatMonthYear('not a date'), null);
  });
  test('includes are generated from the course', () => {
    const c = { ...courseWith('10:00', '20:00'), hasCertificate: true, seriesName: 'CS50 Computer Science' };
    assert.deepStrictEqual(courseIncludes(c), [
      '2 lessons (30 m)',
      'Certificate of completion',
      'Part of the CS50 Computer Science series',
    ]);
    assert.deepStrictEqual(courseIncludes({ curriculum: [], hasCertificate: false }), []);
  });
});

describe('public pages render no invented numbers', () => {
  const root = path.resolve(import.meta.dirname, '..');
  const files = [
    'components/course-detail-client.tsx',
    'components/courses-catalog-client.tsx',
    'app/instructors/page.tsx',
    'app/instructors/[id]/page.tsx',
    'app/checkout/page.tsx',
    'app/dashboard/page.tsx',
    'components/home/home-course-cards.tsx',
  ];
  for (const file of files) {
    test(file, () => {
      const src = readFileSync(path.join(root, file), 'utf8');
      for (const bad of [/\.rating\b/, /\.reviews\b/, /\.students\b/, /70% OFF/, /\|\| 4\.95/, /\|\| 980/, /course\.includes\b/, /course\.lastUpdated/, /Student Reviews/, /Accreditation/]) {
        assert.ok(!bad.test(src), `${file} still uses ${bad}`);
      }
    });
  }
  test('the homepage has no "Applications closing soon" banner', () => {
    const dir = path.join(root, 'components/home/sections');
    for (const f of readdirSync(dir)) {
      assert.ok(!readFileSync(path.join(dir, f), 'utf8').includes('Applications closing soon'), f);
    }
  });
});
