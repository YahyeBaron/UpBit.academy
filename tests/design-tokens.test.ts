/**
 * Design tokens (UI plan, phase 3): the kit's sky is "sky" everywhere, legacy aliases are
 * gone, no Tailwind default-palette colours, and the token scales exist.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(path.join(ROOT, p), 'utf8');
function sources(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(path.join(ROOT, dir))) {
    const p = `${dir}/${name}`;
    if (statSync(path.join(ROOT, p)).isDirectory()) sources(p, out);
    else if (/\.(tsx?|css)$/.test(name)) out.push(p);
  }
  return out;
}
const ALL = [...sources('app'), ...sources('components'), ...sources('lib')];
// The homepage sections keep the Webflow page's own class names and inline styles (phase 7 ports
// them unchanged so the page looks the same); they are left out of the token checks.
const APP = ALL.filter((f) => !f.startsWith('components/home/sections/'));

describe('Colour tokens', () => {
  test('no "ice" colour utilities or variables are left (the kit calls it sky)', () => {
    const offenders = ALL.filter((f) => /\b(text|bg|border(-[trblxyse])?|shadow|ring|divide|from|to|via|placeholder|fill|stroke)-ice\b|--color-ice\b/.test(read(f)));
    assert.deepStrictEqual(offenders, []);
  });

  test('legacy aliases are deleted', () => {
    const css = read('app/globals.css');
    for (const v of ['--hot-coral', '--ice-blue', '--accent-1', '--accent-2', '--accent-3', '--navy-950', '--navy-900', '--navy-800', '--pure-white', '--bg-base', '--bg-lift', '--bg-card', '--text-1', '--layer-nav']) {
      assert.ok(!css.includes(v), v);
    }
  });

  test('no Tailwind default-palette colours or placeholder-gray in the app', () => {
    const palette = /\b(text|bg|border|from|to|via|ring|fill|stroke|placeholder|divide|shadow)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/;
    const offenders = APP.filter((f) => palette.test(read(f)));
    assert.deepStrictEqual(offenders, []);
  });

  test('server-rendered pages use brand colours, not Tailwind hex', () => {
    for (const f of ['app/api/unsubscribe/route.ts', 'app/api/email-preview/route.ts']) {
      assert.doesNotMatch(read(f), /#(9ca3af|60a5fa|2563eb|ef4444|111827|374151|040711|070B16)\b/i, f);
    }
  });
});

describe('Token scales', () => {
  const css = read('app/globals.css');
  test('type scale', () => {
    for (const t of ['display', 'h1', 'h2', 'h3', 'h4', 'body', 'small', 'label', 'numeral']) {
      assert.match(css, new RegExp(`--text-${t}:`), t);
    }
    assert.match(css, /--text-label--letter-spacing: 0\.08em/);
  });
  test('radius, shadows, containers and z-index', () => {
    assert.match(css, /--radius-container: 4px/);
    assert.match(css, /--radius-tag: 6px/);
    assert.match(css, /--radius-control: 12px/);
    for (const s of ['menu', 'popover', 'modal']) assert.match(css, new RegExp(`--shadow-${s}:`));
    assert.match(css, /--container-page: 80rem/);
    assert.match(css, /--container-reading: 42rem/);
    assert.match(css, /--container-narrow: 28rem/);
    assert.match(css, /--z-nav: 40;[\s\S]*--z-overlay: 50;[\s\S]*--z-modal: 60;[\s\S]*--z-toast: 70;/);
  });
  test('Lucide defaults: stroke 1.75, square caps, miter joins', () => {
    assert.match(css, /svg\.lucide\[stroke-width="2"\] \{\s*stroke-width: 1\.75;/);
    assert.match(css, /svg\.lucide \{\s*stroke-linecap: square;\s*stroke-linejoin: miter;/);
  });
  test('Icon wrapper sizes are 16 / 20 / 24 / 40', () => {
    assert.match(read('components/ui/icon.tsx'), /\{ sm: 16, md: 20, lg: 24, xl: 40 \}/);
  });
});
