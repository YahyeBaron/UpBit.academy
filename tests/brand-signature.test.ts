/**
 * Brand signature on the app pages (UI plan, phase 5). The helpers behind the catalog
 * ledger, the dashboard, the admin table, the instructors page and the thumbnails, plus
 * guards that the numbers on those pages come from data.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { groupCatalog, ledgerNumeral } from '../lib/courses/catalog-ledger.ts';
import { pickNextUp, filledSquares } from '../lib/dashboard/next-up.ts';
import { summarizeCourseSales } from '../lib/admin/course-sales.ts';
import { firstSentences } from '../lib/text.ts';
import { thumbnailTitle, usesGeneratedThumbnail } from '../lib/course-image.ts';

const read = (p: string) => readFileSync(path.join(process.cwd(), p), 'utf8');

describe('5.1 catalog ledger', () => {
  const courses = [
    { slug: 'sd', title: 'System Design', seriesName: '', seriesOrder: null },
    { slug: 'w2', title: 'CS50 - Week 2: Arrays', seriesName: 'CS50 Computer Science', seriesOrder: 2 },
    { slug: 'w0', title: 'CS50 - Week 0: Scratch', seriesName: 'CS50 Computer Science', seriesOrder: 0 },
    { slug: 'fs', title: 'Full Stack Short Course', seriesName: null, seriesOrder: null },
  ];

  test('groups by series in series order; courses without a series come last, by title', () => {
    const groups = groupCatalog(courses);
    assert.deepStrictEqual(
      groups.map((g) => [g.series, g.courses.map((c) => c.slug)]),
      [
        ['CS50 Computer Science', ['w0', 'w2']],
        [null, ['fs', 'sd']],
      ],
    );
  });

  test('the numeral is the real series order, padded; none outside a series', () => {
    assert.strictEqual(ledgerNumeral(courses[2]), '00');
    assert.strictEqual(ledgerNumeral(courses[1]), '02');
    assert.strictEqual(ledgerNumeral(courses[0]), null);
    assert.strictEqual(ledgerNumeral({ slug: 'x', title: 'x', seriesName: 'S', seriesOrder: null }), null);
  });

  test('the catalog shows lesson count and duration from the course data', () => {
    const src = read('components/courses-catalog-client.tsx');
    assert.match(src, /courseLessonCount\(course\)/);
    assert.match(src, /courseDuration\(course\)/);
    assert.match(src, /Every course in the program, in the order you&apos;ll take them\./);
    assert.doesNotMatch(src, /viewMode|UnifiedCourseCard/);
  });
});

describe('5.3 instructors', () => {
  test('two sentences of the bio', () => {
    assert.strictEqual(firstSentences('One. Two! Three? Four.'), 'One. Two!');
    assert.strictEqual(firstSentences('No full stop here'), 'No full stop here');
    assert.strictEqual(firstSentences('  Spaced   out.  Second.  Third. '), 'Spaced out. Second.');
    assert.strictEqual(firstSentences(null), '');
  });

  test('the directory shows no stats and links the real course titles', () => {
    const src = read('app/instructors/page.tsx');
    assert.doesNotMatch(src, /instructor\.courses\b|students|rating/i);
    assert.match(src, /getCoursesAsync/);
    assert.match(src, /firstSentences\(instructor\.bio, 2\)/);
  });
});

describe('5.4 dashboard', () => {
  const e = (courseId: string, progress: number, updatedAt: string, paymentStatus = 'COMPLETED') => ({
    courseId,
    progress,
    updatedAt,
    paymentStatus,
  });

  test('next up is the unfinished course touched last', () => {
    const list = [e('a', 40, '2026-12-01'), e('b', 10, '2026-12-05'), e('c', 100, '2026-12-09'), e('d', 5, '2026-12-10', 'PENDING')];
    assert.strictEqual(pickNextUp(list, ['a', 'b', 'c', 'd'])?.courseId, 'b');
  });

  test('nothing to resume when every course is finished or unavailable', () => {
    assert.strictEqual(pickNextUp([e('a', 100, '2026-12-01')], ['a']), null);
    assert.strictEqual(pickNextUp([e('gone', 30, '2026-12-01')], ['a']), null);
  });

  test('progress squares never show a started course as empty', () => {
    assert.strictEqual(filledSquares(0), 0);
    assert.strictEqual(filledSquares(1), 1);
    assert.strictEqual(filledSquares(44), 4);
    assert.strictEqual(filledSquares(100), 10);
    assert.strictEqual(filledSquares(140), 10);
  });

  test('no stat tiles; the numbers come from the enrollments', () => {
    const src = read('app/dashboard/page.tsx');
    assert.doesNotMatch(src, /averageProgress|Key Metrics|stat\.value/);
    assert.match(src, /pickNextUp\(enrollments/);
    assert.match(src, /ProgressSquares progress=\{nextUpEnrollment\.progress\}/);
  });
});

describe('5.5 admin overview', () => {
  test('per-course rows and a totals row from the enrollment groups', () => {
    const { rows, totals } = summarizeCourseSales(
      [
        { slug: 'a', title: 'Course A' },
        { slug: 'b', title: 'Course B' },
        { slug: 'c', title: 'Course C' },
      ],
      [
        { courseId: 'a', paymentStatus: 'COMPLETED', count: 3, amount: 15 },
        { courseId: 'a', paymentStatus: 'PENDING', count: 2, amount: 0 },
        { courseId: 'b', paymentStatus: 'COMPLETED', count: 4, amount: 0 },
        { courseId: 'b', paymentStatus: 'FAILED', count: 7, amount: 0 },
        { courseId: 'gone', paymentStatus: 'COMPLETED', count: 1, amount: 4.5 },
      ],
    );
    assert.deepStrictEqual(
      rows.map((r) => [r.slug, r.title, r.paid, r.pending, r.revenue]),
      [
        ['a', 'Course A', 3, 2, 15],
        ['gone', 'gone', 1, 0, 4.5],
        ['b', 'Course B', 4, 0, 0],
      ],
    );
    assert.deepStrictEqual(totals, { paid: 8, pending: 2, revenue: 19.5 });
  });

  test('no third-party avatar service and no unchecked "live" badge', () => {
    const src = read('app/admin/page.tsx');
    assert.doesNotMatch(src, /dicebear|Platform Live/);
    assert.match(src, /<tfoot/);
  });
});

describe('5.6 thumbnails', () => {
  test('uploaded images are kept; stock renders and missing images get the template', () => {
    assert.strictEqual(usesGeneratedThumbnail('https://y0d4ywp91b.ufs.sh/f/abc'), false);
    assert.strictEqual(usesGeneratedThumbnail('/assets/w-rc.jpg'), true);
    assert.strictEqual(usesGeneratedThumbnail(''), true);
    assert.strictEqual(usesGeneratedThumbnail(null), true);
  });

  test('the title drops a "… Week N:" prefix only when the numeral is shown', () => {
    assert.strictEqual(thumbnailTitle('CS50 - Week 2: Arrays', '02'), 'Arrays');
    assert.strictEqual(thumbnailTitle('CS50 - Week 2: Arrays', null), 'CS50 - Week 2: Arrays');
    assert.strictEqual(thumbnailTitle('Week 3:', '03'), 'Week 3:');
  });
});

describe('5.7 glyphs and 5.8 Clerk', () => {
  test('five glyphs on the Lucide stroke rules, used in the curriculum', () => {
    const src = read('components/icons/glyphs.tsx');
    for (const name of ['SemesterGlyph', 'ProjectGlyph', 'CodeReviewGlyph', 'DeployGlyph', 'AgentGlyph']) {
      assert.match(src, new RegExp(`export function ${name}`));
    }
    assert.match(src, /strokeWidth=\{1\.75\}/);
    assert.match(src, /strokeLinecap="square"/);
    assert.match(read('components/curriculum-section.tsx'), /SemesterGlyph|ProjectGlyph/);
  });

  test('one Clerk appearance, used by the provider and both auth pages', () => {
    const appearance = read('lib/clerk-appearance.ts');
    assert.match(appearance, /colorPrimary: C\.coral/);
    assert.match(appearance, /height: '44px', borderRadius: '12px'/);
    assert.match(appearance, /textTransform: 'none'/);
    assert.match(read('app/layout.tsx'), /appearance=\{clerkAppearance\}/);
    for (const p of ['app/(auth)/login/[[...login]]/page.tsx', 'app/(auth)/signup/[[...signup]]/page.tsx']) {
      const src = read(p);
      assert.match(src, /appearance=\{clerkAppearance\}/);
      assert.doesNotMatch(src, /radial-gradient/);
    }
  });
});
