import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Row (UI plan phase 4): a ledger row. Numeral, title, meta line, trailing action.
 * Use inside a list (<ul> or <ol>) separated by borders, not as a card.
 * With `href` the whole row is the link; keep `action` free of other links then.
 */
export function Row({
  numeral,
  title,
  meta,
  action,
  href,
  large = false,
  className,
}: {
  numeral?: ReactNode;
  title: ReactNode;
  meta?: ReactNode;
  action?: ReactNode;
  href?: string;
  /** A big numeral column (catalog ledger, signature 3: numerals as architecture). */
  large?: boolean;
  className?: string;
}) {
  const body = (
    <>
      {numeral !== undefined && (
        <span
          className={cn(
            'shrink-0 font-heading font-bold tabular-nums text-white/50',
            large ? 'w-16 text-h2 sm:w-24 sm:text-h1' : 'w-12 text-h3',
          )}
          aria-hidden
        >
          {numeral}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block font-heading text-h4 font-bold text-white">{title}</span>
        {meta && <span className="mt-1 block text-small text-white/60">{meta}</span>}
      </span>
      {action && <span className="shrink-0">{action}</span>}
    </>
  );
  const classes = cn('flex items-center gap-4 border-b border-white/10 py-4', className);
  return (
    <li className="list-none">
      {href ? (
        <Link href={href} className={cn(classes, 'transition-colors duration-150 hover:bg-white/5')}>
          {body}
        </Link>
      ) : (
        <div className={classes}>{body}</div>
      )}
    </li>
  );
}
