/**
 * Shared components (UI plan, phase 4): screens use the token scales and the components in
 * components/ui, decoration the brand dropped stays gone, and the dashboard shows real numbers.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { cn } from '../lib/cn.ts';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(path.join(ROOT, p), 'utf8');
function sources(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(path.join(ROOT, dir))) {
    const p = `${dir}/${name}`;
    if (statSync(path.join(ROOT, p)).isDirectory()) sources(p, out);
    else if (/\.tsx$/.test(name)) out.push(p);
  }
  return out;
}
// The certificate is a print document with its own layout.
const SCREENS = [...sources('app'), ...sources('components')].filter(
  (f) => f !== 'components/certificate-document.tsx',
);
const offenders = (re: RegExp) => SCREENS.filter((f) => re.test(read(f)));

describe('Shared components exist', () => {
  test('components/ui exports the phase 4 set', () => {
    const barrel = read('components/ui/index.ts');
    for (const name of ['button', 'field', 'surfaces', 'row', 'marks', 'modal', 'icon']) {
      assert.ok(existsSync(path.join(ROOT, `components/ui/${name}.tsx`)), `${name}.tsx`);
      assert.match(barrel, new RegExp(`'\\./${name}'`), `barrel exports ${name}`);
    }
  });

  test('cn() keeps a token text size and a colour side by side', () => {
    assert.strictEqual(cn('text-h1', 'text-white'), 'text-h1 text-white');
    assert.strictEqual(cn('text-small', 'text-h2'), 'text-h2');
    assert.strictEqual(cn('rounded-control', 'rounded-container'), 'rounded-container');
  });
});

describe('Decoration the brand dropped', () => {
  test('no Sparkles icons', () => {
    assert.deepStrictEqual(offenders(/\bSparkles\b/), []);
  });

  test('no off-scale 9-11px text', () => {
    assert.deepStrictEqual(offenders(/text-\[(9|10|11)px\]/), []);
  });

  test('no 16-24px card radii (cards use rounded-container)', () => {
    assert.deepStrictEqual(offenders(/\brounded-(2xl|3xl)\b/), []);
  });

  test('no coloured glow shadows', () => {
    assert.deepStrictEqual(offenders(/\bshadow-(brand-coral|sky)\/\d+/), []);
  });
});

describe('Dashboard numbers are real', () => {
  test('no invented streak count or XP total', () => {
    const page = read('app/dashboard/page.tsx');
    assert.doesNotMatch(page, /const streak\b|day learning streak/);
    assert.doesNotMatch(page, /totalXP|\d+ XP/);
  });

  test('no placeholder widgets (fixed event, weekly hours, fake badges, unpublished recommendation)', () => {
    const page = read('app/dashboard/page.tsx');
    assert.doesNotMatch(page, /Tomorrow, 6 PM|Weekly target|Joined EST|ultimate-nextjs-guide|Lesson 1 • Introduction/);
  });

  test('the sweep left no broken drop-shadow classes', () => {
    assert.deepStrictEqual(offenders(/\bdrop-["` ]/), []);
  });
});
