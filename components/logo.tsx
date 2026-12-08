import Image from 'next/image';

/**
 * The BitScholar Academy logo, from the official brand kit (public/brand) only.
 * Never redraw, retype, recolour or stretch it: this component only picks a file and sizes
 * it with its own aspect ratio.
 *
 * Brand rules enforced here:
 * - Clear space: at least half the icon's height on every side (padding, below).
 * - Minimum size: full logos (horizontal, stacked, wordmark) at least 140px wide; the icon at
 *   least 24px.
 * - Tone: "for-dark-bg" on navy/dark surfaces (the whole site today), "for-light-bg" on light
 *   ones, "one-colour-navy" on coral, "one-colour-white" for watermarks.
 */

export type LogoKind = 'horizontal' | 'stacked' | 'icon' | 'wordmark';
export type LogoTone = 'for-dark-bg' | 'for-light-bg' | 'one-colour-navy' | 'one-colour-white';

interface KindSpec {
  /** viewBox width / height of the kit's SVG */
  ratio: number;
  /** Extra padding (fraction of the rendered height) so clear space = half the icon height. */
  pad: number;
  /** Smallest allowed rendered width in px. */
  minWidth: number;
  file: (tone: LogoTone) => string;
}

// All kit files share one drawing: the icon is 380 units tall and every file already has
// 30 units of margin (the icon file 40). Clear space 190 units => 160 (150) units to add.
const SPECS: Record<LogoKind, KindSpec> = {
  horizontal: {
    ratio: 1521 / 440,
    pad: 160 / 440,
    minWidth: 140,
    file: (t) => `/brand/01-Logo-Horizontal/svg/bitscholar-logo-horizontal-${t}.svg`,
  },
  stacked: {
    ratio: 1102 / 792,
    pad: 160 / 792,
    minWidth: 140,
    file: (t) => `/brand/02-Logo-Stacked/svg/bitscholar-logo-stacked-${t}.svg`,
  },
  wordmark: {
    ratio: 1102 / 342,
    pad: 160 / 342,
    minWidth: 140,
    file: (t) => `/brand/04-Name-Only/svg/bitscholar-wordmark-${t}.svg`,
  },
  icon: {
    ratio: 1,
    pad: 150 / 460,
    minWidth: 24,
    file: (t) => `/brand/03-Icon/svg/bitscholar-icon-${t}.svg`,
  },
};

export interface LogoProps {
  kind?: LogoKind;
  tone?: LogoTone;
  /** Rendered height in px (the width follows the file's aspect ratio). */
  height?: number;
  /** Rendered width in px; used when height is not given. */
  width?: number;
  className?: string;
  alt?: string;
  priority?: boolean;
}

/** Rendered size of a logo after applying the brand minimums. */
export function logoSize(kind: LogoKind, size: { height?: number; width?: number }) {
  const spec = SPECS[kind];
  let width = size.width ?? (size.height ?? 40) * spec.ratio;
  width = Math.max(width, spec.minWidth);
  const height = width / spec.ratio;
  return {
    width: Math.round(width),
    height: Math.round(height),
    padding: Math.ceil(height * spec.pad),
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
      style={{ padding: size.padding }}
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
 * Header logo: the full horizontal logo from 640px up, the icon (32px) below 640px.
 */
export function HeaderLogo({
  tone = 'for-dark-bg',
  height = 42,
  iconSize = 32,
  className = '',
}: {
  tone?: LogoTone;
  height?: number;
  iconSize?: number;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center ${className}`}>
      <Logo kind="horizontal" tone={tone} height={height} priority className="hidden sm:inline-flex" />
      <Logo kind="icon" tone={tone} height={iconSize} priority className="sm:hidden" />
    </span>
  );
}

export default Logo;
