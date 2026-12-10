import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { filledSquares } from '@/lib/dashboard/next-up';

/**
 * Small marks (UI plan phase 4).
 *  - Marker: the 8px coral square, the brand's only marker (signature 1).
 *  - Label: 12px uppercase section label after a Marker (replaces eyebrow pills).
 *  - Tag: 6px radius, 12px text, tinted, no border (status, level, "Free").
 *  - Chip: a pill, only for clickable filters and segmented controls.
 */
export function Marker({ className }: { className?: string }) {
  return <span aria-hidden className={cn('inline-block size-2 shrink-0 bg-brand-coral', className)} />;
}

export function Label({ as: Tag = 'p', className, children }: { as?: 'p' | 'span' | 'div'; className?: string; children: ReactNode }) {
  return (
    <Tag className={cn('flex items-center gap-2 font-heading text-label font-bold uppercase text-white/70', className)}>
      <Marker />
      {children}
    </Tag>
  );
}

export type TagTone = 'neutral' | 'sky' | 'coral';
const TONES: Record<TagTone, string> = {
  neutral: 'bg-white/10 text-white/80',
  sky: 'bg-sky/15 text-sky',
  coral: 'bg-brand-coral/15 text-brand-coral',
};

export function Tag({ tone = 'neutral', className, children }: { tone?: TagTone; className?: string; children: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-tag px-2 py-0.5 text-label font-semibold tracking-normal', TONES[tone], className)}>
      {children}
    </span>
  );
}

export function Chip({ selected = false, className, children, type = 'button', ...rest }: ComponentProps<'button'> & { selected?: boolean }) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        'hit-44 inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-small font-semibold transition-colors duration-150',
        selected ? 'border-sky/30 bg-sky/15 text-white' : 'border-white/10 text-white/70 hover:border-white/20 hover:text-white',
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Progress as a row of squares, coral when done (signature 1). Announces the percentage. */
export function ProgressSquares({ progress, total = 10, className }: { progress: number; total?: number; className?: string }) {
  const filled = filledSquares(progress, total);
  const pct = Math.max(0, Math.min(100, Math.round(progress)));
  return (
    <span role="img" aria-label={`${pct}% complete`} className={cn('inline-flex gap-1', className)}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} aria-hidden className={cn('inline-block size-3', i < filled ? 'bg-brand-coral' : 'bg-white/15')} />
      ))}
    </span>
  );
}
