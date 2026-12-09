import type { ComponentProps, ElementType, ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Surfaces (UI plan phase 4). Sharp containers: 4px radius, a border, never a shadow.
 *  - Panel: the default container (p-6, compact p-4).
 *  - Block: a flat navy block with a 4px coral top edge, for the one thing that matters
 *    most on a screen (price and action, "next up", a key callout).
 */
type SurfaceProps<T extends ElementType> = { as?: T; className?: string; children?: ReactNode } & Omit<ComponentProps<T>, 'as' | 'className' | 'children'>;

export function Panel<T extends ElementType = 'div'>({ as, compact = false, className, children, ...rest }: SurfaceProps<T> & { compact?: boolean }) {
  const Tag = (as ?? 'div') as ElementType;
  return (
    <Tag className={cn('rounded-container border border-white/10 bg-panel', compact ? 'p-4' : 'p-6', className)} {...rest}>
      {children}
    </Tag>
  );
}

export function Block<T extends ElementType = 'div'>({ as, className, children, ...rest }: SurfaceProps<T>) {
  const Tag = (as ?? 'div') as ElementType;
  return (
    <Tag className={cn('rounded-container border-t-4 border-brand-coral bg-brand-navy p-6', className)} {...rest}>
      {children}
    </Tag>
  );
}
