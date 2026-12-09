/**
 * BitScholar Academy — Single source of truth for brand identity.
 *
 * Every user-facing name, domain, contact detail and logo path should be read
 * from here so the brand can never drift across pages, emails and metadata.
 */

const DEFAULT_DOMAIN = 'bitscholar.academy';

export const BRAND = {
  name: 'BitScholar Academy',
  shortName: 'BitScholar',
  adminName: 'BitScholar Studio',
  domain: DEFAULT_DOMAIN,
  url: (process.env.NEXT_PUBLIC_APP_URL || `https://${DEFAULT_DOMAIN}`).replace(/\/$/, ''),
  supportEmail: `support@${DEFAULT_DOMAIN}`,
  infoEmail: `info@${DEFAULT_DOMAIN}`,
  noReplyEmail: `noreply@${DEFAULT_DOMAIN}`,
  certificatePrefix: 'BSA-CERT',
  /**
   * Brand colours for places CSS variables can't reach (emails, iframes, video
   * player attributes). In the app UI use the CSS tokens in app/globals.css
   * (bg-brand-coral, var(--color-brand-coral), ...) instead.
   */
  colors: {
    coral: '#FF4D5A',
    navy: '#141C3A',
    slate: '#2A3358',
    mist: '#E3E6F5',
    white: '#FFFFFF',
    /** Website page background ("night" in the kit). */
    page: '#050914',
    /** Panels ("night-raised" in the kit). */
    panel: '#0A1124',
    /** Light blue accent ("sky" in the kit). */
    sky: '#A8D8FF',
  },
  themeColor: '#141C3A',
  /** Official brand kit files (public/brand, kit v2). Never redraw or recolour them. */
  logos: {
    horizontalForDark: '/brand/01-Logo-Full-Horizontal/svg/bitscholar-academy-logo-full-horizontal-for-dark-bg.svg',
    horizontalForLight: '/brand/01-Logo-Full-Horizontal/svg/bitscholar-academy-logo-full-horizontal-for-light-bg.svg',
    stackedForDark: '/brand/02-Logo-Full-Stacked/svg/bitscholar-academy-logo-full-stacked-for-dark-bg.svg',
    stackedForLight: '/brand/02-Logo-Full-Stacked/svg/bitscholar-academy-logo-full-stacked-for-light-bg.svg',
    iconForDark: '/brand/03-Icon/svg/bitscholar-academy-icon-for-dark-bg.svg',
    iconForLight: '/brand/03-Icon/svg/bitscholar-academy-icon-for-light-bg.svg',
    nameForDark: '/brand/04-Name-Only/svg/bitscholar-academy-name-only-for-dark-bg.svg',
    /** Emails: PNG (SVG is not supported by most mail clients), shown at 200px wide. */
    emailHorizontalPng: '/brand/01-Logo-Full-Horizontal/png-transparent/bitscholar-academy-logo-full-horizontal-for-light-bg-1000w.png',
    /** Video watermark (white, 60% opacity built in). */
    videoWatermark: '/brand/09-Social-Media/Video-Watermark/watermark-white-60pct-150.png',
    /** Decorative background tile (low contrast, never behind the logo). */
    patternNavyTile: '/brand/13-Pattern/pattern-navy-tile.svg',
    /** Open Graph / Twitter card fallback for pages without their own image (site root, from 08-Favicon-Website). */
    shareImage: '/og-image-1200x630.png',
  },
} as const;

/** Absolute URL for a public asset path (emails and social cards need absolute URLs). */
export function absoluteUrl(pathname: string): string {
  return `${BRAND.url}${pathname.startsWith('/') ? '' : '/'}${pathname}`;
}

/** Formats a page title with the brand suffix, e.g. "Courses | BitScholar Academy". */
export function brandTitle(page?: string): string {
  return page ? `${page} | ${BRAND.name}` : BRAND.name;
}

/** Public verification URL for a certificate. */
export function certificateUrl(certificateId: string): string {
  return `${BRAND.url}/certificates/${encodeURIComponent(certificateId)}`;
}
