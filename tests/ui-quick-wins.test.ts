/**
 * Guards for UI plan phase 2 (quick wins): homepage behaviours start once, keyboard focus stays
 * visible, the homepage has one h1, and error messages say what failed instead of
 * "Something went wrong".
 */
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const read = (p: string) => readFileSync(path.join(process.cwd(), p), 'utf8');

// Phase 7 replaced the injected HTML string and its script runner with React components.
describe('Homepage behaviours start once and clean up', () => {
  test('the homepage renders React sections, not an HTML string', () => {
    const page = read('app/(marketing)/page.tsx');
    assert.doesNotMatch(page, /dangerouslySetInnerHTML|home-template|home-html/);
    for (const f of readdirSync('components/home/sections')) {
      assert.doesNotMatch(read(`components/home/sections/${f}`), /dangerouslySetInnerHTML|<script/, f);
    }
  });

  test('behaviours start in one effect and are disposed on unmount', () => {
    const shell = read('components/home/home-shell.tsx');
    assert.match(shell, /useEffect\(\(\) => \{/);
    assert.match(shell, /d\.dispose\(\)/);
    assert.match(shell, /\}, \[\]\);/);
  });
});

describe('Keyboard focus and headings', () => {
  test('no focus:outline-none left in app or components', () => {
    const files = [
      'app/checkout/page.tsx', 'app/admin/users/page.tsx', 'components/navbar.tsx',
      'components/courses-catalog-client.tsx', 'components/course-detail-client.tsx',
      'components/quiz-player.tsx', 'components/code-sandbox.tsx',
    ];
    for (const f of files) assert.doesNotMatch(read(f), /focus:outline-none/, f);
    assert.match(read('app/globals.css'), /:focus-visible \{\s*outline: 2px solid var\(--bs-sky\)/);
  });

  test('the homepage has exactly one h1', () => {
    const h1s = readdirSync('components/home/sections').flatMap(
      (f) => read(`components/home/sections/${f}`).match(/<h1[\s>]/g) || [],
    );
    assert.strictEqual(h1s.length, 1);
  });
});

describe('Error messages say what failed', () => {
  const files = [
    'app/checkout/page.tsx', 'components/quiz-player.tsx', 'components/error-boundary.tsx',
    'app/courses/[slug]/learn/page.tsx', 'app/api/checkout/sifalo/route.ts',
  ];
  for (const f of files) {
    test(f, () => {
      const src = read(f);
      assert.doesNotMatch(src, /Something went wrong|An unexpected error occurred|Please try again\./, f);
    });
  }

  test('the error boundary does not show raw error messages to users', () => {
    assert.doesNotMatch(read('components/error-boundary.tsx'), /\{this\.props\.fallbackMessage \|\| this\.state\.error\?\.message/);
  });
});
