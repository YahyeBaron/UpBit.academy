/**
 * Homepage in React (UI plan, phase 7): the sections render in the Webflow page's order, the course
 * cards keep their old classes, the moved styles keep the hero padding, and no section or image is
 * added or lost.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { levelClass } from '../components/home/home-course-cards.tsx';
import { formatTime } from '../components/home/behaviors/video-player.ts';

const read = (p: string) => readFileSync(path.join(process.cwd(), p), 'utf8');
const SECTIONS = 'components/home/sections';

describe('homepage sections', () => {
  test('the page renders the sections in the original order', () => {
    const page = read('app/(marketing)/page.tsx');
    const order = [
      'HomeModals', 'HeroSection', 'DemandSection', 'CoursesSection', 'LifecycleSection', 'IntroSection',
      'BuildersSection', 'MethodSection', 'BlocksSection', 'CurriculumSection', 'CohortSection',
      'ReportSection', 'CareerSection', 'AdmissionSection', 'EligibilitySection', 'FaqSection', 'AfeCourseSection',
    ];
    const at = order.map((name) => page.indexOf(`<${name}`));
    at.forEach((i, k) => assert.ok(i > -1, `${order[k]} is not rendered`));
    assert.deepStrictEqual([...at].sort((a, b) => a - b), at);
  });

  test('15 sections and 95 images (the Webflow page minus the journey widget, removed 2026-12-10)', () => {
    const files = readdirSync(SECTIONS).map((f) => read(`${SECTIONS}/${f}`));
    const count = (re: RegExp) => files.reduce((n, src) => n + (src.match(re) || []).length, 0);
    assert.strictEqual(count(/<section\b/g), 15);
    assert.strictEqual(count(/<img\b/g), 95);
  });

  test('the "AI-Native Journey" widget is gone from the cohort section, with its CSS and script', () => {
    assert.doesNotMatch(read(`${SECTIONS}/cohort-section.tsx`), /bitscholar-lab|data-bsl/);
    assert.doesNotMatch(read('public/assets/css/home.css'), /\.bsl\b/);
    assert.doesNotMatch(read('components/home/home-shell.tsx'), /CohortJourney/);
  });

  test('the curriculum section keeps its original look and scroll animation', () => {
    assert.match(read('components/curriculum-section.tsx'), /from 'framer-motion'/);
  });

  test('the moved stylesheet keeps the hero padding the inline !important used to set', () => {
    assert.match(read('public/assets/css/home.css'), /#header > \.add-hero-padding \{\s*padding-top: 5\.5rem !important;/);
    assert.match(read('app/(marketing)/page.tsx'), /href="\/assets\/css\/home\.css"/);
  });
});

describe('homepage helpers', () => {
  test('course level badge classes', () => {
    assert.strictEqual(levelClass('Advanced'), 'advanced');
    assert.strictEqual(levelClass('Intermediate'), 'intermediate');
    assert.strictEqual(levelClass('Beginner'), 'beginner');
    assert.strictEqual(levelClass('All levels'), 'beginner');
  });

  test('video time format', () => {
    assert.strictEqual(formatTime(0), '00:00');
    assert.strictEqual(formatTime(75.9), '01:15');
    assert.strictEqual(formatTime(3725), '1:02:05');
    assert.strictEqual(formatTime(NaN), '00:00');
  });
});
