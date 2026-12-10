/**
 * Top bar and logo (UI plan, phase 6.5): a floating translucent bar on every width, the full
 * brand name next to the icon (mobile included), and "Academy" in sky instead of a dim white.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const read = (p: string) => readFileSync(path.join(process.cwd(), p), 'utf8');

describe('top bar and brand lockup', () => {
  const css = read('app/globals.css');
  const navbar = read('components/navbar.tsx');
  const logo = read('components/logo.tsx');

  test('the bar is a translucent, blurred, rounded floating bar', () => {
    const block = css.slice(css.indexOf('.site-floating-nav {'));
    assert.match(block, /backdrop-filter:\s*blur\(/);
    assert.match(block, /background-color:\s*rgba\(/);
    assert.match(block, /border-radius:\s*24px/);
    assert.match(block, /height:\s*68px/);
  });

  test('the menu and phone buttons are 44px touch targets with a squircle menu', () => {
    assert.match(css, /\.mobile-drawer-btn[\s\S]*?border-radius:\s*14px/);
    assert.match(css, /width:\s*44px/);
  });

  test('the header uses the text lockup, not the image-only logo', () => {
    assert.match(navbar, /<HeaderLogo/);
    assert.doesNotMatch(navbar, /<Logo\b/);
  });

  test('"Academy" is sky and the name is never hidden on mobile', () => {
    assert.match(logo, /brand-lockup__academy[^"]*text-sky/);
    assert.doesNotMatch(logo, /brand-lockup__name[^"]*\bhidden\b/);
  });

  test('the menu button has a spoken name for both states', () => {
    assert.match(navbar, /Open the menu/);
    assert.match(navbar, /Close the menu/);
  });
});
