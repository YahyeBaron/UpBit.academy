import type { LucideIcon, LucideProps } from 'lucide-react';

/**
 * Icon sizes from the design system (UI plan 3.4): 16 inline, 20 buttons, 24 headers,
 * 40 empty states. Stroke 1.75, square caps and miter joins also apply to every Lucide
 * icon through app/globals.css; this wrapper keeps new code on the size scale.
 */
export const ICON_SIZES = { sm: 16, md: 20, lg: 24, xl: 40 } as const;
export type IconSize = keyof typeof ICON_SIZES;

type IconProps = Omit<LucideProps, 'size' | 'strokeWidth' | 'ref'> & {
  icon: LucideIcon;
  size?: IconSize;
  /** Give a label only when the icon is the whole control; otherwise it's hidden from screen readers. */
  label?: string;
};

export function Icon({ icon: Glyph, size = 'sm', label, ...rest }: IconProps) {
  return (
    <Glyph
      size={ICON_SIZES[size]}
      strokeWidth={1.75}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
      focusable="false"
      {...rest}
    />
  );
}
