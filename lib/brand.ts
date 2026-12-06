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
  certificatePrefix: 'BITSCHOLAR-CERT',
  themeColor: '#141C3A',
  logos: {
    markDark: '/assets/real-logos/bitscholar-mark-sample-dark.png',
    markLight: '/assets/real-logos/bitscholar-mark-sample-light.png',
    wordmarkDark: '/assets/real-logos/bitscholar-wordmark-dark.svg',
    wordmarkLight: '/assets/real-logos/bitscholar-wordmark-light.svg',
  },
} as const;

/** Formats a page title with the brand suffix, e.g. "Courses | BitScholar Academy". */
export function brandTitle(page?: string): string {
  return page ? `${page} | ${BRAND.name}` : BRAND.name;
}

/** Public verification URL for a certificate. */
export function certificateUrl(certificateId: string): string {
  return `${BRAND.url}/certificates/${encodeURIComponent(certificateId)}`;
}
