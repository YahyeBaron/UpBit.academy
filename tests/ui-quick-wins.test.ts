/**
 * Guards for UI plan phase 2 (quick wins): homepage scripts run once, keyboard focus stays
 * visible, the homepage has one h1, and error messages say what failed instead of
 * "Something went wrong".
 */
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { HOME_SCRIPTS_RAN_ATTR, HOME_SCRIPTS_RAN_MARKER } from '../lib/home-scripts-marker.ts';

const read = (p: string) => readFileSync(path.join(process.cwd(), p), 'utf8');

describe('Homepage inline scripts run once', () => {
  test('the marker script sets the attribute the client component checks', () => {
    assert.match(HOME_SCRIPTS_RAN_MARKER, /^<script data-home-marker>/);
    assert.ok(HOME_SCRIPTS_RAN_MARKER.includes(`setAttribute('${HOME_SCRIPTS_RAN_ATTR}','1')`));
  });

  test('the homepage HTML starts with the marker', () => {
    assert.match(read('lib/home-html.ts'), /HOME_SCRIPTS_RAN_MARKER \+\s*HOME_PAGE_TEMPLATE/);
  });

  test('the client skips scripts the browser already ran, and never cancels a run halfway', () => {
    const src = read('components/home-page-client.tsx');
    assert.ok(src.includes('script[${HOME_SCRIPTS_RAN_ATTR}="1"]'));
    assert.ok(src.includes('scriptsRanFor.current === html'));
    // Cancelling or removing scripts in cleanup drops queued DOMContentLoaded callbacks
    // (React Strict Mode runs cleanup between two mounts in development).
    assert.doesNotMatch(src, /cancelled|injectedScripts/);
    // The client component must not import the template module (it would ship it to the browser).
    assert.doesNotMatch(src, /from '@\/lib\/home-html'/);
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

  test('the homepage template has exactly one h1', () => {
    const h1s = read('lib/home-template.ts').match(/<h1[\s>]/g) || [];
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
