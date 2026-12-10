import Image from 'next/image';

/**
 * The BitScholar Academy logo, from the official brand kit (public/brand, kit v2 "01" logo) only.
 * Never redraw, retype, recolour or stretch it: this component only picks a file and sizes it
 * with its own aspect ratio.
 *
 * Brand rules enforced here (BitScholar-Academy-Brand-Guidelines.pdf, page 5):
 * - Clear space: on every side at least the size of the logo's coral square.
 * - Minimum size: horizontal logo 120px wide, stacked logo 80px, icon 24px (measured on the
 *   drawn logo, not the file's empty margin).
 * - Tone: "for-dark-bg" on navy/dark surfaces, "for-light-bg" on light ones,
 *   "one-colour-navy" on coral, "one-colour-white" on photos/video.
 */

export type LogoKind = 'horizontal' | 'stacked' | 'icon' | 'name' | 'name-short';
export type LogoTone = 'for-dark-bg' | 'for-light-bg' | 'one-colour-navy' | 'one-colour-white' | 'one-colour-black';

export interface KindSpec {
  /** The kit SVG's viewBox width and height. */
  viewBox: [number, number];
  /** Width of what is actually drawn inside the viewBox. */
  drawnWidth: number;
  /** Smallest empty margin the file already has on any side. */
  builtInMargin: number;
  /** Minimum drawn width in px. */
  minDrawnWidth: number;
  file: (tone: LogoTone) => string;
}

/**
 * The coral square is 96 units in every kit file (the names share the same scale), so the clear
 * space is 96 units. Measured with getBBox on the kit SVGs.
 */
export const CORAL_SQUARE = 96;

export const LOGO_SPECS: Record<LogoKind, KindSpec> = {
  horizontal: {
    viewBox: [3081.9, 931.2],
    drawnWidth: 2751.7,
    builtInMargin: 165.1,
    minDrawnWidth: 120,
    file: (t) => `/brand/01-Logo-Full-Horizontal/svg/bitscholar-academy-logo-full-horizontal-${t}.svg`,
  },
  stacked: {
    viewBox: [1711.4, 1487.4],
    drawnWidth: 1528.1,
    builtInMargin: 90.2,
    minDrawnWidth: 80,
    file: (t) => `/brand/02-Logo-Full-Stacked/svg/bitscholar-academy-logo-full-stacked-${t}.svg`,
  },
  icon: {
    viewBox: [720.2, 720.2],
    drawnWidth: 643,
    builtInMargin: 38.6,
    minDrawnWidth: 24,
    file: (t) => `/brand/03-Icon/svg/bitscholar-academy-icon-${t}.svg`,
  },
  name: {
    viewBox: [2154.5, 706.8],
    drawnWidth: 1923.7,
    builtInMargin: 109.7,
    minDrawnWidth: 120,
    file: (t) => `/brand/04-Name-Only/svg/bitscholar-academy-name-only-${t}.svg`,
  },
  'name-short': {
    viewBox: [2116.0, 464.4],
    drawnWidth: 1923.7,
    builtInMargin: 90.5,
    minDrawnWidth: 80,
    file: (t) => `/brand/05-Name-Short/svg/bitscholar-academy-name-short-${t}.svg`,
  },
};

export interface LogoProps {
  kind?: LogoKind;
  tone?: LogoTone;
  /** Rendered height of the file in px (the width follows the file's aspect ratio). */
  height?: number;
  /** Rendered width of the file in px; used when height is not given. */
  width?: number;
  className?: string;
  alt?: string;
  priority?: boolean;
}

/** Rendered size of a logo file after applying the brand minimums, plus the clear-space padding. */
export function logoSize(kind: LogoKind, size: { height?: number; width?: number }) {
  const spec = LOGO_SPECS[kind];
  const [vbW, vbH] = spec.viewBox;
  let width = size.width ?? (size.height ?? 40) * (vbW / vbH);
  const minFileWidth = spec.minDrawnWidth * (vbW / spec.drawnWidth);
  width = Math.max(width, minFileWidth);
  const height = width * (vbH / vbW);
  const extraUnits = Math.max(0, CORAL_SQUARE - spec.builtInMargin);
  return {
    width: Math.round(width),
    height: Math.round(height),
    padding: Math.ceil(height * (extraUnits / vbH)),
    src: (tone: LogoTone) => spec.file(tone),
  };
}

const Logo = ({
  kind = 'horizontal',
  tone = 'for-dark-bg',
  height,
  width,
  className = '',
  alt = 'BitScholar Academy',
  priority = false,
}: LogoProps) => {
  const size = logoSize(kind, { height, width });
  // A bare `hidden` from the caller (e.g. "hidden sm:inline-flex") must not compete with our own
  // display class: Tailwind orders inline-flex after hidden, so inline-flex would win.
  const display = /(^|\s)hidden(\s|$)/.test(className) ? '' : 'inline-flex ';
  return (
    <span
      className={`${display}shrink-0 select-none ${className}`}
      style={size.padding ? { padding: size.padding } : undefined}
    >
      <Image
        src={size.src(tone)}
        alt={alt}
        width={size.width}
        height={size.height}
        unoptimized
        priority={priority}
        draggable={false}
        style={{ width: size.width, height: size.height, maxWidth: 'none' }}
      />
    </span>
  );
};

/**
 * Header lockup (UI plan 6.5.3, approved by the brand owner on 2026-12-10). The kit's horizontal
 * logo draws "ACADEMY" at about 9% of its height, so in a 40–48px header it is under 4px tall and
 * reads as dim. Here the kit icon stays as it is, and the name is set in the kit's logo typeface
 * (Space Grotesk: "Bit" bold, "Scholar" regular) with "ACADEMY" in sky at a legible size.
 * The name is real text, so the link's accessible name comes from it. Shown at every width.
 */
export function HeaderLogo({
  tone = 'for-dark-bg',
  iconSize = 36,
  className = '',
}: {
  tone?: LogoTone;
  iconSize?: number;
  className?: string;
}) {
  const icon = LOGO_SPECS.icon.file(tone);
  return (
    <span className={`brand-lockup inline-flex items-center gap-2.5 select-none ${className}`}>
      <Image
        src={icon}
        alt=""
        width={iconSize}
        height={iconSize}
        unoptimized
        priority
        draggable={false}
        className="brand-lockup__icon shrink-0"
        style={{ width: iconSize, height: iconSize }}
      />
      <span className="brand-lockup__name flex flex-col justify-center font-heading leading-none">
        <span className="brand-lockup__word text-white">
          <span className="font-bold">Bit</span>
          <span className="font-normal">Scholar</span>
        </span>
        <span className="brand-lockup__academy font-semibold uppercase text-sky">Academy</span>
      </span>
    </span>
  );
}

export default Logo;
