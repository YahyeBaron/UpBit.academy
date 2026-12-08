/**
 * Brand kit rules (2026-12-08): only official logo files, minimum sizes, clear space,
 * favicons and manifest, colour tokens instead of raw hex, and no old brand names.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { logoSize, type LogoKind } from '../components/logo.tsx';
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

describe('Brand kit: logo sizing', () => {
  // Icon height in SVG units is 380 in every file; files carry 30 units of margin (icon file: 40).
  const viewBoxHeight: Record<LogoKind, number> = { horizontal: 440, stacked: 792, wordmark: 342, icon: 460 };
  const builtInMargin: Record<LogoKind, number> = { horizontal: 30, stacked: 30, wordmark: 30, icon: 40 };

  test('full logos are never narrower than 140px and the icon never smaller than 24px', () => {
    for (const kind of ['horizontal', 'stacked', 'wordmark'] as const) {
      assert.ok(logoSize(kind, { width: 60 }).width >= 140, kind);
      assert.ok(logoSize(kind, { height: 10 }).width >= 140, kind);
    }
    assert.ok(logoSize('icon', { height: 12 }).width >= 24);
    assert.strictEqual(logoSize('horizontal', { height: 42 }).height, 42, 'header size is kept');
  });

  test('clear space is at least half the icon height on every side', () => {
    for (const kind of ['horizontal', 'stacked', 'wordmark', 'icon'] as const) {
      for (const h of [24, 32, 42, 60, 120]) {
        const s = logoSize(kind, { height: h });
        const unit = s.height / viewBoxHeight[kind]; // px per SVG unit
        const space = s.padding + builtInMargin[kind] * unit;
        assert.ok(space + 0.5 >= 0.5 * 380 * unit, `${kind} at ${h}px: ${space.toFixed(1)}px < half icon`);
      }
    }
  });

  test('every logo file the app uses exists in the brand kit', () => {
    for (const tone of ['for-dark-bg', 'for-light-bg', 'one-colour-navy', 'one-colour-white'] as const) {
      for (const kind of ['horizontal', 'stacked', 'wordmark', 'icon'] as const) {
        const src = logoSize(kind, { height: 40 }).src(tone);
        assert.ok(src.startsWith('/brand/'), src);
        assert.ok(existsSync(pub(src)), src);
      }
    }
    for (const src of Object.values(BRAND.logos)) assert.ok(existsSync(pub(src)), src);
  });
});

describe('Brand kit: favicon, manifest and link previews', () => {
  test('favicon files from 06-Favicon are at the site root', () => {
    for (const f of ['favicon.ico', 'favicon.svg', 'apple-touch-icon.png', 'favicon-192.png', 'favicon-512.png', 'site.webmanifest']) {
      assert.ok(existsSync(pub(f)), f);
    }
  });

  test('the manifest uses the navy app icons and theme colour #141C3A', () => {
    const m = JSON.parse(readFileSync(pub('site.webmanifest'), 'utf8'));
    assert.strictEqual(m.name, 'BitScholar Academy');
    assert.strictEqual(m.theme_color, '#141C3A');
    for (const icon of m.icons) {
      assert.match(icon.src, /^\/brand\/05-App-Icon\/png\/bitscholar-app-icon-navy/);
      assert.ok(existsSync(pub(icon.src)), icon.src);
    }
  });

  test('the root layout sets the share image, og:site_name and the favicon tags', () => {
    const layout = readFileSync('app/layout.tsx', 'utf8');
    assert.ok(layout.includes('images: [shareImage]'));
    assert.ok(layout.includes("card: 'summary_large_image'"));
    assert.ok(layout.includes('siteName: BRAND.name'));
    assert.ok(layout.includes("manifest: '/site.webmanifest'"));
    assert.ok(layout.includes("{ url: '/favicon.svg', type: 'image/svg+xml' }"));
    assert.strictEqual(BRAND.themeColor, '#141C3A');
  });
});

describe('Brand kit: no old assets, names or raw brand hex', () => {
  test('no reference to the old logo files', () => {
    for (const f of SOURCES) {
      const t = readFileSync(f, 'utf8');
      assert.ok(!t.includes('real-logos'), f);
      assert.ok(!/logo[ -]white\.(png|svg)/.test(t), f);
    }
    assert.ok(!existsSync('public/assets/real-logos'));
  });

  test('no old brand names in the app', () => {
    for (const f of SOURCES) {
      const t = readFileSync(f, 'utf8');
      assert.ok(!/upbit|\bbit academy\b|\bbitacademy\b/i.test(t), f);
    }
  });

  test('Tailwind classes use colour tokens, not raw brand hex', () => {
    const raw = /\[#(FF4D5A|141C3A|2A3358|E3E6F5|050914|0A1124|101B36|A8D8FF|E63B48)\]/i;
    for (const f of SOURCES) assert.ok(!raw.test(readFileSync(f, 'utf8')), f);
  });

  test('the theme defines the brand colour and font tokens', () => {
    const css = readFileSync('app/globals.css', 'utf8');
    for (const token of ['--color-brand-coral: #FF4D5A', '--color-brand-navy: #141C3A', '--color-brand-slate: #2A3358', '--color-brand-mist: #E3E6F5', '--color-brand-white: #FFFFFF', '--color-page: #050914', '--color-panel: #0A1124', '--font-heading: var(--font-montserrat)', '--font-sans: var(--font-inter)']) {
      assert.ok(css.includes(token), token);
    }
  });

  test('emails use the light-background PNG logo at 200px and the brand sender name', () => {
    const tpl = readFileSync('lib/email-templates.ts', 'utf8');
    assert.ok(tpl.includes('${BRAND.logos.emailHorizontalPng}') && tpl.includes('width="200"'));
    assert.match(BRAND.logos.emailHorizontalPng, /for-light-bg-1000w\.png$/);
    assert.ok(readFileSync('lib/email.ts', 'utf8').includes('const fromEmail = `${BRAND.name} <${fromAddress}>`'));
  });
});
