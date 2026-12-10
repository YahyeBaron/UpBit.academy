import type { SVGProps } from 'react';

/**
 * BitScholar glyphs (UI plan 5.7, design system: "5 custom glyphs"). Drawn on Lucide's
 * 24px grid with the same stroke rules as the rest of the icon set: currentColor,
 * stroke 1.75, square caps, miter joins. Decorative by default (aria-hidden); pass
 * aria-label and role="img" when one stands alone.
 */
type GlyphProps = Omit<SVGProps<SVGSVGElement>, 'children'> & { size?: number };

function Glyph({ size = 24, children, ...props }: GlyphProps & { children: React.ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden={props['aria-label'] ? undefined : true}
      {...props}
    >
      {children}
    </svg>
  );
}

/** Semester: a year as four quarters, one filled. */
export function SemesterGlyph(props: GlyphProps) {
  return (
    <Glyph {...props}>
      <rect x="3" y="3" width="18" height="18" />
      <path d="M12 3v18M3 12h18" />
      <rect x="3" y="3" width="9" height="9" fill="currentColor" stroke="none" />
    </Glyph>
  );
}

/** Project: a folder holding the coral square marker. */
export function ProjectGlyph(props: GlyphProps) {
  return (
    <Glyph {...props}>
      <path d="M3 5h6l2 3h10v11H3z" />
      <rect x="10" y="12" width="4" height="4" fill="currentColor" stroke="none" />
    </Glyph>
  );
}

/** Code review: angle brackets around a check. */
export function CodeReviewGlyph(props: GlyphProps) {
  return (
    <Glyph {...props}>
      <path d="M7 7l-5 5 5 5M17 7l5 5-5 5" />
      <path d="M9 12.5l2 2 4-5" />
    </Glyph>
  );
}

/** Deploy: an arrow rising out of a server line. */
export function DeployGlyph(props: GlyphProps) {
  return (
    <Glyph {...props}>
      <path d="M12 15V3M7 8l5-5 5 5" />
      <path d="M3 15v6h18v-6" />
      <path d="M7 18h2" />
    </Glyph>
  );
}

/** Agent: a square head with a signal node. */
export function AgentGlyph(props: GlyphProps) {
  return (
    <Glyph {...props}>
      <rect x="4" y="8" width="16" height="12" />
      <path d="M12 8V5" />
      <rect x="10.5" y="2" width="3" height="3" fill="currentColor" stroke="none" />
      <path d="M9 13v2M15 13v2" />
    </Glyph>
  );
}

export const GLYPHS = {
  semester: SemesterGlyph,
  project: ProjectGlyph,
  codeReview: CodeReviewGlyph,
  deploy: DeployGlyph,
  agent: AgentGlyph,
} as const;
