/**
 * Feature F-1: lesson overviews in Markdown. Staff write them; students read them in the Overview
 * tab with the same access rules as the lesson video. Runs against the test database with a
 * throwaway course.
 */
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import React, { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { prisma } from '../lib/prisma.ts';
import {
  canReadLessonOverview,
  getLessonOverviewForViewer,
  normalizeOverviewMarkdown,
  MAX_OVERVIEW_CHARS,
} from '../lib/courses/lesson-overview.ts';
import { testUserPool } from './helpers/fixtures.ts';

const tag = randomUUID().slice(0, 8);
const PUBLIC = `test-f1-pub-${tag}`;
const DRAFT = `test-f1-draft-${tag}`;
const PAID = `les_f1_paid_${tag}`;
const PREVIEW = `les_f1_prev_${tag}`;
const DRAFT_PREVIEW = `les_f1_dprev_${tag}`;
const users = testUserPool('f1');
// tsx compiles the component's JSX in classic mode here, which needs a global React.
(globalThis as { React?: typeof React }).React = React;
let LessonMarkdown: typeof import('../components/lesson/markdown-content.tsx').LessonMarkdown;
before(async () => {
  ({ LessonMarkdown } = await import('../components/lesson/markdown-content.tsx'));
});
const html = (md: string) => renderToStaticMarkup(createElement(LessonMarkdown, { markdown: md }));

async function course(slug: string, isPublished: boolean, lessons: { id: string; preview: boolean }[]) {
  await prisma.course.create({
    data: {
      slug,
      title: `F-1 ${slug}`,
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
      isPublished,
      isDeleted: false,
      curriculum: {
        create: [
          {
            title: 'Section 1',
            order: 1,
            lessons: {
              create: lessons.map((l, i) => ({ ...l, title: `Lesson ${i + 1}`, duration: '', type: 'video', order: i + 1 })),
            },
          },
        ],
      },
    },
  });
  for (const l of lessons) {
    await prisma.lessonOverview.create({ data: { lessonId: l.id, markdown: `# Overview ${l.id}` } });
  }
}

before(async () => {
  await course(PUBLIC, true, [
    { id: PAID, preview: false },
    { id: PREVIEW, preview: true },
  ]);
  await course(DRAFT, false, [{ id: DRAFT_PREVIEW, preview: true }]);
});

after(async () => {
  await users.cleanup();
  await prisma.course.deleteMany({ where: { slug: { in: [PUBLIC, DRAFT] } } }); // cascades lessons and overviews
});

describe('F-1: who can read an overview', () => {
  test('rules match lesson video access', () => {
    const pub = { isPublished: true, isDeleted: false };
    const draft = { isPublished: false, isDeleted: false };
    const gone = { isPublished: true, isDeleted: true };
    const r = (isStaff: boolean, isEnrolled: boolean, preview: boolean, c: typeof pub) =>
      canReadLessonOverview({ isStaff, isEnrolled, preview, course: c });
    assert.strictEqual(r(false, false, false, pub), false, 'paid lesson, not enrolled');
    assert.strictEqual(r(false, true, false, pub), true, 'enrolled');
    assert.strictEqual(r(false, false, true, pub), true, 'free preview of a public course');
    assert.strictEqual(r(false, false, true, draft), false, 'preview of a draft course');
    assert.strictEqual(r(false, true, false, draft), true, 'enrolled keeps access to an unpublished course');
    assert.strictEqual(r(false, true, false, gone), false, 'deleted course');
    assert.strictEqual(r(true, false, false, gone), true, 'staff');
  });

  test('a paid lesson overview is locked for visitors and students who are not enrolled', async () => {
    assert.deepStrictEqual(await getLessonOverviewForViewer(PUBLIC, PAID, { isStaff: false, userId: null }), { status: 'forbidden' });
    const stranger = await users.next();
    assert.deepStrictEqual(await getLessonOverviewForViewer(PUBLIC, PAID, { isStaff: false, userId: stranger }), { status: 'forbidden' });

    const pending = await users.next();
    await prisma.enrollment.create({ data: { userId: pending, courseId: PUBLIC, paymentStatus: 'PENDING', amountPaid: '19.00' } });
    assert.strictEqual((await getLessonOverviewForViewer(PUBLIC, PAID, { isStaff: false, userId: pending })).status, 'forbidden');
  });

  test('enrolled students and staff read it; anyone reads a free preview', async () => {
    const student = await users.next();
    await prisma.enrollment.create({ data: { userId: student, courseId: PUBLIC, paymentStatus: 'COMPLETED', amountPaid: '19.00' } });
    const enrolled = await getLessonOverviewForViewer(PUBLIC, PAID, { isStaff: false, userId: student });
    assert.strictEqual(enrolled.status, 'ok');
    assert.strictEqual(enrolled.status === 'ok' && enrolled.markdown, `# Overview ${PAID}`);

    assert.strictEqual((await getLessonOverviewForViewer(PUBLIC, PAID, { isStaff: true, userId: null })).status, 'ok');
    assert.strictEqual((await getLessonOverviewForViewer(PUBLIC, PREVIEW, { isStaff: false, userId: null })).status, 'ok');
  });

  test('draft courses and wrong course/lesson pairs look like not found', async () => {
    const anon = { isStaff: false, userId: null };
    assert.deepStrictEqual(await getLessonOverviewForViewer(DRAFT, DRAFT_PREVIEW, anon), { status: 'not_found' });
    assert.deepStrictEqual(await getLessonOverviewForViewer(DRAFT, PREVIEW, anon), { status: 'not_found' });
    assert.deepStrictEqual(await getLessonOverviewForViewer(PUBLIC, 'nope', anon), { status: 'not_found' });
  });

  test('overviews are never part of public course data', () => {
    for (const f of ['lib/db-data.ts', 'lib/trpc/routers/courses.ts', 'app/api/courses/[slug]/route.ts', 'app/api/courses/route.ts']) {
      assert.ok(!/overview\s*:\s*(true|\{)/.test(readFileSync(f, 'utf8')), `${f} must not include overviews`);
    }
  });

  test('the staff endpoint requires a course manager for the lesson (plan 6.1)', () => {
    const src = readFileSync('app/api/admin/lessons/[lessonId]/overview/route.ts', 'utf8');
    for (const method of ['GET', 'PUT', 'DELETE']) {
      const body = src.slice(src.indexOf(`export async function ${method}`)).split('export async function')[1];
      assert.ok(body.includes('await authorize(lessonId)'), method);
    }
  });
});

describe('F-1: storing Markdown', () => {
  test('keeps indentation and hard line breaks; removes control characters', () => {
    const md = '\r\n\r\n# Title\r\n\r\n- item\r\n    - nested\r\nline one  \r\nline two\u0000‮\n\n\n';
    assert.strictEqual(normalizeOverviewMarkdown(md), '# Title\n\n- item\n    - nested\nline one  \nline two');
  });

  test('keeps emoji sequences that use zero-width joiners', () => {
    assert.strictEqual(normalizeOverviewMarkdown('Team: 👩‍💻'), 'Team: 👩‍💻');
  });

  test('non-strings become empty; there is a length limit', () => {
    assert.strictEqual(normalizeOverviewMarkdown(null), '');
    assert.strictEqual(normalizeOverviewMarkdown({}), '');
    assert.ok(MAX_OVERVIEW_CHARS >= 50_000);
  });
});

describe('F-1: rendering', () => {
  test('steps, tables, checklists, code and callouts render', () => {
    const out = html(
      [
        '## Steps',
        '1. First',
        '2. Second',
        '',
        '| A | B |',
        '|---|---|',
        '| 1 | 2 |',
        '',
        '- [x] done',
        '- [ ] todo',
        '',
        '```js',
        'const a = 1 < 2;',
        '```',
        '',
        '> [!TIP]',
        '> Save often.',
      ].join('\n')
    );
    assert.ok(out.includes('<ol'));
    assert.ok(out.includes('<table'));
    assert.ok(out.includes('type="checkbox"'));
    assert.ok(out.includes('const a = 1 &lt; 2;'));
    assert.ok(out.includes('Tip') && out.includes('Save often.') && !out.includes('[!TIP]'));
  });

  test('mermaid blocks become a diagram placeholder (drawn in the browser)', () => {
    const out = html('```mermaid\nflowchart LR\n  A --> B\n```');
    assert.ok(out.includes('aria-label="Diagram"'));
    assert.ok(!out.includes('flowchart LR'));
  });

  test('raw HTML and script links are not rendered', () => {
    const out = html('<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\n[click](javascript:alert(1))');
    assert.ok(!out.includes('<script'));
    assert.ok(!out.includes('onerror'));
    assert.ok(!out.includes('javascript:'));
  });

  test('external links open in a new tab without access to the lesson page', () => {
    const out = html('[docs](https://example.com)');
    assert.ok(out.includes('target="_blank"') && out.includes('noopener'));
  });

  test('the lesson page loads the overview from the protected endpoint', () => {
    const src = readFileSync('app/courses/[slug]/learn/page.tsx', 'utf8');
    assert.ok(src.includes('/overview`'));
    assert.ok(src.includes('<LessonMarkdown markdown={overviewMarkdown} />'));
  });
});
