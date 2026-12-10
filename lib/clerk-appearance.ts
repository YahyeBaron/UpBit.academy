import { BRAND } from './brand';

/**
 * Clerk styling (UI plan 5.8): coral primary button with navy text, 44px inputs with the
 * 12px control radius, sentence-case labels, kit colours. Used by the provider (so every
 * Clerk screen and the user menu match) and by the sign-in and sign-up pages.
 */
const C = BRAND.colors;

export const clerkAppearance = {
  options: { logoPlacement: 'none' as const },
  variables: {
    colorPrimary: C.coral,
    colorPrimaryForeground: C.navy,
    colorBackground: C.panel,
    colorForeground: '#FFFFFF',
    colorMutedForeground: 'rgba(255, 255, 255, 0.7)',
    colorMuted: 'rgba(255, 255, 255, 0.05)',
    colorInput: 'rgba(255, 255, 255, 0.05)',
    colorInputForeground: '#FFFFFF',
    colorBorder: 'rgba(255, 255, 255, 0.1)',
    colorRing: 'rgba(168, 216, 255, 0.3)',
    colorNeutral: '#FFFFFF',
    colorDanger: C.coral,
    colorModalBackdrop: 'rgba(5, 9, 20, 0.7)',
    borderRadius: '12px',
    fontFamily: 'var(--font-inter), system-ui, sans-serif',
    fontSize: '16px',
  },
  // Style objects, not Tailwind classes: Clerk's CSS is unlayered, so it beats layered utilities.
  elements: {
    card: { borderRadius: '4px', border: '1px solid rgba(255, 255, 255, 0.1)', boxShadow: 'none' },
    cardBox: { borderRadius: '4px', boxShadow: 'none' },
    footer: { borderRadius: '0 0 4px 4px' },
    headerTitle: { fontFamily: 'var(--font-space-grotesk), system-ui, sans-serif', fontWeight: 700, fontSize: '24px', lineHeight: '32px' },
    headerSubtitle: { fontSize: '14px', color: 'rgba(255, 255, 255, 0.7)' },
    socialButtonsBlockButton: { height: '44px', borderRadius: '12px', border: 'none', boxShadow: '0 0 0 1px rgba(255, 255, 255, 0.15)', backgroundColor: 'transparent' },
    dividerLine: { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
    dividerText: { fontSize: '14px', color: 'rgba(255, 255, 255, 0.6)' },
    formFieldLabel: { fontSize: '14px', fontWeight: 600, textTransform: 'none', letterSpacing: 'normal', color: 'rgba(255, 255, 255, 0.8)' },
    formFieldInput: { height: '44px', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.1)', paddingInline: '16px', fontSize: '14px' },
    formButtonPrimary: {
      height: '44px',
      borderRadius: '12px',
      fontFamily: 'var(--font-space-grotesk), system-ui, sans-serif',
      fontWeight: 700,
      fontSize: '14px',
      textTransform: 'none',
      boxShadow: 'none',
      color: C.navy,
    },
    footerActionLink: { fontWeight: 600, color: '#FFFFFF', textDecoration: 'underline' },
  },
};
