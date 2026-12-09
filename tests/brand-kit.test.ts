/**
 * Brand kit v2 rules (2026-12-09): only official logo files, minimum sizes, clear space (the
 * coral square), favicons and manifest, colour/font tokens from the kit, navy text on coral
 * buttons, and no old brand names.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { logoSize, LOGO_SPECS, CORAL_SQUARE, type LogoKind, type LogoTone } from '../components/logo.tsx';
import { BRAND } from '../lib/brand.ts';

const pub = (p: string) => path.join('public', p.replace(/^\//, ''));

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) sourceFiles(p, out);
    else if (/\.(tsx?|css)$/.test(f)) out.push(p);
  }
  return out;
}
const SOURCES = ['app', 'components', 'lib'].flatMap((d) => sourceFiles(d));
const KINDS = Object.keys(LOGO_SPECS) as LogoKind[];
const TONES: LogoTone[] = ['for-dark-bg', 'for-light-bg', 'one-colour-navy', 'one-colour-white', 'one-colour-black'];

describe('Brand kit: logo sizing', () => {
  test('specs match the kit SVG files (viewBox)', () => {
    for (const kind of KINDS) {
      const svg = readFileSync(pub(LOGO_SPECS[kind].file('for-dark-bg')), 'utf8');
      const vb = /viewBox="([^"]+)"/.exec(svg)![1].split(/\s+/).map(Number);
      assert.ok(Math.abs(vb[2] - LOGO_SPECS[kind].viewBox[0]) < 0.2 && Math.abs(vb[3] - LOGO_SPECS[kind].viewBox[1]) < 0.2, kind);
    }
  });

  test('minimum sizes: horizontal 120px, stacked 80px, icon 24px (drawn width)', () => {
    const min: Record<LogoKind, number> = { horizontal: 120, stacked: 80, icon: 24, name: 120, 'name-short': 80 };
    for (const kind of KINDS) {
      const spec = LOGO_SPECS[kind];
      for (const size of [{ width: 10 }, { height: 4 }]) {
        const s = logoSize(kind, size);
        const drawn = s.width * (spec.drawnWidth / spec.viewBox[0]);
        assert.ok(drawn + 0.5 >= min[kind], `${kind}: drawn ${drawn.toFixed(1)}px`);
      }
    }
    assert.strictEqual(logoSize('horizontal', { height: 44 }).height, 44, 'header size is kept');
  });

  test('clear space is at least the coral square on every side', () => {
    for (const kind of KINDS) {
      for (const h of [24, 32, 44, 72, 120]) {
        const s = logoSize(kind, { height: h });
        const unit = s.height / LOGO_SPECS[kind].viewBox[1]; // px per SVG unit
        const space = s.padding + LOGO_SPECS[kind].builtInMargin * unit;
        assert.ok(space + 0.5 >= CORAL_SQUARE * unit, `${kind} at ${h}px`);
      }
    }
  });

  test('every logo file the app uses exists in public/brand', () => {
    for (const tone of TONES) {
      for (const kind of KINDS) {
        const src = LOGO_SPECS[kind].file(tone);
        assert.ok(src.startsWith('/brand/') && existsSync(pub(src)), src);
      }
    }
    for (const src of Object.values(BRAND.logos)) assert.ok(existsSync(pub(src)), src);
  });
});

describe('Brand kit: favicon, manifest and link previews', () => {
  test('every 08-Favicon-Website file is at the site root', () => {
    for (const f of [
      'favicon.ico', 'favicon.svg', 'favicon-16x16.png', 'favicon-32x32.png', 'apple-touch-icon.png',
      'android-chrome-192x192.png', 'android-chrome-512x512.png', 'maskable-icon-192x192.png', 'maskable-icon-512x512.png',
      'safari-pinned-tab.svg', 'mstile-150x150.png', 'browserconfig.xml', 'site.webmanifest', 'og-image-1200x630.png',
    ]) {
      assert.ok(existsSync(pub(f)), f);
    }
  });

  test('the manifest uses the kit icons and theme colour #141C3A', () => {
    const m = JSON.parse(readFileSync(pub('site.webmanifest'), 'utf8'));
    assert.strictEqual(m.name, 'BitScholar Academy');
    assert.strictEqual(m.theme_color, '#141C3A');
    for (const icon of m.icons) assert.ok(existsSync(pub(icon.src)), icon.src);
    assert.ok(m.icons.some((i: { purpose?: string }) => i.purpose === 'maskable'));
  });

  test('the root layout carries the head-snippet tags', () => {
    const layout = readFileSync('app/layout.tsx', 'utf8');
    for (const s of [
      'images: [shareImage]', "card: 'summary_large_image'", 'siteName: BRAND.name', "manifest: '/site.webmanifest'",
      "{ url: '/favicon.svg', type: 'image/svg+xml' }", "rel: 'mask-icon', url: '/safari-pinned-tab.svg'",
      "'msapplication-config': '/browserconfig.xml'", "'msapplication-TileColor': BRAND.themeColor",
    ]) {
      assert.ok(layout.includes(s), s);
    }
    assert.strictEqual(BRAND.logos.shareImage, '/og-image-1200x630.png');
    assert.strictEqual(BRAND.themeColor, '#141C3A');
  });
});

describe('Brand kit: colours, fonts and buttons', () => {
  test('the theme imports the kit colours and maps every token to them', () => {
    const css = readFileSync('app/globals.css', 'utf8');
    assert.ok(css.includes('@import "../public/brand/14-Colours/colours.css";'));
    for (const token of [
      '--color-brand-coral: var(--bs-coral)', '--color-brand-navy: var(--bs-navy)', '--color-brand-slate: var(--bs-slate)',
      '--color-brand-mist: var(--bs-mist)', '--color-brand-white: var(--bs-white)', '--color-page: var(--bs-night)',
      '--color-panel: var(--bs-night-raised)', '--color-ice: var(--bs-sky)', '--font-heading: var(--font-space-grotesk)',
      '--font-sans: var(--font-inter)',
    ]) {
      assert.ok(css.includes(token), token);
    }
    const kit = readFileSync('public/brand/14-Colours/colours.css', 'utf8');
    for (const hex of ['#141C3A', '#FF4D5A', '#2A3358', '#E3E6F5', '#FFFFFF', '#050914', '#0A1124']) assert.ok(kit.includes(hex), hex);
  });

  test('Space Grotesk is self-hosted from the kit web font', () => {
    const layout = readFileSync('app/layout.tsx', 'utf8');
    assert.ok(layout.includes("src: '../public/brand/15-Fonts/SpaceGrotesk-Variable-web.woff2'"));
    assert.ok(existsSync('public/brand/15-Fonts/SpaceGrotesk-Variable-web.woff2'));
    assert.ok(!/montserrat/i.test(layout));
  });

  test('Tailwind classes use colour tokens, not raw brand hex', () => {
    const raw = /\[#(FF4D5A|141C3A|2A3358|E3E6F5|050914|0A1124|101B36|A8D8FF|E63B48)\]/i;
    for (const f of SOURCES) assert.ok(!raw.test(readFileSync(f, 'utf8')), f);
  });

  test('coral buttons have navy text, never white', () => {
    const classStrings = /"([^"]*)"|'([^'\n]*)'|`([^`]*)`/g;
    for (const f of SOURCES.filter((s) => s.endsWith('.tsx'))) {
      for (const m of readFileSync(f, 'utf8').matchAll(classStrings)) {
        const tokens = (m[1] ?? m[2] ?? m[3]).split(/\s+/);
        const coral = tokens.some((t) => /^bg-brand-coral(\/([5-9]\d|100))?$/.test(t));
        if (coral) assert.ok(!tokens.some((t) => /^text-(brand-)?white(\/\d+)?$/.test(t)), `${f}: ${tokens.join(' ')}`);
      }
    }
  });
});

describe('Brand kit: no old assets or names', () => {
  test('no reference to old logo files or the v1 kit', () => {
    for (const f of SOURCES) {
      const t = readFileSync(f, 'utf8');
      assert.ok(!t.includes('real-logos'), f);
      assert.ok(!/logo[ -]white\.(png|svg)/.test(t), f);
      assert.ok(!/\/brand\/0[1-7]-(Logo-Horizontal|Logo-Stacked|Social-Media|App-Icon|Favicon)\//.test(t), f);
    }
    assert.ok(!existsSync('public/assets/real-logos'));
  });

  test('no old brand names in the app', () => {
    for (const f of SOURCES) {
      const t = readFileSync(f, 'utf8');
      assert.ok(!/upbit|\bbit academy\b|\bbitacademy\b|bitscholar college/i.test(t), f);
    }
  });

  test('emails use the light-background PNG logo at 200px, navy text on coral, and the brand sender', () => {
    const tpl = readFileSync('lib/email-templates.ts', 'utf8');
    assert.ok(tpl.includes('${BRAND.logos.emailHorizontalPng}') && tpl.includes('width="200"'));
    assert.match(BRAND.logos.emailHorizontalPng, /for-light-bg-1000w\.png$/);
    assert.ok(!tpl.includes('background-color: ${C.coral}; color: ${C.white}'));
    assert.ok(readFileSync('lib/email.ts', 'utf8').includes('const fromEmail = `${BRAND.name} <${fromAddress}>`'));
  });
});
